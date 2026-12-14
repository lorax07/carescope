import { useEffect, useState } from "react";
import { readLimsSession } from "../limsSession";
import { verifyReviewerPin } from "../reviewerPin";
import { currentResultFlags, resultFlagKey } from "../resultFlags";
import { findSample, getSamples, sampleResults } from "../samples";
import { currentInstanceId, currentLabId, currentLabName, moduleStorageKey, readJson, writeJson } from "../storageScope";
import {
  applyAcknowledgment,
  cancelJob,
  correctReport,
  createTemplate,
  deactivateTemplate,
  duplicateTemplate,
  emptyDatabase,
  enqueueDistribution,
  generateReport,
  newTemplateVersion,
  planDistribution,
  processQueue,
  resendJob,
  withDeliveryExamples,
  builtinAdapters,
  recordDownload,
  releaseReport,
  resolveJob,
  retryJob,
  saveConfiguration,
  saveRule,
  setRuleActive,
  submitTemplate,
  activateTemplate,
  approveTemplate,
  retireTemplate,
  updateDraft,
  canPerform,
  reportRole,
  type CorrectionKind,
  type DeliveryConfiguration,
  type DeliveryJob,
  type DistributionRule,
  type EngineResult,
  type ReportDatabase,
  type ReportPermission,
  type ReportSource,
  type ReportTemplate,
} from "./reportsEngine";

const listeners = new Set<() => void>();

function keyFor(instanceId = currentInstanceId()): string {
  return moduleStorageKey("lab_operations", "reports", instanceId);
}

function load(): ReportDatabase {
  const instanceId = currentInstanceId();
  const stored = readJson<ReportDatabase>(keyFor(instanceId));
  const base = !stored || stored.version !== 1 || stored.instanceId !== instanceId ? emptyDatabase(instanceId) : stored;
  if (base.jobs.length > 0) return base;
  const seeded = withDeliveryExamples(base);
  try {
    writeJson(keyFor(instanceId), seeded);
  } catch {
    /* Storage can be unavailable while tests import the module. */
  }
  return seeded;
}

let current = load();

function commit(db: ReportDatabase): void {
  current = db;
  writeJson(keyFor(db.instanceId), db);
  listeners.forEach((listener) => listener());
}

function apply<T>(result: EngineResult<T>): EngineResult<T> {
  if (result.ok) commit(result.db);
  return result;
}

function pinGate(pin: string): string | null {
  if (!pin.trim()) return "Enter the reviewer PIN.";
  if (!verifyReviewerPin(pin)) return "Reviewer PIN does not match.";
  return null;
}

export function reportActor(): string {
  try {
    return readLimsSession()?.username || "M. Chen";
  } catch {
    return "M. Chen";
  }
}

export function actorCan(permission: ReportPermission, actor = reportActor()): boolean {
  return canPerform(actor, permission);
}

export function actorRole(actor = reportActor()): string {
  return reportRole(actor);
}

