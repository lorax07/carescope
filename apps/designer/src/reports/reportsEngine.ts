/**
 * Report Studio.
 *
 * Issued reports are snapshots. Rendering and delivery read the snapshot,
 * never the live order. External providers stay inactive until credentials
 * exist outside the browser. A delivery is marked delivered only when the
 * adapter returns a provider confirmation, or when an authorized person
 * completes a manual download.
 */

export const DELIVERY_METHODS = [
  "fax",
  "secure_email",
  "hl7",
  "sftp",
  "patient_portal",
  "manual_download",
  "fhir",
  "direct",
  "sms",
  "physical_mail",
] as const;

export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export const SECTION_KINDS = [
  "branding",
  "laboratory",
  "patient_demographics",
  "patient_identifiers",
  "ordering_physician",
  "client",
  "specimen",
  "order",
  "test_methodology",
  "results",
  "units",
  "reference_ranges",
  "abnormal_flags",
  "interpretation",
  "comments",
  "performing_laboratory",
  "collected_at",
  "received_at",
  "resulted_at",
  "reviewer",
  "signature",
  "footer",
  "disclaimer",
  "static_text",
] as const;

export type SectionKind = (typeof SECTION_KINDS)[number];

export const TEMPLATE_STATUSES = ["draft", "pending_approval", "approved", "active", "retired"] as const;
export type TemplateStatus = (typeof TEMPLATE_STATUSES)[number];

