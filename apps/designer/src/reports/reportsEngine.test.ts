import { describe, expect, it } from "vitest";
import {
  activateTemplate,
  applyAcknowledgment,
  approveTemplate,
  buildOru,
  builtinAdapters,
  canPerform,
  correctReport,
  createTemplate,
  emptyDatabase,
  enqueueDistribution,
  generateReport,
  newTemplateVersion,
  parseAck,
  planDistribution,
  processQueue,
  recordDownload,
  releaseReport,
  resendJob,
  withDeliveryExamples,
  deliveryOutcome,
  retryJob,
  saveConfiguration,
  saveRule,
  setRuleActive,
  submitTemplate,
  updateDraft,
  type DeliveryAdapter,
  type ReportSource,
} from "./reportsEngine";

const NOW = new Date("2026-07-25T15:00:00Z");

const SOURCE: ReportSource = {
  instanceId: "acct-1",
  labId: "lab-north",
  labName: "North Lab",
  accessionId: "SCP-20460",
  orderId: "ORD-44041",
  sampleId: 2,
  client: "Aether Pharma",
  site: "North Lab",
  tests: "Assay, Appearance",
  matrix: "Stability pull",
  priority: "Routine",
  status: "released",
  condition: "normal",
  received: "2026-07-24 11:02",
  patientName: "",
  patientIdentifier: "",
  physician: "",
  results: [
    { analyte: "Assay", result: "99.2", unit: "%", limit: "98.0–102.0", flag: "" },
    { analyte: "Appearance", result: "Pass", unit: "—", limit: "Conforms", flag: "" },
  ],
};

function db() {
  return emptyDatabase("acct-1");
}

function activeTemplate() {
  let state = db();
  const drafted = createTemplate(state, { name: "Clinical", description: "Final", category: "Clinical", labId: "lab-north", labName: "North Lab", tests: ["Assay"], clients: ["Aether Pharma"], effectiveOn: "2026-01-01", expiresOn: "" }, "M. Chen", NOW);
  if (!drafted.ok) throw new Error(drafted.error);
  state = drafted.db;
  const submitted = submitTemplate(state, drafted.value.id, "M. Chen", NOW);
  if (!submitted.ok) throw new Error(submitted.error);
  state = submitted.db;
  const approved = approveTemplate(state, drafted.value.id, "L. Okonkwo", NOW);
  if (!approved.ok) throw new Error(approved.error);
  state = approved.db;
  const active = activateTemplate(state, drafted.value.id, "M. Chen", NOW);
  if (!active.ok) throw new Error(active.error);
  return active;
}

describe("report templates", () => {
  it("versions an approved template instead of overwriting it", () => {
    const active = activeTemplate();
    const version = newTemplateVersion(active.db, active.value.id, "M. Chen", NOW);
    expect(version.ok).toBe(true);
    if (!version.ok) return;
    expect(version.value.version).toBe(2);
    expect(version.value.status).toBe("draft");
    expect(version.db.templates.find((item) => item.id === active.value.id)?.status).toBe("active");
    const edited = updateDraft(version.db, version.value.id, { name: "Clinical revised" }, "M. Chen", NOW);
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    expect(edited.value.name).toBe("Clinical revised");
    expect(edited.db.templates.find((item) => item.id === active.value.id)?.name).toBe("Clinical");
  });

  it("refuses a standard user from approving a template", () => {
    const state = db();
    const drafted = createTemplate(state, { name: "Clinical", description: "", category: "Clinical", labId: "", labName: "", tests: [], clients: [], effectiveOn: "", expiresOn: "" }, "M. Chen", NOW);
    expect(drafted.ok).toBe(true);
    if (!drafted.ok) return;
    const submitted = submitTemplate(drafted.db, drafted.value.id, "M. Chen", NOW);
    expect(submitted.ok).toBe(true);
    if (!submitted.ok) return;
    expect(approveTemplate(submitted.db, drafted.value.id, "Casey", NOW).ok).toBe(false);
    expect(canPerform("readonly", "view")).toBe(true);
    expect(canPerform("readonly", "download")).toBe(false);
  });
});