export function useReports(): ReportDatabase {
  const [state, setState] = useState(current);
  useEffect(() => {
    const sync = () => setState(load());
    if (current.instanceId !== currentInstanceId()) current = load();
    sync();
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);
  return state;
}

export function sourceForAccession(accessionId: string): ReportSource | null {
  const sample = findSample(accessionId);
  if (!sample) return null;
  const flags = currentResultFlags();
  const rows = sampleResults(sample.accessionId) ?? [];
  return {
    instanceId: currentInstanceId(),
    labId: sample.labId || currentLabId(),
    labName: currentLabName() || sample.site,
    accessionId: sample.accessionId,
    orderId: sample.orderId,
    sampleId: sample.sampleId,
    client: sample.client,
    site: sample.site,
    tests: sample.tests,
    matrix: sample.matrix,
    priority: sample.priority,
    status: sample.status,
    condition: sample.condition,
    received: sample.received,
    patientName: "",
    patientIdentifier: "",
    physician: "",
    results: rows.map((row) => ({
      analyte: row.analyte,
      result: row.result,
      unit: row.unit,
      limit: row.limit,
      flag: flags.get(resultFlagKey(sample.accessionId, row.analyte))?.reason ?? "",
    })),
  };
}

export function eligibleAccessions(): ReportSource[] {
  return getSamples()
    .map((sample) => sourceForAccession(sample.accessionId))
    .filter((source): source is ReportSource => Boolean(source && source.status === "released" && source.results.length > 0 && source.condition !== "cancelled" && source.condition !== "rejected"));
}

export function draftTemplate(input: { name: string; description: string; category: string; tests: string; clients: string; effectiveOn: string; expiresOn: string }) {
  return apply(
    createTemplate(
      current,
      {
        name: input.name,
        description: input.description,
        category: input.category,
        labId: currentLabId(),
        labName: currentLabName(),
        tests: input.tests.split(","),
        clients: input.clients.split(","),
        effectiveOn: input.effectiveOn,
        expiresOn: input.expiresOn,
      },
      reportActor(),
      new Date(),
    ),
  );
}

export function saveTemplateDraft(template: ReportTemplate) {
  return apply(
    updateDraft(
      current,
      template.id,
      {
        name: template.name,
        description: template.description,
        category: template.category,
        tests: template.tests,
        clients: template.clients,
        effectiveOn: template.effectiveOn,
        expiresOn: template.expiresOn,
        sections: template.sections,
      },
      reportActor(),
      new Date(),
    ),
  );
}

export function copyTemplate(templateId: string) {
  return apply(duplicateTemplate(current, templateId, reportActor(), new Date()));
}

export function submitTemplateDraft(templateId: string) {
  return apply(submitTemplate(current, templateId, reportActor(), new Date()));
}

export function approveTemplateDraft(templateId: string, pin: string) {
  const denied = pinGate(pin);
  if (denied) return { ok: false as const, error: denied };
  return apply(approveTemplate(current, templateId, reportActor(), new Date()));
}

export function activateTemplateDraft(templateId: string) {
  return apply(activateTemplate(current, templateId, reportActor(), new Date()));
}

export function retireTemplateDraft(templateId: string) {
  return apply(retireTemplate(current, templateId, reportActor(), new Date()));
}

export function deactivateTemplateDraft(templateId: string) {
  return apply(deactivateTemplate(current, templateId, reportActor(), new Date()));
}

export function startTemplateVersion(templateId: string) {
  return apply(newTemplateVersion(current, templateId, reportActor(), new Date()));
}

export function issueReport(accessionId: string, templateId: string) {
  const source = sourceForAccession(accessionId);
  if (!source) return { ok: false as const, error: "Order not found." };
  source.instanceId = current.instanceId;
  return apply(generateReport(current, source, templateId, reportActor(), new Date()));
}

export function releaseIssuedReport(reportId: string, pin: string) {
  const denied = pinGate(pin);
  if (denied) return { ok: false as const, error: denied };
  return apply(releaseReport(current, reportId, reportActor(), new Date()));
}

export function issueCorrection(reportId: string, kind: CorrectionKind, reason: string, pin: string) {
  const denied = pinGate(pin);
  if (denied) return { ok: false as const, error: denied };
  return apply(correctReport(current, reportId, kind, reason, reportActor(), new Date()));
}

export function saveDeliveryConfiguration(input: Omit<DeliveryConfiguration, "id" | "instanceId" | "createdBy" | "createdAt" | "labId"> & { id?: string }) {
  return apply(saveConfiguration(current, { ...input, labId: currentLabId() }, reportActor(), new Date()));
}

export function saveDistributionRule(input: Omit<DistributionRule, "id" | "instanceId" | "createdBy" | "createdAt" | "labId" | "active"> & { id?: string }) {
  const existing = input.id ? current.rules.find((item) => item.id === input.id) : undefined;
  return apply(saveRule(current, { ...input, labId: currentLabId(), active: existing?.active ?? false }, reportActor(), new Date()));
}

export function activateDistributionRule(ruleId: string, active: boolean) {
  return apply(setRuleActive(current, ruleId, active, reportActor(), new Date()));
}

export function previewRule(ruleId: string, reportId: string) {
  const rule = current.rules.find((item) => item.id === ruleId);
  if (!rule) return { ok: false as const, error: "Rule not found." };
  const trial = { ...current, rules: current.rules.map((item) => ({ ...item, active: item.id === ruleId })) };
  return planDistribution(trial, reportId, new Date());
}

export function distributeReport(reportId: string) {
  return apply(enqueueDistribution(current, reportId, reportActor(), new Date()));
}

export function runDeliveryQueue() {
  return apply(processQueue(current, builtinAdapters(), reportActor(), new Date()));
}

export function retryDelivery(jobId: string) {
  return apply(retryJob(current, jobId, reportActor(), new Date()));
}

export function resendDelivery(jobId: string): EngineResult<DeliveryJob> {
  const requested = apply(resendJob(current, jobId, reportActor(), new Date()));
  if (!requested.ok) return requested;
  const processed = apply(processQueue(current, builtinAdapters(), reportActor(), new Date()));
  if (!processed.ok) return { ok: false, error: processed.error };
  const job = current.jobs.find((item) => item.id === requested.value.id);
  return job ? { ok: true, db: current, value: job } : requested;
}

export function cancelDelivery(jobId: string) {
  return apply(cancelJob(current, jobId, reportActor(), new Date()));
}

export function resolveDelivery(jobId: string, note: string) {
  return apply(resolveJob(current, jobId, note, reportActor(), new Date()));
}

export function downloadReport(reportId: string) {
  return apply(recordDownload(current, reportId, reportActor(), new Date()));
}

export function acceptAcknowledgment(jobId: string, message: string) {
  return apply(applyAcknowledgment(current, jobId, message, reportActor(), new Date()));
}

export function setRetentionDays(days: number) {
  if (!actorCan("manage_delivery")) return { ok: false as const, error: "You cannot change retention." };
  if (!Number.isInteger(days) || days < 30) return { ok: false as const, error: "Retention must be at least 30 days." };
  const next = { ...current, retentionDays: days };
  commit(next);
  return { ok: true as const, db: next, value: days };
}
