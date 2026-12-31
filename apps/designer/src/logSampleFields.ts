import { workflowService } from "./platform";

export const LOG_SAMPLE_FIELD_LABELS = [
  "Order ID",
  "Client",
  "Client ID",
  "Matrix",
  "Tests",
  "Priority",
  "Site",
  "Collected",
  "Collector",
  "Container",
  "Volume",
  "Location",
  "Notes",
] as const;

export type LogSampleFieldLabel = (typeof LOG_SAMPLE_FIELD_LABELS)[number];

export const DEFAULT_LOG_SAMPLE_REQUIRED: LogSampleFieldLabel[] = ["Order ID", "Client", "Tests"];

export const LOG_SAMPLE_FIELDS_TEXT = LOG_SAMPLE_FIELD_LABELS.join("\n");

export const WORKFLOW_SCREENS_EVENT = "carescope-workflow-screens";

const HOME_WORKFLOW_TAG = "operations-home";
const HOME_WORKFLOW_NAME = "Home — Sample Intake & Work Queues";

export type WorkflowScreenConfig = {
  id: string;
  name: string;
  title: string;
  description: string;
  fields: string;
  primaryAction: string;
  elementText?: Record<string, string>;
  requiredFields?: string[];
};

export function workflowScreensKey(workflowId: string): string {
  return `carescope.workflowScreens.${workflowId}`;
}

export function notifyWorkflowScreens(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(WORKFLOW_SCREENS_EVENT));
}

export function screenFieldLabels(fields: string): string[] {
  return fields.split("\n").map((field) => field.trim()).filter(Boolean);
}

export function defaultRequiredFieldsForScreen(screen: { id?: string; name?: string; title?: string }): string[] | undefined {
  if (isLogSampleScreen(screen)) return [...DEFAULT_LOG_SAMPLE_REQUIRED];
  return undefined;
}

export function isLogSampleScreen(screen: { id?: string; name?: string; title?: string }): boolean {
  return screen.name === "Log sample" || screen.title === "Manually log sample" || Boolean(screen.id?.endsWith("-log"));
}

export function upgradeLogSampleScreen<T extends WorkflowScreenConfig>(screen: T): T {
  if (!isLogSampleScreen(screen)) return screen;
  const labels = screenFieldLabels(screen.fields);
  const missing = LOG_SAMPLE_FIELD_LABELS.filter((label) => !labels.includes(label));
  return {
    ...screen,
    fields: missing.length ? LOG_SAMPLE_FIELDS_TEXT : screen.fields,
    requiredFields: Array.isArray(screen.requiredFields) ? screen.requiredFields : [...DEFAULT_LOG_SAMPLE_REQUIRED],
  };
}

function readScreens(workflowId: string): WorkflowScreenConfig[] {
  try {
    const raw = localStorage.getItem(workflowScreensKey(workflowId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WorkflowScreenConfig[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function requiredFromScreens(screens: WorkflowScreenConfig[]): string[] | null {
  const logScreen = screens.find((screen) => isLogSampleScreen(screen));
  if (!logScreen) return null;
  if (Array.isArray(logScreen.requiredFields)) {
    return logScreen.requiredFields.map((field) => field.trim()).filter(Boolean);
  }
  return null;
}

/** Required Log sample labels from the Home workflow screen, or the built-in defaults. */
export function readLogSampleRequiredFields(): string[] {
  if (typeof localStorage === "undefined") return [...DEFAULT_LOG_SAMPLE_REQUIRED];
  try {
    const workflows = workflowService.list();
    const home = workflows.find((workflow) => workflow.tags.includes(HOME_WORKFLOW_TAG) || workflow.name === HOME_WORKFLOW_NAME);
    const ordered = home ? [home, ...workflows.filter((workflow) => workflow.id !== home.id)] : workflows;
    for (const workflow of ordered) {
      const required = requiredFromScreens(readScreens(workflow.id));
      if (required) return required;
    }
  } catch {
    // Fall back to the default intake requirements.
  }
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key?.startsWith("carescope.workflowScreens.")) continue;
    const required = requiredFromScreens(readScreens(key.slice("carescope.workflowScreens.".length)));
    if (required) return required;
  }
  return [...DEFAULT_LOG_SAMPLE_REQUIRED];
}

export function missingRequiredFields(
  values: Record<string, string>,
  required: string[],
): string[] {
  return required.filter((label) => !(values[label] ?? "").trim());
}