describe("report generation", () => {
  it("snapshots the released result and leaves that snapshot unchanged", () => {
    const active = activeTemplate();
    const issued = generateReport(active.db, SOURCE, active.value.id, "Casey", NOW);
    expect(issued.ok).toBe(true);
    if (!issued.ok) return;
    expect(issued.value.status).toBe("pending_release");
    expect(issued.value.snapshot.source.results[0]?.result).toBe("99.2");
    expect(issued.value.snapshot.lines.join("\n")).toContain("Not recorded on the order.");
    SOURCE.results[0]!.result = "0";
    expect(issued.value.snapshot.source.results[0]?.result).toBe("99.2");
    SOURCE.results[0]!.result = "99.2";
    const decoded = atob(issued.value.pdfBase64);
    expect(decoded.startsWith("%PDF-1.4")).toBe(true);
    expect(generateReport(active.db, { ...SOURCE, instanceId: "other" }, active.value.id, "Casey", NOW).ok).toBe(false);
    expect(generateReport(active.db, { ...SOURCE, status: "review" }, active.value.id, "Casey", NOW).ok).toBe(false);
  });

  it("releases with a signature and distributes a corrected copy without rewriting the original", () => {
    const active = activeTemplate();
    const issued = generateReport(active.db, SOURCE, active.value.id, "A. Ruiz", NOW);
    if (!issued.ok) throw new Error(issued.error);
    const released = releaseReport(issued.db, issued.value.id, "A. Ruiz", NOW);
    if (!released.ok) throw new Error(released.error);
    expect(released.value.snapshot.lines.join("\n")).toContain("Authorized release");
    const originalPdf = released.value.pdfBase64;
    const corrected = correctReport(released.db, released.value.id, "corrected", "Units were mislabeled", "A. Ruiz", NOW);
    if (!corrected.ok) throw new Error(corrected.error);
    const kept = corrected.db.reports.find((item) => item.id === released.value.id);
    expect(kept?.pdfBase64).toBe(originalPdf);
    expect(kept?.status).toBe("superseded");
    expect(corrected.value.supersedesId).toBe(released.value.id);
    expect(corrected.value.snapshot.correctionBanner).toContain("Units were mislabeled");
    expect(corrected.db.audit.some((event) => event.action === "Corrected report issued")).toBe(true);
  });
});

