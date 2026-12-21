import { useEffect, useState } from "react";
import { currentInstanceId, currentLabId, moduleStorageKey, readJson, writeJson } from "./storageScope";

export type LabMenuView = "overview" | "home" | "testing" | "review" | "release" | "instruments" | "storage";

export type LabMenuItem = {
  id: string;
  label: string;
  view: LabMenuView;
  enabled: boolean;
};

export type SampleColumnId =
  | "accessionId"
  | "orderId"
  | "received"
  | "client"
  | "matrix"
  | "tests"
  | "priority"
  | "status"
  | "tat"
  | "custody"
  | "site";

export type SampleColumn = {
  id: SampleColumnId;
  label: string;
  enabled: boolean;
};

export type LabButtonId = "receive" | "logSample" | "createBatch" | "completeReview" | "viewResults";

export type LabButton = {
  id: LabButtonId;
  label: string;
  enabled: boolean;
  color: string;
  views: LabMenuView[];
};

export type LabOperationsConfig = {
  priorities: string[];
  menu: LabMenuItem[];
  columns: SampleColumn[];
  buttons: LabButton[];
};

const KEY = "carescope.labOperations";
const EVENT = "carescope-lab-ops";

type OperationsByLab = Record<string, LabOperationsConfig>;

function operationsKey(instanceId = currentInstanceId()): string {
  return moduleStorageKey("lab_operations", "config", instanceId);
}

export const DEFAULT_LAB_OPERATIONS: LabOperationsConfig = {
  priorities: ["STAT", "Rush", "Routine"],
  menu: [
    { id: "overview", label: "Lab Operations", view: "overview", enabled: true },
    { id: "home", label: "Home", view: "home", enabled: true },
    { id: "testing", label: "Testing", view: "testing", enabled: true },
    { id: "review", label: "Review", view: "review", enabled: true },
    { id: "release", label: "Release", view: "release", enabled: true },
    { id: "instruments", label: "Instruments", view: "instruments", enabled: true },
    { id: "storage", label: "Storage Manager", view: "storage", enabled: true },
  ],
  columns: [
    { id: "accessionId", label: "Accession ID", enabled: true },
    { id: "orderId", label: "Order ID", enabled: true },
    { id: "received", label: "Received", enabled: true },
    { id: "client", label: "Client", enabled: true },
    { id: "tests", label: "Tests", enabled: true },
    { id: "priority", label: "Priority", enabled: true },
    { id: "status", label: "Workflow Stage and Condition", enabled: true },
    { id: "tat", label: "TAT", enabled: true },
    { id: "custody", label: "Location", enabled: true },
    { id: "site", label: "Site", enabled: true },
    { id: "matrix", label: "Matrix", enabled: false },
  ],
  buttons: [
    { id: "receive", label: "Receive sample", enabled: true, color: "#1b6ef3", views: ["home", "testing", "review", "release"] },
    { id: "logSample", label: "Log sample", enabled: true, color: "#ffffff", views: ["home", "testing", "review", "release"] },
    { id: "createBatch", label: "Create a batch", enabled: true, color: "#0b1f44", views: ["testing"] },
    { id: "completeReview", label: "Complete Review", enabled: true, color: "#1b6ef3", views: ["review"] },
    { id: "viewResults", label: "View Results", enabled: true, color: "#ffffff", views: ["home", "testing", "review", "release"] },
  ],
};

const BUTTON_IDS = new Set(DEFAULT_LAB_OPERATIONS.buttons.map((button) => button.id));

function mergeButtons(saved: LabButton[] | undefined): LabButton[] {
  const known = (saved ?? []).filter((button) => BUTTON_IDS.has(button.id));
  const seen = new Set(known.map((button) => button.id));
  const missing = DEFAULT_LAB_OPERATIONS.buttons.filter((button) => !seen.has(button.id));
  const merged = [...known, ...missing].map((button) => {
    const fallback = DEFAULT_LAB_OPERATIONS.buttons.find((item) => item.id === button.id)!;
    const color = /^#[0-9a-fA-F]{6}$/.test(button.color) ? button.color : fallback.color;
    return {
      id: button.id,
      label: button.id === "receive" || button.id === "logSample" ? fallback.label : button.label?.trim() ? button.label : fallback.label,
      enabled: Boolean(button.enabled),
      color,
      views: fallback.views,
    };
  });
  const intake = (["receive", "logSample"] as const).map((id) => merged.find((button) => button.id === id)!);
  return [...intake, ...merged.filter((button) => button.id !== "receive" && button.id !== "logSample")];
}

