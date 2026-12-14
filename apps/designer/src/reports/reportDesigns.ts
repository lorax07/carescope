import { useEffect, useState } from "react";
import { currentInstanceId, moduleStorageKey, readJson, writeJson } from "../storageScope";

export type DesignField = {
  id: string;
  label: string;
  group: "Data source" | "Parameter";
  table: string;
};

export type VisualTemplate = "clinical" | "compact" | "letter";

export type ReportDesign = {
  id: string;
  name: string;
  reportType: string;
  origin: "template" | "scratch";
  visual: VisualTemplate;
  fields: DesignField[];
  schedule: string;
  condition: string;
  paths: string[];
  updatedAt: string;
};

export const VISUAL_TEMPLATES: { id: VisualTemplate; label: string }[] = [
  { id: "clinical", label: "Clinical result" },
  { id: "compact", label: "Compact" },
  { id: "letter", label: "Letter" },
];

export const DESIGN_SCHEDULES = ["On release", "Every morning", "Weekly", "Manual"] as const;

export const DESIGN_CONDITIONS = [
  "When the sample is released",
  "When a result is abnormal",
  "When the client asks for a copy",
  "Always",
] as const;

export const DESIGN_PATHS = ["Email", "Fax", "HL7", "Patient portal", "SFTP", "Direct"] as const;

export const DESIGN_PALETTE: DesignField[] = [
  { id: "accession.sample", label: "Sample id", group: "Data source", table: "Accession" },
  { id: "accession.client", label: "Client", group: "Data source", table: "Accession" },
  { id: "accession.site", label: "Site", group: "Data source", table: "Accession" },
  { id: "accession.order", label: "Order id", group: "Data source", table: "Accession" },
  { id: "accession.collected", label: "Collected", group: "Data source", table: "Accession" },
  { id: "result.test", label: "Test", group: "Data source", table: "Results" },
  { id: "result.value", label: "Result", group: "Data source", table: "Results" },
  { id: "result.unit", label: "Units", group: "Data source", table: "Results" },
  { id: "result.limit", label: "Reference range", group: "Data source", table: "Results" },
  { id: "result.flag", label: "Flag", group: "Data source", table: "Results" },
  { id: "db.lab", label: "Laboratory", group: "Data source", table: "Database" },
  { id: "db.physician", label: "Ordering physician", group: "Data source", table: "Database" },
  { id: "param.dates", label: "Date range", group: "Parameter", table: "Parameters" },
  { id: "param.user", label: "Current user", group: "Parameter", table: "Parameters" },
  { id: "param.samples", label: "Sample ids", group: "Parameter", table: "Parameters" },
  { id: "param.results", label: "Results", group: "Parameter", table: "Parameters" },
  { id: "param.priority", label: "Priority", group: "Parameter", table: "Parameters" },
];

export const TEMPLATE_FIELDS: DesignField[] = DESIGN_PALETTE.filter((field) =>
  ["accession.sample", "accession.client", "result.test", "result.value", "result.unit", "param.dates", "param.user"].includes(field.id),
);

const STARTER: ReportDesign[] = [
  {
    id: "DSN-1001",
    name: "Final result",
    reportType: "Result",
    origin: "template",
    visual: "clinical",
    fields: TEMPLATE_FIELDS,
    schedule: "On release",
    condition: "When the sample is released",
    paths: ["Email", "Fax"],
    updatedAt: "2026-12-08T15:00:00.000Z",
  },
  {
    id: "DSN-1002",
    name: "Corrected result",
    reportType: "Result",
    origin: "template",
    visual: "clinical",
    fields: TEMPLATE_FIELDS,
    schedule: "On release",
    condition: "When a result is abnormal",
    paths: ["Email", "HL7"],
    updatedAt: "2026-12-08T15:10:00.000Z",
  },
  {
    id: "DSN-1003",
    name: "Patient summary",
    reportType: "Patient",
    origin: "template",
    visual: "letter",
    fields: DESIGN_PALETTE.filter((field) => ["accession.sample", "accession.client", "db.physician", "param.dates"].includes(field.id)),
    schedule: "Weekly",
    condition: "When the client asks for a copy",
    paths: ["Patient portal", "Email"],
    updatedAt: "2026-12-07T15:00:00.000Z",
  },
  {
    id: "DSN-1004",
    name: "QC summary",
    reportType: "Quality",
    origin: "scratch",
    visual: "compact",
    fields: DESIGN_PALETTE.filter((field) => ["result.test", "result.value", "result.flag", "param.user"].includes(field.id)),
    schedule: "Every morning",
    condition: "Always",
    paths: ["SFTP"],
    updatedAt: "2026-12-06T15:00:00.000Z",
  },
  {
    id: "DSN-1005",
    name: "Client packet",
    reportType: "Client",
    origin: "template",
    visual: "letter",
    fields: DESIGN_PALETTE.filter((field) => ["accession.client", "accession.order", "result.test", "param.dates"].includes(field.id)),
    schedule: "Weekly",
    condition: "When the sample is released",
    paths: ["Email", "Direct"],
    updatedAt: "2026-12-05T15:00:00.000Z",
  },
];

const listeners = new Set<() => void>();

function key(): string {
  return moduleStorageKey("lab_operations", "report-designs", currentInstanceId());
}

function load(): ReportDesign[] {
  try {
    const stored = readJson<ReportDesign[]>(key());
    if (stored?.length) return stored;
    writeJson(key(), STARTER);
    return STARTER;
  } catch {
    return STARTER;
  }
}

let current = load();

export function saveReportDesign(design: ReportDesign): void {
  const next = [design, ...current.filter((item) => item.id !== design.id)];
  current = next;
  try {
    writeJson(key(), next);
  } catch {
    /* The in-memory list still updates the open designer. */
  }
  listeners.forEach((listener) => listener());
}

export function useReportDesigns(): ReportDesign[] {
  const [state, setState] = useState(current);
  useEffect(() => {
    const sync = () => setState(current);
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);
  return state;
}

export function designsByType(designs: ReportDesign[], query: string): { type: string; items: ReportDesign[] }[] {
  const cleaned = query.trim().toLowerCase();
  const visible = designs.filter((item) => {
    if (!cleaned) return true;
    return `${item.name} ${item.reportType} ${item.paths.join(" ")} ${item.fields.map((field) => field.label).join(" ")}`.toLowerCase().includes(cleaned);
  });
  const types: string[] = [];
  for (const item of visible) {
    if (!types.includes(item.reportType)) types.push(item.reportType);
  }
  return types.map((type) => ({ type, items: visible.filter((item) => item.reportType === type) }));
}

export function visualLabel(id: VisualTemplate): string {
  return VISUAL_TEMPLATES.find((item) => item.id === id)?.label ?? id;
}