describe("distribution", () => {
  it("sends one job per destination and skips a duplicate unless asked", () => {
    const ready = releasedDb();
    const configured = saveConfiguration(ready.db, { labId: "lab-north", name: "Standard", description: "", client: "Aether Pharma", enabledMethods: ["fax", "secure_email"], priority: 1, active: true }, "M. Chen", NOW);
    if (!configured.ok) throw new Error(configured.error);
    const first = saveRule(configured.db, { labId: "lab-north", name: "Physician", configurationId: configured.value.id, conditions: [{ field: "client", op: "equals", value: "Aether Pharma" }, { field: "test", op: "contains", value: "Assay" }], destinations: [{ method: "fax", address: "312-555-0100", label: "Physician fax" }, { method: "secure_email", address: "lab@example.test", label: "Secure mail" }], allowDuplicate: false, active: false, priority: 1, effectiveOn: "", expiresOn: "" }, "M. Chen", NOW);
    if (!first.ok) throw new Error(first.error);
    const second = saveRule(first.db, { labId: "lab-north", name: "Again", configurationId: configured.value.id, conditions: [{ field: "client", op: "equals", value: "Aether Pharma" }], destinations: [{ method: "fax", address: "312-555-0100", label: "Same fax" }], allowDuplicate: false, active: false, priority: 2, effectiveOn: "", expiresOn: "" }, "M. Chen", NOW);
    if (!second.ok) throw new Error(second.error);
    let state = setRuleActive(second.db, first.value.id, true, "M. Chen", NOW);
    if (!state.ok) throw new Error(state.error);
    state = setRuleActive(state.db, second.value.id, true, "M. Chen", NOW);
    if (!state.ok) throw new Error(state.error);
    const queued = enqueueDistribution(state.db, ready.reportId, "A. Ruiz", NOW);
    if (!queued.ok) throw new Error(queued.error);
    expect(queued.value.map((job) => job.method).sort()).toEqual(["fax", "secure_email"]);
    const missing = saveRule(state.db, { labId: "lab-north", name: "Blank", configurationId: configured.value.id, conditions: [], destinations: [{ method: "fax", address: "", label: "Unknown" }], allowDuplicate: false, active: false, priority: 3, effectiveOn: "", expiresOn: "" }, "M. Chen", NOW);
    if (!missing.ok) throw new Error(missing.error);
    const onlyBlank = { ...missing.db, rules: missing.db.rules.map((rule) => ({ ...rule, active: rule.id === missing.value.id })) };
    const held = enqueueDistribution(onlyBlank, ready.reportId, "A. Ruiz", NOW);
    if (!held.ok) throw new Error(held.error);
    expect(held.value[0]?.status).toBe("requires_manual_review");
    const preview = planDistribution({ ...state.db, rules: state.db.rules.map((rule) => ({ ...rule, active: rule.id === first.value.id })) }, ready.reportId, NOW);
    expect(preview.ok).toBe(true);
  });

  it("does not mark an unconfigured provider as delivered and retries a mock failure", () => {
    const ready = releasedDb();
    const configured = saveConfiguration(ready.db, { labId: "lab-north", name: "Fax", description: "", client: "", enabledMethods: ["fax", "manual_download"], priority: 1, active: true }, "M. Chen", NOW);
    if (!configured.ok) throw new Error(configured.error);
    const rule = saveRule(configured.db, { labId: "lab-north", name: "Fax rule", configurationId: configured.value.id, conditions: [], destinations: [{ method: "fax", address: "312-555-0100", label: "Fax" }, { method: "manual_download", address: "workstation", label: "Download" }], allowDuplicate: false, active: true, priority: 1, effectiveOn: "", expiresOn: "" }, "M. Chen", NOW);
    if (!rule.ok) throw new Error(rule.error);
    const active = setRuleActive(rule.db, rule.value.id, true, "M. Chen", NOW);
    if (!active.ok) throw new Error(active.error);
    const queued = enqueueDistribution(active.db, ready.reportId, "A. Ruiz", NOW);
    if (!queued.ok) throw new Error(queued.error);
    const processed = processQueue(queued.db, builtinAdapters(), "M. Chen", NOW);
    if (!processed.ok) throw new Error(processed.error);
    const fax = processed.db.jobs.find((job) => job.method === "fax");
    const download = processed.db.jobs.find((job) => job.method === "manual_download");
    expect(fax?.status).toBe("requires_manual_review");
    expect(fax?.confirmation).toBe("");
    expect(download?.status).toBe("queued");
    const saved = recordDownload(processed.db, ready.reportId, "Casey", NOW);
    if (!saved.ok) throw new Error(saved.error);
    expect(saved.db.jobs.find((job) => job.method === "manual_download")?.status).toBe("delivered");
    expect(saved.db.downloads).toHaveLength(1);

    let attempts = 0;
    const flaky: DeliveryAdapter = {
      method: "fax",
      operational: true,
      unavailableReason: "",
      send: () => {
        attempts += 1;
        if (attempts === 1) return { status: "failed", error: "Provider rejected the transmission.", retry: true };
        return { status: "delivered", confirmation: "FAX-OK-1" };
      },
    };
    const retried = retryJob(processed.db, fax?.id ?? "", "L. Okonkwo", NOW);
    if (!retried.ok) throw new Error(retried.error);
    const firstPass = processQueue(retried.db, [flaky], "worker", NOW);
    if (!firstPass.ok) throw new Error(firstPass.error);
    expect(firstPass.db.jobs.find((job) => job.id === fax?.id)?.status).toBe("retry_scheduled");
    const later = new Date(NOW.getTime() + 16 * 60 * 1000);
    const secondPass = processQueue(firstPass.db, [flaky], "worker", later);
    if (!secondPass.ok) throw new Error(secondPass.error);
    expect(secondPass.db.jobs.find((job) => job.id === fax?.id)?.status).toBe("delivered");
    expect(secondPass.db.jobs.find((job) => job.id === fax?.id)?.confirmation).toBe("FAX-OK-1");
  });

  it("builds an ORU and accepts only a real acknowledgment after send", () => {
    const ready = releasedDb();
    const report = ready.db.reports.find((item) => item.id === ready.reportId);
    if (!report) throw new Error("missing report");
    const message = buildOru(report, "HOSPITAL");
    expect(message).toContain("ORU^R01");
    expect(message).toContain("OBX|1|ST|Assay||99.2|%|98.0–102.0");
    expect(parseAck("MSA|AA|RPT-0001|accepted").ok).toBe(true);
    expect(parseAck("MSA|AE|RPT-0001|bad").ok).toBe(true);
    const configured = saveConfiguration(ready.db, { labId: "lab-north", name: "HL7", description: "", client: "", enabledMethods: ["hl7"], priority: 1, active: true }, "M. Chen", NOW);
    if (!configured.ok) throw new Error(configured.error);
    const rule = saveRule(configured.db, { labId: "lab-north", name: "Hospital", configurationId: configured.value.id, conditions: [{ field: "site", op: "equals", value: "North Lab" }], destinations: [{ method: "hl7", address: "hospital-interface", label: "Hospital" }], allowDuplicate: false, active: true, priority: 1, effectiveOn: "", expiresOn: "" }, "M. Chen", NOW);
    if (!rule.ok) throw new Error(rule.error);
    const active = setRuleActive(rule.db, rule.value.id, true, "M. Chen", NOW);
    if (!active.ok) throw new Error(active.error);
    const queued = enqueueDistribution(active.db, ready.reportId, "A. Ruiz", NOW);
    if (!queued.ok) throw new Error(queued.error);
    expect(applyAcknowledgment(queued.db, queued.value[0]!.id, "MSA|AA|1|ok", "M. Chen", NOW).ok).toBe(false);
    const adapter: DeliveryAdapter = { method: "hl7", operational: true, unavailableReason: "", send: () => ({ status: "sent", confirmation: "queued on interface" }) };
    const sent = processQueue(queued.db, [adapter], "worker", NOW);
    if (!sent.ok) throw new Error(sent.error);
    const acked = applyAcknowledgment(sent.db, queued.value[0]!.id, "MSA|AA|MSG|accepted", "M. Chen", NOW);
    if (!acked.ok) throw new Error(acked.error);
    expect(acked.value.status).toBe("acknowledged");
    const nack = applyAcknowledgment(sent.db, queued.value[0]!.id, "MSA|AR|MSG|rejected", "M. Chen", NOW);
    if (!nack.ok) throw new Error(nack.error);
    expect(nack.value.status).toBe("failed");
  });

  it("records a resend without marking an unconfigured provider as delivered", () => {
    const seeded = withDeliveryExamples(emptyDatabase("lab-north"));
    expect(seeded.jobs.some((job) => deliveryOutcome(job.status) === "success")).toBe(true);
    expect(seeded.jobs.some((job) => deliveryOutcome(job.status) === "failed")).toBe(true);
    const original = seeded.jobs.find((job) => job.status === "delivered");
    if (!original) throw new Error("missing success");
    expect(resendJob(seeded, original.id, "readonly", NOW).ok).toBe(false);
    const resent = resendJob(seeded, original.id, "M. Chen", NOW);
    if (!resent.ok) throw new Error(resent.error);
    expect(resent.value.status).toBe("pending");
    const processed = processQueue(resent.db, builtinAdapters(), "M. Chen", NOW);
    if (!processed.ok) throw new Error(processed.error);
    expect(processed.db.jobs.find((job) => job.id === original.id)?.status).toBe("delivered");
    expect(processed.db.jobs.find((job) => job.id === resent.value.id)?.status).toBe("requires_manual_review");
    expect(processed.db.attempts.filter((item) => item.jobId === resent.value.id)).toHaveLength(1);
  });
});

function releasedDb() {
  const active = activeTemplate();
  const issued = generateReport(active.db, SOURCE, active.value.id, "A. Ruiz", NOW);
  if (!issued.ok) throw new Error(issued.error);
  const released = releaseReport(issued.db, issued.value.id, "A. Ruiz", NOW);
  if (!released.ok) throw new Error(released.error);
  return { db: released.db, reportId: released.value.id };
}