const MENU_VIEWS = new Set(DEFAULT_LAB_OPERATIONS.menu.map((item) => item.view));

function mergeMenu(saved: LabMenuItem[] | undefined): LabMenuItem[] {
  const known = (saved ?? []).filter((item) => MENU_VIEWS.has(item.view));
  const seen = new Set(known.map((item) => item.view));
  const missing = DEFAULT_LAB_OPERATIONS.menu.filter((item) => !seen.has(item.view));
  const overview = missing.filter((item) => item.view === "overview");
  const rest = missing.filter((item) => item.view !== "overview");
  return [...overview, ...known, ...rest].map((item) =>
    item.view === "overview" && (!item.label.trim() || item.label.trim() === "Overview" || item.label.trim() === "Operations Overview" || item.label.trim() === "Home")
      ? { ...item, label: "Lab Operations" }
      : item,
  );
}

const COLUMN_IDS = new Set(DEFAULT_LAB_OPERATIONS.columns.map((column) => column.id));

function mergeColumns(saved: SampleColumn[] | undefined): SampleColumn[] {
  const known = (saved ?? []).filter((column) => COLUMN_IDS.has(column.id));
  const seen = new Set(known.map((column) => column.id));
  const missing = DEFAULT_LAB_OPERATIONS.columns.filter((column) => !seen.has(column.id));
  const merged = [...known, ...missing].map((column) => ({
    id: column.id,
    label:
      column.id === "custody"
        ? "Location"
        : column.id === "status"
          ? "Workflow Stage and Condition"
          : column.id === "tat"
            ? "TAT"
            : column.label?.trim()
              ? column.label
              : DEFAULT_LAB_OPERATIONS.columns.find((item) => item.id === column.id)!.label,
    enabled: column.id === "tat" && !seen.has("tat") ? true : Boolean(column.enabled),
  }));
  if (seen.has("tat")) return merged;
  const tat = merged.find((column) => column.id === "tat");
  if (!tat) return merged;
  const rest = merged.filter((column) => column.id !== "tat");
  const after = rest.findIndex((column) => column.id === "status");
  rest.splice(after >= 0 ? after + 1 : rest.length, 0, tat);
  return rest;
}

export function labMenuPath(view: LabMenuView): string {
  if (view === "overview") return "/app";
  if (view === "home") return "/app/ops/home";
  return `/app/ops/${view}`;
}

function normalizeConfig(parsed: LabOperationsConfig | undefined): LabOperationsConfig | null {
  if (!parsed || !Array.isArray(parsed.priorities) || !Array.isArray(parsed.menu)) return null;
  return {
    priorities: parsed.priorities,
    menu: mergeMenu(parsed.menu),
    columns: mergeColumns(parsed.columns),
    buttons: mergeButtons(parsed.buttons),
  };
}

function readOperationsMap(instanceId = currentInstanceId()): OperationsByLab {
  const scoped = readJson<OperationsByLab | LabOperationsConfig>(operationsKey(instanceId), [KEY]);
  if (!scoped) return {};
  if ("priorities" in scoped && Array.isArray((scoped as LabOperationsConfig).priorities)) {
    const config = normalizeConfig(scoped as LabOperationsConfig);
    return config ? { "": config } : {};
  }
  const map: OperationsByLab = {};
  for (const [labId, config] of Object.entries(scoped)) {
    const normalized = normalizeConfig(config);
    if (normalized) map[labId] = normalized;
  }
  return map;
}

export function readLabOperations(labId = currentLabId()): LabOperationsConfig {
  const map = readOperationsMap();
  return map[labId] ?? map[""] ?? DEFAULT_LAB_OPERATIONS;
}

export function saveLabOperations(config: LabOperationsConfig, labId = currentLabId()): void {
  const map = readOperationsMap();
  map[labId || ""] = config;
  writeJson(operationsKey(), map);
  window.dispatchEvent(new Event(EVENT));
}

export function useLabOperations(): LabOperationsConfig {
  const [config, setConfig] = useState(readLabOperations);
  useEffect(() => {
    const sync = () => setConfig(readLabOperations());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return config;
}

export function priorityRank(priority: string, order: string[]): number {
  const index = order.indexOf(priority);
  return index === -1 ? order.length : index;
}