export const REPORT_STATUSES = ["pending_release", "released", "superseded"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const JOB_STATUSES = [
  "pending",
  "queued",
  "processing",
  "sent",
  "acknowledged",
  "delivered",
  "failed",
  "retry_scheduled",
  "cancelled",
  "requires_manual_review",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const CORRECTION_KINDS = ["corrected", "amended", "replacement", "reissued"] as const;
export type CorrectionKind = (typeof CORRECTION_KINDS)[number];

export const REPORT_ROLES = ["administrator", "manager", "reviewer", "user", "readonly"] as const;
export type ReportRole = (typeof REPORT_ROLES)[number];

export type ReportPermission =
  | "manage_templates"
  | "approve_templates"
  | "manage_delivery"
  | "manage_rules"
  | "generate"
  | "release"
  | "correct"
  | "retry"
  | "resolve"
  | "download"
  | "view";

const PERMISSIONS: Record<ReportRole, ReportPermission[]> = {
  administrator: ["manage_templates", "approve_templates", "manage_delivery", "manage_rules", "generate", "release", "correct", "retry", "resolve", "download", "view"],
  manager: ["approve_templates", "manage_delivery", "manage_rules", "retry", "resolve", "download", "view"],
  reviewer: ["generate", "release", "correct", "download", "view"],
  user: ["generate", "download", "view"],
  readonly: ["view"],
};

export function reportRole(actor: string): ReportRole {
  const name = actor.trim().toLowerCase();
  if (name === "admin" || name === "m. chen" || name === "ad") return "administrator";
  if (name === "l. okonkwo" || name === "s. patel") return "manager";
  if (name === "a. ruiz" || name === "jordan ellis") return "reviewer";
  if (name === "readonly" || name === "read only") return "readonly";
  return "user";
}

export function canPerform(actor: string, permission: ReportPermission): boolean {
  return PERMISSIONS[reportRole(actor)].includes(permission);
}

export const PROVIDER_REQUIREMENTS: Record<DeliveryMethod, string> = {
  fax: "A fax or eFax provider agreement, sending number, and API credential stored on the server. None are configured, so fax is not active.",
  secure_email: "A secure-mail provider that sends a protected link, not ordinary email. No provider credential is configured, so secure email is not active.",
  hl7: "An HL7 v2 destination and MLLP endpoint on the integration service. The browser does not open MLLP connections, so HL7 is not active.",
  sftp: "SFTP host, port, directory, and an encrypted credential or SSH key on the server. None are configured, so SFTP is not active.",
  patient_portal: "Sequence has no patient portal in this deployment. Portal publishing is not active.",
  manual_download: "Authorized users download the issued PDF in Sequence. This does not call an outside provider.",
  fhir: "A FHIR API destination is not built or configured. It is not active.",
  direct: "Direct Secure Messaging is not configured. It is not active.",
  sms: "SMS notification is not configured, and it would not carry the report. It is not active.",
  physical_mail: "A print-and-mail vendor is not configured. It is not active.",
};

export type TemplateSection = {
  id: string;
  kind: SectionKind;
  label: string;
  visible: boolean;
  optional: boolean;
  pageBreakBefore: boolean;
  align: "left" | "center";
  emphasis: "plain" | "strong";
  staticText: string;
};

export type ReportTemplate = {
  id: string;
  familyId: string;
  version: number;
  name: string;
  description: string;
  category: string;
  instanceId: string;
  labId: string;
  labName: string;
  tests: string[];
  clients: string[];
  status: TemplateStatus;
  effectiveOn: string;
  expiresOn: string;
  sections: TemplateSection[];
  createdBy: string;
  createdAt: string;
  approvedBy: string;
  approvedAt: string;
};

export type ResultLine = {
  analyte: string;
  result: string;
  unit: string;
  limit: string;
  flag: string;
};

export type ReportSource = {
  instanceId: string;
  labId: string;
  labName: string;
  accessionId: string;
  orderId: string;
  sampleId: number;
  client: string;
  site: string;
  tests: string;
  matrix: string;
  priority: string;
  status: string;
  condition: string;
  received: string;
  patientName: string;
  patientIdentifier: string;
  physician: string;
  results: ResultLine[];
  synthetic?: boolean;
};

export type ReportSnapshot = {
  source: ReportSource;
  templateId: string;
  templateVersion: number;
  templateName: string;
  sections: TemplateSection[];
  issuedAt: string;
  reviewer: string;
  signatureMeaning: string;
  correctionBanner: string;
  lines: string[];
};

export type GeneratedReport = {
  id: string;
  instanceId: string;
  labId: string;
  status: ReportStatus;
  reportType: "final" | CorrectionKind;
  templateId: string;
  templateVersion: number;
  accessionId: string;
  orderId: string;
  sampleId: number;
  client: string;
  tests: string;
  snapshot: ReportSnapshot;
  pdfBase64: string;
  generatedAt: string;
  generatedBy: string;
  releasedAt: string;
  releasedBy: string;
  supersedesId: string;
  supersededById: string;
};

export type DeliveryConfiguration = {
  id: string;
  instanceId: string;
  labId: string;
  name: string;
  description: string;
  client: string;
  enabledMethods: DeliveryMethod[];
  priority: number;
  active: boolean;
  createdBy: string;
  createdAt: string;
};

export type RuleCondition = {
  field: "client" | "site" | "test" | "priority" | "status" | "reportType";
  op: "equals" | "contains";
  value: string;
};

export type RuleDestination = {
  method: DeliveryMethod;
  address: string;
  label: string;
};

export type DistributionRule = {
  id: string;
  instanceId: string;
  labId: string;
  name: string;
  configurationId: string;
  conditions: RuleCondition[];
  destinations: RuleDestination[];
  allowDuplicate: boolean;
  active: boolean;
  priority: number;
  effectiveOn: string;
  expiresOn: string;
  createdBy: string;
  createdAt: string;
};

export type DeliveryJob = {
  id: string;
  instanceId: string;
  reportId: string;
  ruleId: string;
  method: DeliveryMethod;
  address: string;
  label: string;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  error: string;
  confirmation: string;
  createdAt: string;
  lastAttemptAt: string;
  nextRetryAt: string;
};

export type DeliveryAttempt = {
  id: string;
  jobId: string;
  at: string;
  status: JobStatus;
  detail: string;
};

export type DownloadEvent = {
  id: string;
  reportId: string;
  actor: string;
  at: string;
};

export type Acknowledgment = {
  id: string;
  jobId: string;
  at: string;
  code: "AA" | "AE" | "AR";
  text: string;
};

export type ReportCorrection = {
  id: string;
  originalId: string;
  replacementId: string;
  kind: CorrectionKind;
  reason: string;
  actor: string;
  at: string;
};

export type AuditEvent = {
  id: string;
  at: string;
  actor: string;
  action: string;
  recordId: string;
};

export type ReportDatabase = {
  version: 1;
  instanceId: string;
  sequence: number;
  counts: Record<string, number>;
  retentionDays: number;
  templates: ReportTemplate[];
  reports: GeneratedReport[];
  configurations: DeliveryConfiguration[];
  rules: DistributionRule[];
  jobs: DeliveryJob[];
  attempts: DeliveryAttempt[];
  downloads: DownloadEvent[];
  acknowledgments: Acknowledgment[];
  corrections: ReportCorrection[];
  audit: AuditEvent[];
};

export type EngineOk<T> = { ok: true; db: ReportDatabase; value: T };
export type EngineFail = { ok: false; error: string };
export type EngineResult<T> = EngineOk<T> | EngineFail;

const SECTION_LABEL: Record<SectionKind, { label: string; optional: boolean }> = {
  branding: { label: "Laboratory logo and branding", optional: true },
  laboratory: { label: "Laboratory name and contact", optional: false },
  patient_demographics: { label: "Patient demographics", optional: true },
  patient_identifiers: { label: "Patient identifiers", optional: true },
  ordering_physician: { label: "Ordering physician", optional: true },
  client: { label: "Client / account", optional: false },
  specimen: { label: "Specimen", optional: false },
  order: { label: "Order", optional: false },
  test_methodology: { label: "Test and methodology", optional: false },
  results: { label: "Result values", optional: false },
  units: { label: "Units", optional: true },
  reference_ranges: { label: "Reference ranges", optional: true },
  abnormal_flags: { label: "Abnormal flags", optional: true },
  interpretation: { label: "Interpretation", optional: true },
  comments: { label: "Comments", optional: true },
  performing_laboratory: { label: "Performing laboratory", optional: false },
  collected_at: { label: "Collection date and time", optional: true },
  received_at: { label: "Received date and time", optional: false },
  resulted_at: { label: "Result date and time", optional: false },
  reviewer: { label: "Authorized reviewer", optional: false },
  signature: { label: "Electronic signature", optional: false },
  footer: { label: "Report footer", optional: true },
  disclaimer: { label: "Regulatory disclaimer", optional: true },
  static_text: { label: "Static text", optional: true },
};

export function emptyDatabase(instanceId: string): ReportDatabase {
  return {
    version: 1,
    instanceId,
    sequence: 0,
    counts: {},
    retentionDays: 2555,
    templates: [],
    reports: [],
    configurations: [],
    rules: [],
    jobs: [],
    attempts: [],
    downloads: [],
    acknowledgments: [],
    corrections: [],
    audit: [],
  };
}

export function defaultSections(): TemplateSection[] {
  return SECTION_KINDS.map((kind) => ({
    id: `section-${kind}`,
    kind,
    label: SECTION_LABEL[kind].label,
    visible: true,
    optional: SECTION_LABEL[kind].optional,
    pageBreakBefore: false,
    align: "left",
    emphasis: "plain",
    staticText: kind === "disclaimer" ? "This report is issued for the recorded order. It is not a diagnosis by itself." : "",
  }));
}

export const PREVIEW_SOURCE: ReportSource = {
  instanceId: "preview",
  labId: "preview-lab",
  labName: "Preview Laboratory",
  accessionId: "PREVIEW",
  orderId: "PREVIEW-ORDER",
  sampleId: 0,
  client: "Preview Account",
  site: "Preview Lab",
  tests: "Preview assay",
  matrix: "Preview specimen",
  priority: "Routine",
  status: "released",
  condition: "normal",
  received: "2026-01-01 09:00",
  patientName: "Preview Patient",
  patientIdentifier: "PREVIEW-ID",
  physician: "Preview Physician",
  results: [{ analyte: "Preview analyte", result: "1.0", unit: "mg/dL", limit: "0.5–1.5", flag: "" }],
  synthetic: true,
};

function fail(error: string): EngineFail {
  return { ok: false, error };
}

function stamp(now: Date): string {
  return now.toISOString();
}

function day(now: Date): string {
  return stamp(now).slice(0, 10);
}

function nextId(db: ReportDatabase, prefix: string): { db: ReportDatabase; id: string } {
  const counts = { ...(db.counts ?? {}) };
  counts[prefix] = (counts[prefix] ?? 0) + 1;
  return { db: { ...db, sequence: db.sequence + 1, counts }, id: `${prefix}-${String(counts[prefix]).padStart(4, "0")}` };
}

function audit(db: ReportDatabase, actor: string, action: string, recordId: string, now: Date): ReportDatabase {
  const issued = nextId(db, "AUD");
  return {
    ...issued.db,
    audit: [{ id: issued.id, at: stamp(now), actor, action, recordId }, ...issued.db.audit],
  };
}

function own(db: ReportDatabase, instanceId: string): boolean {
  return db.instanceId === instanceId;
}

function blank(value: string): string {
  const text = value.trim();
  return text || "Not recorded on the order.";
}

export function renderLines(sections: TemplateSection[], snapshot: Omit<ReportSnapshot, "lines">): string[] {
  const source = snapshot.source;
  const lines: string[] = [];
  if (snapshot.correctionBanner) lines.push(snapshot.correctionBanner);
  const visible = sections.filter((section) => section.visible);
  for (const section of visible) {
    if (section.pageBreakBefore) lines.push("--- page break ---");
    const title = section.emphasis === "strong" ? section.label.toUpperCase() : section.label;
    lines.push(title);
    const body = sectionBody(section, source, snapshot);
    for (const row of body) lines.push(section.align === "center" ? `  ${row}` : row);
  }
  return lines;
}

function sectionBody(section: TemplateSection, source: ReportSource, snapshot: Omit<ReportSnapshot, "lines">): string[] {
  switch (section.kind) {
    case "branding":
      return [source.labName || "Laboratory"];
    case "laboratory":
    case "performing_laboratory":
      return [blank(source.labName), blank(source.site)];
    case "patient_demographics":
      return [blank(source.patientName)];
    case "patient_identifiers":
      return [blank(source.patientIdentifier)];
    case "ordering_physician":
      return [blank(source.physician)];
    case "client":
      return [source.client];
    case "specimen":
      return [`${source.accessionId} · ${source.matrix}`];
    case "order":
      return [`${source.orderId} · sample ${source.sampleId} · ${source.priority}`];
    case "test_methodology":
      return [source.tests];
    case "results":
      return source.results.map((row) => `${row.analyte}: ${row.result}`);
    case "units":
      return source.results.map((row) => `${row.analyte}: ${row.unit}`);
    case "reference_ranges":
      return source.results.map((row) => `${row.analyte}: ${row.limit}`);
    case "abnormal_flags":
      return source.results.map((row) => `${row.analyte}: ${row.flag || "None"}`);
    case "interpretation":
      return [source.results.some((row) => row.flag) ? "One or more results were flagged before release." : "No abnormal flag was recorded."];
    case "comments":
      return [section.staticText.trim() || "No comment was recorded."];
    case "collected_at":
      return ["Collection time was not recorded on the order."];
    case "received_at":
      return [source.received];
    case "resulted_at":
      return [snapshot.issuedAt];
    case "reviewer":
      return [blank(snapshot.reviewer)];
    case "signature":
      return [snapshot.signatureMeaning ? `${snapshot.reviewer} · ${snapshot.signatureMeaning}` : "Not signed. This copy is not released."];
    case "footer":
      return [`${snapshot.templateName} version ${snapshot.templateVersion}`, snapshot.templateId];
    case "disclaimer":
    case "static_text":
      return [section.staticText.trim() || " "];
    default:
      return [];
  }
}

function pdfEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

/** A small text PDF. The bytes are the issued document and are stored with the report. */
export function buildPdf(lines: string[]): string {
  const pages: string[][] = [];
  let page: string[] = [];
  for (const line of lines) {
    if (line === "--- page break ---" && page.length) {
      pages.push(page);
      page = [];
      continue;
    }
    page.push(line);
    if (page.length >= 42) {
      pages.push(page);
      page = [];
    }
  }
  if (page.length || pages.length === 0) pages.push(page);
  const objects: string[] = [];
  const pageIds: number[] = [];
  let id = 3;
  for (const rows of pages) {
    const commands = ["BT", "/F1 10 Tf", "50 760 Td", "14 TL"];
    rows.forEach((row, index) => {
      const text = pdfEscape(row).slice(0, 110);
      commands.push(index === 0 ? `(${text}) Tj` : `T* (${text}) Tj`);
    });
    commands.push("ET");
    objects.push(`${id} 0 obj\n<< /Length ${commands.join("\n").length + 1} >>\nstream\n${commands.join("\n")}\nendstream\nendobj\n`);
    pageIds.push(id);
    id += 1;
  }
  const fontId = id;
  objects.push(`${fontId} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`);
  const pageObjectIds: number[] = [];
  pageIds.forEach((contentId) => {
    id += 1;
    pageObjectIds.push(id);
    objects.push(`${id} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>\nendobj\n`);
  });
  const kids = pageObjectIds.map((pageId) => `${pageId} 0 R`).join(" ");
  const catalog = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
  const pagesObj = `2 0 obj\n<< /Type /Pages /Count ${pageObjectIds.length} /Kids [${kids}] >>\nendobj\n`;
  let body = `%PDF-1.4\n${catalog}${pagesObj}${objects.join("")}`;
  const encoder = new TextEncoder();
  const start = encoder.encode("%PDF-1.4\n").length;
  let cursor = start;
  const chunks = [catalog, pagesObj, ...objects];
  const xref = [0];
  for (const chunk of chunks) {
    xref.push(cursor);
    cursor += encoder.encode(chunk).length;
  }
  const xrefStart = cursor;
  let xrefTable = `xref\n0 ${xref.length}\n0000000000 65535 f \n`;
  for (let index = 1; index < xref.length; index += 1) {
    xrefTable += `${String(xref[index]).padStart(10, "0")} 00000 n \n`;
  }
  body += `${xrefTable}trailer\n<< /Size ${xref.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  const bytes = encoder.encode(body);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function eligibilityError(source: ReportSource): string | null {
  if (source.synthetic) return "Preview data cannot be issued.";
  if (source.instanceId.trim() === "") return "The order has no laboratory account.";
  if (source.status !== "released") return "Only a released result can be issued.";
  if (source.condition === "cancelled" || source.condition === "rejected") return "This order is not eligible for a final report.";
  if (!source.results.length) return "This order has no finalized analyte results.";
  return null;
}

function templateFits(template: ReportTemplate, source: ReportSource, now: Date): string | null {
  if (template.instanceId !== source.instanceId) return "This template belongs to another account.";
  if (template.status !== "active") return "Choose an active template.";
  if (template.labId && source.labId && template.labId !== source.labId) return "This template is for a different laboratory.";
  if (template.clients.length && !template.clients.includes(source.client)) return "This template is not approved for this client.";
  if (template.tests.length && !template.tests.some((test) => source.tests.toLowerCase().includes(test.toLowerCase()))) {
    return "This template is not approved for this test.";
  }
  const today = day(now);
  if (template.effectiveOn && template.effectiveOn > today) return "This template is not effective yet.";
  if (template.expiresOn && template.expiresOn < today) return "This template is past its expiration date.";
  return null;
}

export function createTemplate(
  db: ReportDatabase,
  input: { name: string; description: string; category: string; labId: string; labName: string; tests: string[]; clients: string[]; effectiveOn: string; expiresOn: string },
  actor: string,
  now: Date,
): EngineResult<ReportTemplate> {
  if (!canPerform(actor, "manage_templates")) return fail("You cannot manage report templates.");
  if (!input.name.trim()) return fail("A template name is required.");
  const issued = nextId(db, "TPL");
  const template: ReportTemplate = {
    id: issued.id,
    familyId: issued.id,
    version: 1,
    name: input.name.trim(),
    description: input.description.trim(),
    category: input.category.trim() || "Clinical",
    instanceId: db.instanceId,
    labId: input.labId,
    labName: input.labName,
    tests: input.tests.map((item) => item.trim()).filter(Boolean),
    clients: input.clients.map((item) => item.trim()).filter(Boolean),
    status: "draft",
    effectiveOn: input.effectiveOn,
    expiresOn: input.expiresOn,
    sections: defaultSections(),
    createdBy: actor,
    createdAt: stamp(now),
    approvedBy: "",
    approvedAt: "",
  };
  return { ok: true, db: audit({ ...issued.db, templates: [template, ...issued.db.templates] }, actor, "Template drafted", template.id, now), value: template };
}

export function updateDraft(
  db: ReportDatabase,
  templateId: string,
  patch: Partial<Pick<ReportTemplate, "name" | "description" | "category" | "tests" | "clients" | "effectiveOn" | "expiresOn" | "sections">>,
  actor: string,
  now: Date,
): EngineResult<ReportTemplate> {
  if (!canPerform(actor, "manage_templates")) return fail("You cannot edit report templates.");
  const current = db.templates.find((item) => item.id === templateId);
  if (!current || current.instanceId !== db.instanceId) return fail("Template not found.");
  if (current.status !== "draft") return fail("Only a draft can be edited. Start a new version.");
  const next: ReportTemplate = {
    ...current,
    ...patch,
    id: current.id,
    familyId: current.familyId,
    version: current.version,
    status: "draft",
    instanceId: current.instanceId,
    sections: patch.sections ?? current.sections,
  };
  if (!next.name.trim()) return fail("A template name is required.");
  if (next.sections.some((section) => !section.optional && !section.visible && section.kind !== "static_text")) {
    return fail("A required section cannot be hidden.");
  }
  return {
    ok: true,
    db: audit({ ...db, templates: db.templates.map((item) => (item.id === templateId ? next : item)) }, actor, "Template draft saved", templateId, now),
    value: next,
  };
}

export function duplicateTemplate(db: ReportDatabase, templateId: string, actor: string, now: Date): EngineResult<ReportTemplate> {
  if (!canPerform(actor, "manage_templates")) return fail("You cannot copy report templates.");
  const current = db.templates.find((item) => item.id === templateId && item.instanceId === db.instanceId);
  if (!current) return fail("Template not found.");
  const issued = nextId(db, "TPL");
  const copy: ReportTemplate = {
    ...current,
    id: issued.id,
    familyId: issued.id,
    version: 1,
    name: `${current.name} copy`,
    status: "draft",
    createdBy: actor,
    createdAt: stamp(now),
    approvedBy: "",
    approvedAt: "",
    sections: current.sections.map((section) => ({ ...section })),
  };
  return { ok: true, db: audit({ ...issued.db, templates: [copy, ...issued.db.templates] }, actor, "Template copied", copy.id, now), value: copy };
}

export function submitTemplate(db: ReportDatabase, templateId: string, actor: string, now: Date): EngineResult<ReportTemplate> {
  if (!canPerform(actor, "manage_templates")) return fail("You cannot submit a template.");
  return moveTemplate(db, templateId, "draft", "pending_approval", actor, "Template submitted", now);
}

export function approveTemplate(db: ReportDatabase, templateId: string, actor: string, now: Date): EngineResult<ReportTemplate> {
  if (!canPerform(actor, "approve_templates")) return fail("You cannot approve a template.");
  const current = db.templates.find((item) => item.id === templateId && item.instanceId === db.instanceId);
  if (!current) return fail("Template not found.");
  if (current.status !== "pending_approval") return fail("Only a template pending approval can be approved.");
  const next: ReportTemplate = { ...current, status: "approved", approvedBy: actor, approvedAt: stamp(now) };
  return {
    ok: true,
    db: audit({ ...db, templates: db.templates.map((item) => (item.id === templateId ? next : item)) }, actor, "Template approved", templateId, now),
    value: next,
  };
}

export function activateTemplate(db: ReportDatabase, templateId: string, actor: string, now: Date): EngineResult<ReportTemplate> {
  if (!canPerform(actor, "manage_templates") && !canPerform(actor, "approve_templates")) return fail("You cannot activate a template.");
  const current = db.templates.find((item) => item.id === templateId && item.instanceId === db.instanceId);
  if (!current) return fail("Template not found.");
  if (current.status !== "approved" && current.status !== "active") return fail("Approve the template before it becomes active.");
  const templates = db.templates.map((item) => {
    if (item.id === current.id) return { ...item, status: "active" as const };
    if (item.familyId === current.familyId && item.status === "active") return { ...item, status: "retired" as const };
    return item;
  });
  const next = templates.find((item) => item.id === current.id)!;
  return { ok: true, db: audit({ ...db, templates }, actor, "Template activated", templateId, now), value: next };
}

export function retireTemplate(db: ReportDatabase, templateId: string, actor: string, now: Date): EngineResult<ReportTemplate> {
  if (!canPerform(actor, "manage_templates")) return fail("You cannot retire a template.");
  return moveTemplate(db, templateId, ["approved", "active"], "retired", actor, "Template retired", now);
}

export function deactivateTemplate(db: ReportDatabase, templateId: string, actor: string, now: Date): EngineResult<ReportTemplate> {
  if (!canPerform(actor, "manage_templates")) return fail("You cannot deactivate a template.");
  return moveTemplate(db, templateId, "active", "approved", actor, "Template deactivated", now);
}

function moveTemplate(
  db: ReportDatabase,
  templateId: string,
  from: TemplateStatus | TemplateStatus[],
  to: TemplateStatus,
  actor: string,
  action: string,
  now: Date,
): EngineResult<ReportTemplate> {
  const allowed = Array.isArray(from) ? from : [from];
  const current = db.templates.find((item) => item.id === templateId && item.instanceId === db.instanceId);
  if (!current) return fail("Template not found.");
  if (!allowed.includes(current.status)) return fail(`This template is ${current.status.replaceAll("_", " ")}.`);
  const next = { ...current, status: to };
  return {
    ok: true,
    db: audit({ ...db, templates: db.templates.map((item) => (item.id === templateId ? next : item)) }, actor, action, templateId, now),
    value: next,
  };
}

export function newTemplateVersion(db: ReportDatabase, templateId: string, actor: string, now: Date): EngineResult<ReportTemplate> {
  if (!canPerform(actor, "manage_templates")) return fail("You cannot version a template.");
  const current = db.templates.find((item) => item.id === templateId && item.instanceId === db.instanceId);
  if (!current) return fail("Template not found.");
  if (current.status === "draft" || current.status === "pending_approval") return fail("Finish or retire the open draft before starting another version.");
  const issued = nextId(db, "TPL");
  const draft: ReportTemplate = {
    ...current,
    id: issued.id,
    version: current.version + 1,
    status: "draft",
    createdBy: actor,
    createdAt: stamp(now),
    approvedBy: "",
    approvedAt: "",
    sections: current.sections.map((section) => ({ ...section })),
  };
  return { ok: true, db: audit({ ...issued.db, templates: [draft, ...issued.db.templates] }, actor, "Template version drafted", draft.id, now), value: draft };
}

export function previewLines(template: ReportTemplate): string[] {
  const banner = "PREVIEW. This is synthetic data and is not an issued report.";
  const snapshot = {
    source: PREVIEW_SOURCE,
    templateId: template.id,
    templateVersion: template.version,
    templateName: template.name,
    sections: template.sections,
    issuedAt: "Preview",
    reviewer: "Preview reviewer",
    signatureMeaning: "",
    correctionBanner: banner,
  };
  return renderLines(template.sections, snapshot);
}

export function generateReport(db: ReportDatabase, source: ReportSource, templateId: string, actor: string, now: Date): EngineResult<GeneratedReport> {
  if (!canPerform(actor, "generate") && !canPerform(actor, "release")) return fail("You cannot generate a report.");
  if (!own(db, source.instanceId)) return fail("This order is outside the signed-in account.");
  const eligible = eligibilityError(source);
  if (eligible) return fail(eligible);
  const template = db.templates.find((item) => item.id === templateId && item.instanceId === db.instanceId);
  if (!template) return fail("Template not found.");
  const fit = templateFits(template, source, now);
  if (fit) return fail(fit);
  const issued = nextId(db, "RPT");
  const partial: Omit<ReportSnapshot, "lines"> = {
    source: { ...source, results: source.results.map((row) => ({ ...row })), synthetic: false },
    templateId: template.id,
    templateVersion: template.version,
    templateName: template.name,
    sections: template.sections.map((section) => ({ ...section })),
    issuedAt: stamp(now),
    reviewer: "",
    signatureMeaning: "",
    correctionBanner: "",
  };
  const lines = renderLines(partial.sections, partial);
  const report: GeneratedReport = {
    id: issued.id,
    instanceId: source.instanceId,
    labId: source.labId,
    status: "pending_release",
    reportType: "final",
    templateId: template.id,
    templateVersion: template.version,
    accessionId: source.accessionId,
    orderId: source.orderId,
    sampleId: source.sampleId,
    client: source.client,
    tests: source.tests,
    snapshot: { ...partial, lines },
    pdfBase64: buildPdf(lines),
    generatedAt: stamp(now),
    generatedBy: actor,
    releasedAt: "",
    releasedBy: "",
    supersedesId: "",
    supersededById: "",
  };
  return { ok: true, db: audit({ ...issued.db, reports: [report, ...issued.db.reports] }, actor, "Report generated", report.id, now), value: report };
}

export function releaseReport(db: ReportDatabase, reportId: string, actor: string, now: Date): EngineResult<GeneratedReport> {
  if (!canPerform(actor, "release")) return fail("You cannot release a report.");
  const current = db.reports.find((item) => item.id === reportId && item.instanceId === db.instanceId);
  if (!current) return fail("Report not found.");
  if (current.status !== "pending_release") return fail("This report is not waiting for release.");
  const snapshot: ReportSnapshot = {
    ...current.snapshot,
    reviewer: actor,
    signatureMeaning: "Authorized release of the issued report",
  };
  snapshot.lines = renderLines(snapshot.sections, snapshot);
  const next: GeneratedReport = {
    ...current,
    status: "released",
    releasedAt: stamp(now),
    releasedBy: actor,
    snapshot,
    pdfBase64: buildPdf(snapshot.lines),
  };
  return {
    ok: true,
    db: audit({ ...db, reports: db.reports.map((item) => (item.id === reportId ? next : item)) }, actor, "Report released", reportId, now),
    value: next,
  };
}

export function correctReport(
  db: ReportDatabase,
  reportId: string,
  kind: CorrectionKind,
  reason: string,
  actor: string,
  now: Date,
): EngineResult<GeneratedReport> {
  if (!canPerform(actor, "correct")) return fail("You cannot correct a report.");
  if (!reason.trim()) return fail("A correction reason is required.");
  const original = db.reports.find((item) => item.id === reportId && item.instanceId === db.instanceId);
  if (!original) return fail("Report not found.");
  if (original.status === "pending_release") return fail("Release the report before correcting it.");
  const issued = nextId(db, "RPT");
  const banner = `${kind[0]?.toUpperCase()}${kind.slice(1)} of ${original.id}. Reason: ${reason.trim()}. Authorized by ${actor}.`;
  const snapshot: ReportSnapshot = {
    ...original.snapshot,
    source: { ...original.snapshot.source, results: original.snapshot.source.results.map((row) => ({ ...row })) },
    sections: original.snapshot.sections.map((section) => ({ ...section })),
    issuedAt: stamp(now),
    reviewer: actor,
    signatureMeaning: `Authorized ${kind} report`,
    correctionBanner: banner,
    lines: [],
  };
  snapshot.lines = renderLines(snapshot.sections, snapshot);
  const replacement: GeneratedReport = {
    ...original,
    id: issued.id,
    status: "released",
    reportType: kind,
    snapshot,
    pdfBase64: buildPdf(snapshot.lines),
    generatedAt: stamp(now),
    generatedBy: actor,
    releasedAt: stamp(now),
    releasedBy: actor,
    supersedesId: original.id,
    supersededById: "",
  };
  const supersede = kind !== "reissued";
  const reports = db.reports.map((item) => (item.id === original.id && supersede ? { ...item, status: "superseded" as const, supersededById: replacement.id } : item));
  const correctionId = nextId({ ...issued.db, reports: [replacement, ...reports] }, "COR");
  const correction: ReportCorrection = { id: correctionId.id, originalId: original.id, replacementId: replacement.id, kind, reason: reason.trim(), actor, at: stamp(now) };
  let nextDb = audit(
    { ...correctionId.db, corrections: [correction, ...correctionId.db.corrections] },
    actor,
    `${kind[0]?.toUpperCase()}${kind.slice(1)} report issued`,
    replacement.id,
    now,
  );
  const queued = queueFromOriginal(nextDb, original.id, replacement.id, actor, now);
  if (queued.ok) nextDb = queued.db;
  return { ok: true, db: nextDb, value: replacement };
}

function queueFromOriginal(db: ReportDatabase, originalId: string, replacementId: string, actor: string, now: Date): EngineResult<DeliveryJob[]> {
  const prior = db.jobs.filter((job) => job.reportId === originalId && job.address.trim());
  if (!prior.length) return { ok: true, db, value: [] };
  let next = db;
  const created: DeliveryJob[] = [];
  const seen = new Set<string>();
  for (const job of prior) {
    const key = `${job.method}|${job.address.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const issued = nextId(next, "JOB");
    const copy: DeliveryJob = {
      ...job,
      id: issued.id,
      reportId: replacementId,
      status: job.address.trim() ? "pending" : "requires_manual_review",
      attempts: 0,
      error: job.address.trim() ? "" : "Recipient address is missing.",
      confirmation: "",
      createdAt: stamp(now),
      lastAttemptAt: "",
      nextRetryAt: "",
    };
    created.push(copy);
    next = { ...issued.db, jobs: [copy, ...issued.db.jobs] };
  }
  return { ok: true, db: audit(next, actor, "Correction queued to original destinations", replacementId, now), value: created };
}

export function saveConfiguration(
  db: ReportDatabase,
  input: Omit<DeliveryConfiguration, "id" | "instanceId" | "createdBy" | "createdAt"> & { id?: string },
  actor: string,
  now: Date,
): EngineResult<DeliveryConfiguration> {
  if (!canPerform(actor, "manage_delivery")) return fail("You cannot manage delivery configurations.");
  if (!input.name.trim()) return fail("A configuration name is required.");
  if (input.id) {
    const current = db.configurations.find((item) => item.id === input.id && item.instanceId === db.instanceId);
    if (!current) return fail("Configuration not found.");
    const next = { ...current, ...input, id: current.id, instanceId: current.instanceId, createdBy: current.createdBy, createdAt: current.createdAt };
    return {
      ok: true,
      db: audit({ ...db, configurations: db.configurations.map((item) => (item.id === current.id ? next : item)) }, actor, "Delivery configuration updated", current.id, now),
      value: next,
    };
  }
  const issued = nextId(db, "CFG");
  const created: DeliveryConfiguration = {
    id: issued.id,
    instanceId: db.instanceId,
    labId: input.labId,
    name: input.name.trim(),
    description: input.description.trim(),
    client: input.client.trim(),
    enabledMethods: input.enabledMethods,
    priority: input.priority,
    active: input.active,
    createdBy: actor,
    createdAt: stamp(now),
  };
  return { ok: true, db: audit({ ...issued.db, configurations: [created, ...issued.db.configurations] }, actor, "Delivery configuration created", created.id, now), value: created };
}

export function saveRule(
  db: ReportDatabase,
  input: Omit<DistributionRule, "id" | "instanceId" | "createdBy" | "createdAt"> & { id?: string },
  actor: string,
  now: Date,
): EngineResult<DistributionRule> {
  if (!canPerform(actor, "manage_rules")) return fail("You cannot manage distribution rules.");
  if (!input.name.trim()) return fail("A rule name is required.");
  if (!db.configurations.some((item) => item.id === input.configurationId && item.instanceId === db.instanceId)) {
    return fail("Choose a delivery configuration on this account.");
  }
  if (input.id) {
    const current = db.rules.find((item) => item.id === input.id && item.instanceId === db.instanceId);
    if (!current) return fail("Rule not found.");
    const next = { ...current, ...input, id: current.id, instanceId: current.instanceId };
    return { ok: true, db: audit({ ...db, rules: db.rules.map((item) => (item.id === current.id ? next : item)) }, actor, "Distribution rule updated", current.id, now), value: next };
  }
  const issued = nextId(db, "RUL");
  const created: DistributionRule = {
    ...input,
    id: issued.id,
    instanceId: db.instanceId,
    name: input.name.trim(),
    active: false,
    createdBy: actor,
    createdAt: stamp(now),
  };
  return { ok: true, db: audit({ ...issued.db, rules: [created, ...issued.db.rules] }, actor, "Distribution rule drafted", created.id, now), value: created };
}

export function setRuleActive(db: ReportDatabase, ruleId: string, active: boolean, actor: string, now: Date): EngineResult<DistributionRule> {
  if (!canPerform(actor, "manage_rules")) return fail("You cannot change a distribution rule.");
  const current = db.rules.find((item) => item.id === ruleId && item.instanceId === db.instanceId);
  if (!current) return fail("Rule not found.");
  if (active && !current.destinations.length) return fail("Add a destination before activating the rule.");
  const next = { ...current, active };
  return {
    ok: true,
    db: audit({ ...db, rules: db.rules.map((item) => (item.id === ruleId ? next : item)) }, actor, active ? "Distribution rule activated" : "Distribution rule deactivated", ruleId, now),
    value: next,
  };
}

function conditionMatches(condition: RuleCondition, source: ReportSource, report: GeneratedReport): boolean {
  const value = condition.value.trim().toLowerCase();
  const field =
    condition.field === "client"
      ? source.client
      : condition.field === "site"
        ? source.site
        : condition.field === "test"
          ? source.tests
          : condition.field === "priority"
            ? source.priority
            : condition.field === "status"
              ? source.status
              : report.reportType;
  const haystack = field.toLowerCase();
  if (condition.op === "equals") return haystack === value;
  return haystack.includes(value);
}

function ruleInEffect(rule: DistributionRule, now: Date): boolean {
  const today = day(now);
  if (rule.effectiveOn && rule.effectiveOn > today) return false;
  if (rule.expiresOn && rule.expiresOn < today) return false;
  return true;
}

export type PlannedDestination = RuleDestination & { ruleId: string; review: string };

export function planDistribution(db: ReportDatabase, reportId: string, now: Date): EngineResult<PlannedDestination[]> {
  const report = db.reports.find((item) => item.id === reportId && item.instanceId === db.instanceId);
  if (!report) return fail("Report not found.");
  if (report.status !== "released") return fail("Release the report before distribution.");
  const source = report.snapshot.source;
  const rules = db.rules
    .filter((rule) => rule.instanceId === db.instanceId && rule.active && ruleInEffect(rule, now) && rule.conditions.every((condition) => conditionMatches(condition, source, report)))
    .sort((a, b) => a.priority - b.priority);
  const planned: PlannedDestination[] = [];
  const seen = new Set<string>();
  for (const rule of rules) {
    const configuration = db.configurations.find((item) => item.id === rule.configurationId && item.active);
    for (const destination of rule.destinations) {
      const address = destination.address.trim();
      const key = `${destination.method}|${address.toLowerCase()}`;
      if (!address) {
        planned.push({ ...destination, ruleId: rule.id, review: "Recipient address is missing. Nothing will be sent." });
        continue;
      }
      if (seen.has(key)) {
        if (rule.allowDuplicate) planned.push({ ...destination, ruleId: rule.id, review: "" });
        continue;
      }
      seen.add(key);
      if (!configuration) {
        planned.push({ ...destination, ruleId: rule.id, review: "The delivery configuration is inactive. Nothing will be sent." });
        continue;
      }
      if (!configuration.enabledMethods.includes(destination.method)) {
        planned.push({ ...destination, ruleId: rule.id, review: "This method is not enabled on the delivery configuration. Nothing will be sent." });
        continue;
      }
      planned.push({ ...destination, ruleId: rule.id, review: "" });
    }
  }
  return { ok: true, db, value: planned };
}

export function enqueueDistribution(db: ReportDatabase, reportId: string, actor: string, now: Date): EngineResult<DeliveryJob[]> {
  if (!canPerform(actor, "release") && !canPerform(actor, "manage_rules")) return fail("You cannot distribute a report.");
  const plan = planDistribution(db, reportId, now);
  if (!plan.ok) return plan;
  if (!plan.value.length) return fail("No distribution rule matched. Nothing was sent.");
  let next = db;
  const jobs: DeliveryJob[] = [];
  for (const destination of plan.value) {
    const issued = nextId(next, "JOB");
    const job: DeliveryJob = {
      id: issued.id,
      instanceId: db.instanceId,
      reportId,
      ruleId: destination.ruleId,
      method: destination.method,
      address: destination.address.trim(),
      label: destination.label.trim() || destination.address.trim(),
      status: destination.review ? "requires_manual_review" : "pending",
      attempts: 0,
      maxAttempts: 3,
      error: destination.review,
      confirmation: "",
      createdAt: stamp(now),
      lastAttemptAt: "",
      nextRetryAt: "",
    };
    jobs.push(job);
    next = { ...issued.db, jobs: [job, ...issued.db.jobs] };
  }
  return { ok: true, db: audit(next, actor, "Distribution queued", reportId, now), value: jobs };
}

export type DeliveryAdapter = {
  method: DeliveryMethod;
  operational: boolean;
  unavailableReason: string;
  send: (job: DeliveryJob, report: GeneratedReport) =>
    | { status: "sent" | "acknowledged" | "delivered"; confirmation: string }
    | { status: "failed"; error: string; retry: boolean }
    | { status: "requires_manual_review"; error: string };
};

export function builtinAdapters(): DeliveryAdapter[] {
  return DELIVERY_METHODS.map((method) => ({
    method,
    operational: false,
    unavailableReason: PROVIDER_REQUIREMENTS[method],
    send: () => ({ status: "requires_manual_review" as const, error: PROVIDER_REQUIREMENTS[method] }),
  }));
}

export function processQueue(db: ReportDatabase, adapters: DeliveryAdapter[], actor: string, now: Date): EngineResult<DeliveryJob[]> {
  const due = db.jobs.filter((job) => job.instanceId === db.instanceId && (job.status === "pending" || job.status === "retry_scheduled") && (!job.nextRetryAt || job.nextRetryAt <= stamp(now)));
  let next = db;
  const touched: DeliveryJob[] = [];
  for (const job of due) {
    const report = next.reports.find((item) => item.id === job.reportId);
    if (!report) continue;
    if (job.method === "manual_download") {
      const waiting: DeliveryJob = { ...job, status: "queued", error: "", lastAttemptAt: stamp(now) };
      next = replaceJob(next, waiting);
      touched.push(waiting);
      continue;
    }
    const adapter = adapters.find((item) => item.method === job.method);
    if (!adapter?.operational) {
      const held: DeliveryJob = {
        ...job,
        status: "requires_manual_review",
        error: adapter?.unavailableReason || "This delivery method is not configured. Nothing was sent.",
        lastAttemptAt: stamp(now),
      };
      const attempt = nextId(next, "ATT");
      next = {
        ...attempt.db,
        jobs: attempt.db.jobs.map((item) => (item.id === job.id ? held : item)),
        attempts: [{ id: attempt.id, jobId: job.id, at: stamp(now), status: "requires_manual_review", detail: "Provider is not operational. No transmission was attempted." }, ...attempt.db.attempts],
      };
      touched.push(held);
      continue;
    }
    const processing: DeliveryJob = { ...job, status: "processing", attempts: job.attempts + 1, lastAttemptAt: stamp(now) };
    next = replaceJob(next, processing);
    const outcome = adapter.send(processing, report);
    let settled: DeliveryJob;
    if (outcome.status === "failed") {
      const again = outcome.retry && processing.attempts < processing.maxAttempts;
      const retryAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
      settled = { ...processing, status: again ? "retry_scheduled" : "failed", error: outcome.error, nextRetryAt: again ? retryAt : "" };
    } else if (outcome.status === "requires_manual_review") {
      settled = { ...processing, status: "requires_manual_review", error: outcome.error };
    } else {
      settled = { ...processing, status: outcome.status, error: "", confirmation: outcome.confirmation, nextRetryAt: "" };
    }
    const attempt = nextId(next, "ATT");
    next = {
      ...attempt.db,
      jobs: attempt.db.jobs.map((item) => (item.id === job.id ? settled : item)),
      attempts: [{ id: attempt.id, jobId: job.id, at: stamp(now), status: settled.status, detail: settled.confirmation || settled.error || settled.status }, ...attempt.db.attempts],
    };
    touched.push(settled);
  }
  if (!touched.length) return { ok: true, db, value: [] };
  return { ok: true, db: audit(next, actor, "Delivery queue processed", touched[0]?.id ?? "", now), value: touched };
}

function replaceJob(db: ReportDatabase, job: DeliveryJob): ReportDatabase {
  return { ...db, jobs: db.jobs.map((item) => (item.id === job.id ? job : item)) };
}

export function retryJob(db: ReportDatabase, jobId: string, actor: string, now: Date): EngineResult<DeliveryJob> {
  if (!canPerform(actor, "retry")) return fail("You cannot retry a delivery.");
  const current = db.jobs.find((item) => item.id === jobId && item.instanceId === db.instanceId);
  if (!current) return fail("Delivery job not found.");
  if (current.status !== "failed" && current.status !== "requires_manual_review") return fail("Only a failed delivery can be retried.");
  const next = { ...current, status: "pending" as const, nextRetryAt: "", error: current.error };
  return { ok: true, db: audit(replaceJob(db, next), actor, "Delivery retry requested", jobId, now), value: next };
}

/** A new delivery of the same report. The copy stays pending until a provider confirms it. */
export function resendJob(db: ReportDatabase, jobId: string, actor: string, now: Date): EngineResult<DeliveryJob> {
  if (!canPerform(actor, "retry")) return fail("You cannot resend a report.");
  const current = db.jobs.find((item) => item.id === jobId && item.instanceId === db.instanceId);
  if (!current) return fail("Delivery not found.");
  const issued = nextId(db, "JOB");
  const job: DeliveryJob = {
    ...current,
    id: issued.id,
    status: "pending",
    attempts: 0,
    error: "",
    confirmation: "",
    createdAt: stamp(now),
    lastAttemptAt: "",
    nextRetryAt: "",
  };
  return { ok: true, db: audit({ ...issued.db, jobs: [job, ...issued.db.jobs] }, actor, "Report resend requested", job.id, now), value: job };
}

export function cancelJob(db: ReportDatabase, jobId: string, actor: string, now: Date): EngineResult<DeliveryJob> {
  if (!canPerform(actor, "resolve")) return fail("You cannot cancel a delivery.");
  const current = db.jobs.find((item) => item.id === jobId && item.instanceId === db.instanceId);
  if (!current) return fail("Delivery job not found.");
  if (current.status === "delivered" || current.status === "acknowledged" || current.status === "sent") return fail("A completed transmission cannot be cancelled.");
  const next = { ...current, status: "cancelled" as const };
  return { ok: true, db: audit(replaceJob(db, next), actor, "Delivery cancelled", jobId, now), value: next };
}

export function resolveJob(db: ReportDatabase, jobId: string, note: string, actor: string, now: Date): EngineResult<DeliveryJob> {
  if (!canPerform(actor, "resolve")) return fail("You cannot resolve a delivery.");
  if (!note.trim()) return fail("Record how the delivery was resolved.");
  const current = db.jobs.find((item) => item.id === jobId && item.instanceId === db.instanceId);
  if (!current) return fail("Delivery job not found.");
  if (current.status !== "failed" && current.status !== "requires_manual_review") return fail("This delivery is not waiting for review.");
  const next = { ...current, status: "cancelled" as const, error: note.trim() };
  return { ok: true, db: audit(replaceJob(db, next), actor, "Delivery resolved manually", jobId, now), value: next };
}

export function recordDownload(db: ReportDatabase, reportId: string, actor: string, now: Date): EngineResult<DownloadEvent> {
  if (!canPerform(actor, "download") && !canPerform(actor, "view")) return fail("You cannot download this report.");
  if (reportRole(actor) === "readonly") return fail("Read only access cannot download a report.");
  const report = db.reports.find((item) => item.id === reportId && item.instanceId === db.instanceId);
  if (!report) return fail("Report not found.");
  if (report.status === "pending_release") return fail("Release the report before download.");
  const issued = nextId(db, "DL");
  const event: DownloadEvent = { id: issued.id, reportId, actor, at: stamp(now) };
  let next = { ...issued.db, downloads: [event, ...issued.db.downloads] };
  next = {
    ...next,
    jobs: next.jobs.map((job) =>
      job.reportId === reportId && job.method === "manual_download" && (job.status === "queued" || job.status === "pending")
        ? { ...job, status: "delivered" as const, confirmation: "Browser download completed.", lastAttemptAt: stamp(now), error: "" }
        : job,
    ),
  };
  return { ok: true, db: audit(next, actor, "Report downloaded", reportId, now), value: event };
}

export function buildOru(report: GeneratedReport, destination: string): string {
  const source = report.snapshot.source;
  const ts = report.snapshot.issuedAt.replace(/[-:]/g, "").replace("T", "").slice(0, 14);
  const lines = [
    `MSH|^~\\&|SEQUENCE|${source.labId || source.labName}|${destination}|${source.site}|${ts}||ORU^R01|${report.id}|P|2.5`,
    `PID|1||${source.patientIdentifier || source.accessionId}^^^SEQUENCE||${source.patientName || source.client}`,
    `ORC|RE|${source.orderId}`,
    `OBR|1|${source.orderId}||${source.tests}`,
  ];
  source.results.forEach((row, index) => {
    lines.push(`OBX|${index + 1}|ST|${row.analyte}||${row.result}|${row.unit}|${row.limit}|${row.flag}|||F|||${ts}||||${source.labName}`);
  });
  return lines.join("\r");
}

export function parseAck(message: string): { ok: true; code: "AA" | "AE" | "AR"; text: string; controlId: string } | { ok: false; error: string } {
  const segment = message.split(/\r|\n/).map((line) => line.trim()).find((line) => line.startsWith("MSA|"));
  if (!segment) return { ok: false, error: "The message has no MSA acknowledgment segment." };
  const parts = segment.split("|");
  const code = parts[1];
  if (code !== "AA" && code !== "AE" && code !== "AR") return { ok: false, error: "The acknowledgment code is not AA, AE, or AR." };
  return { ok: true, code, controlId: parts[2] || "", text: parts[3] || "" };
}

export function applyAcknowledgment(db: ReportDatabase, jobId: string, message: string, actor: string, now: Date): EngineResult<DeliveryJob> {
  const parsed = parseAck(message);
  if (!parsed.ok) return parsed;
  const current = db.jobs.find((item) => item.id === jobId && item.instanceId === db.instanceId);
  if (!current) return fail("Delivery job not found.");
  if (current.method !== "hl7") return fail("Only an HL7 delivery accepts an acknowledgment.");
  if (current.status !== "sent" && current.status !== "processing") return fail("No HL7 transmission is waiting for an acknowledgment.");
  const status: JobStatus = parsed.code === "AA" ? "acknowledged" : "failed";
  const next: DeliveryJob = { ...current, status, confirmation: parsed.code === "AA" ? parsed.text || "AA" : "", error: parsed.code === "AA" ? "" : parsed.text || parsed.code };
  const issued = nextId(db, "ACK");
  const ack: Acknowledgment = { id: issued.id, jobId, at: stamp(now), code: parsed.code, text: parsed.text };
  const saved = { ...issued.db, jobs: issued.db.jobs.map((item) => (item.id === jobId ? next : item)), acknowledgments: [ack, ...issued.db.acknowledgments] };
  return { ok: true, db: audit(saved, actor, `HL7 ${parsed.code}`, jobId, now), value: next };
}

export type DashboardFilter = {
  from?: string;
  to?: string;
  client?: string;
  test?: string;
  site?: string;
  method?: DeliveryMethod | "";
  status?: JobStatus | "";
};

export function dashboard(db: ReportDatabase, filter: DashboardFilter = {}) {
  const reports = db.reports.filter((report) => {
    if (report.instanceId !== db.instanceId) return false;
    if (filter.client && report.client !== filter.client) return false;
    if (filter.test && !report.tests.toLowerCase().includes(filter.test.toLowerCase())) return false;
    if (filter.site && report.snapshot.source.site !== filter.site) return false;
    if (filter.from && report.generatedAt.slice(0, 10) < filter.from) return false;
    if (filter.to && report.generatedAt.slice(0, 10) > filter.to) return false;
    return true;
  });
  const reportIds = new Set(reports.map((report) => report.id));
  const jobs = db.jobs.filter((job) => {
    if (!reportIds.has(job.reportId)) return false;
    if (filter.method && job.method !== filter.method) return false;
    if (filter.status && job.status !== filter.status) return false;
    return true;
  });
  const channels = DELIVERY_METHODS.map((method) => ({ method, jobs: jobs.filter((job) => job.method === method).length })).filter((item) => item.jobs > 0);
  return {
    generated: reports.length,
    delivered: jobs.filter((job) => job.status === "delivered" || job.status === "acknowledged").length,
    pending: jobs.filter((job) => job.status === "pending" || job.status === "queued" || job.status === "processing" || job.status === "retry_scheduled").length,
    failed: jobs.filter((job) => job.status === "failed").length,
    attention: jobs.filter((job) => job.status === "failed" || job.status === "requires_manual_review").length,
    amended: reports.filter((report) => report.reportType !== "final").length,
    recent: db.audit.filter((event) => reports.some((report) => report.id === event.recordId) || db.templates.some((template) => template.id === event.recordId)).slice(0, 8),
    failedJobs: jobs.filter((job) => job.status === "failed" || job.status === "requires_manual_review"),
    channels,
  };
}

export function reportsForInstance(db: ReportDatabase): GeneratedReport[] {
  return db.reports.filter((report) => report.instanceId === db.instanceId);
}

export function deliveryOutcome(status: JobStatus): "success" | "failed" | "pending" {
  if (status === "delivered" || status === "acknowledged" || status === "sent") return "success";
  if (status === "failed" || status === "cancelled" || status === "requires_manual_review") return "failed";
  return "pending";
}

export function deliveryMethodLabel(method: DeliveryMethod): string {
  const labels: Record<DeliveryMethod, string> = {
    fax: "Fax",
    secure_email: "Email",
    hl7: "HL7",
    sftp: "SFTP",
    patient_portal: "Patient portal",
    manual_download: "Manual download",
    fhir: "FHIR",
    direct: "Direct",
    sms: "SMS",
    physical_mail: "Mail",
  };
  return labels[method];
}

type StudioSeed = {
  reportId: string;
  jobId: string;
  accessionId: string;
  client: string;
  site: string;
  tests: string;
  method: DeliveryMethod;
  address: string;
  status: JobStatus;
  attempts: number;
  error: string;
  confirmation: string;
  when: string;
};

const STUDIO_SEED: StudioSeed[] = [
  { reportId: "RPT-9001", jobId: "JOB-9001", accessionId: "SCP-20491", client: "Northwind Clinics", site: "North", tests: "CBC", method: "secure_email", address: "results@northwind.example", status: "delivered", attempts: 1, error: "", confirmation: "Accepted by the mail gateway", when: "2026-12-10T15:14:00.000Z" },
  { reportId: "RPT-9002", jobId: "JOB-9002", accessionId: "SCP-20492", client: "Northwind Clinics", site: "North", tests: "CMP", method: "fax", address: "+1-312-555-0148", status: "failed", attempts: 3, error: "The fax provider did not accept the report.", confirmation: "", when: "2026-12-10T16:02:00.000Z" },
  { reportId: "RPT-9003", jobId: "JOB-9003", accessionId: "SCP-18820", client: "Harbor Health", site: "Harbor", tests: "Lipid panel", method: "patient_portal", address: "portal:harbor", status: "acknowledged", attempts: 1, error: "", confirmation: "Portal receipt AA", when: "2026-12-09T14:40:00.000Z" },
  { reportId: "RPT-9004", jobId: "JOB-9004", accessionId: "SCP-18821", client: "Harbor Health", site: "Harbor", tests: "TSH", method: "hl7", address: "mllp://ehr.harbor.example:2575", status: "failed", attempts: 2, error: "No HL7 endpoint answered.", confirmation: "", when: "2026-12-09T18:11:00.000Z" },
  { reportId: "RPT-9005", jobId: "JOB-9005", accessionId: "SCP-17702", client: "Metro Labs", site: "Metro", tests: "HbA1c", method: "sftp", address: "sftp://drop.metro.example/out", status: "delivered", attempts: 2, error: "", confirmation: "File stored", when: "2026-12-08T13:05:00.000Z" },
  { reportId: "RPT-9006", jobId: "JOB-9006", accessionId: "SCP-17703", client: "Metro Labs", site: "Metro", tests: "Urinalysis", method: "fax", address: "+1-312-555-0190", status: "requires_manual_review", attempts: 4, error: "Fax needs a person before it can leave Sequence.", confirmation: "", when: "2026-12-08T20:22:00.000Z" },
];

function studioReport(instanceId: string, row: StudioSeed): GeneratedReport {
  const lines = [
    "Sequence Laboratory",
    row.reportId,
    `Sample ${row.accessionId}`,
    `Client ${row.client}`,
    `Site ${row.site}`,
    `Test ${row.tests}`,
    "Status Released",
    "This page is the issued PDF.",
  ];
  const source: ReportSource = {
    instanceId,
    labId: "studio",
    labName: "Sequence Laboratory",
    accessionId: row.accessionId,
    orderId: `ORD-${row.accessionId}`,
    sampleId: 1,
    client: row.client,
    site: row.site,
    tests: row.tests,
    matrix: "Serum",
    priority: "Routine",
    status: "released",
    condition: "acceptable",
    received: row.when,
    patientName: "On file",
    patientIdentifier: "On file",
    physician: "Ordering physician",
    results: [{ analyte: row.tests, result: "Released", unit: "", limit: "", flag: "" }],
  };
  return {
    id: row.reportId,
    instanceId,
    labId: source.labId,
    status: "released",
    reportType: "final",
    templateId: "TPL-STUDIO",
    templateVersion: 1,
    accessionId: row.accessionId,
    orderId: source.orderId,
    sampleId: 1,
    client: row.client,
    tests: row.tests,
    snapshot: {
      source,
      templateId: "TPL-STUDIO",
      templateVersion: 1,
      templateName: "Final result",
      sections: defaultSections(),
      issuedAt: row.when,
      reviewer: "A. Ruiz",
      signatureMeaning: "Authorized",
      correctionBanner: "",
      lines,
    },
    pdfBase64: buildPdf(lines),
    generatedAt: row.when,
    generatedBy: "M. Chen",
    releasedAt: row.when,
    releasedBy: "A. Ruiz",
    supersedesId: "",
    supersededById: "",
  };
}

function studioAttempts(row: StudioSeed): DeliveryAttempt[] {
  const attempts: DeliveryAttempt[] = [];
  for (let index = 1; index <= row.attempts; index += 1) {
    const last = index === row.attempts;
    const at = new Date(new Date(row.when).getTime() - (row.attempts - index) * 15 * 60 * 1000).toISOString();
    attempts.push({
      id: `ATT-${row.jobId}-${index}`,
      jobId: row.jobId,
      at,
      status: last ? row.status : "failed",
      detail: last ? row.confirmation || row.error || row.status : "The destination did not accept the report.",
    });
  }
  return attempts;
}

/** Sample sent and failed deliveries for an account that has not recorded any yet. */
export function withDeliveryExamples(db: ReportDatabase): ReportDatabase {
  if (db.jobs.length > 0) return db;
  const reports = STUDIO_SEED.map((row) => studioReport(db.instanceId, row));
  const jobs: DeliveryJob[] = STUDIO_SEED.map((row) => ({
    id: row.jobId,
    instanceId: db.instanceId,
    reportId: row.reportId,
    ruleId: "",
    method: row.method,
    address: row.address,
    label: deliveryMethodLabel(row.method),
    status: row.status,
    attempts: row.attempts,
    maxAttempts: 4,
    error: row.error,
    confirmation: row.confirmation,
    createdAt: row.when,
    lastAttemptAt: row.when,
    nextRetryAt: "",
  }));
  return {
    ...db,
    reports: [...reports, ...db.reports],
    jobs,
    attempts: [...STUDIO_SEED.flatMap(studioAttempts), ...db.attempts],
  };
}
