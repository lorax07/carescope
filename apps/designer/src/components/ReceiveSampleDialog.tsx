import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useSectionTabs } from "../sectionTabs";
import { logSample, nextAccessionId, SAMPLE_ACCOUNT, useSamples, type SampleRecord } from "../samples";
import {
  LOG_SAMPLE_FIELD_LABELS,
  missingRequiredFields,
  readLogSampleRequiredFields,
  WORKFLOW_SCREENS_EVENT,
  type LogSampleFieldLabel,
} from "../logSampleFields";

const SITES = ["North Lab", "East Lab"] as const;

export const LOG_SAMPLE_TAB = { kind: "sample-log", recordId: "new", title: "Log sample" } as const;

type LogDraft = {
  orderId: string;
  client: string;
  clientId: string;
  matrix: string;
  tests: string;
  priority: SampleRecord["priority"];
  site: (typeof SITES)[number];
  collected: string;
  collector: string;
  container: string;
  volume: string;
  location: string;
  notes: string;
};

const EMPTY_DRAFT: LogDraft = {
  orderId: "",
  client: "",
  clientId: "",
  matrix: "",
  tests: "",
  priority: "Routine",
  site: "North Lab",
  collected: "",
  collector: "",
  container: "",
  volume: "",
  location: "",
  notes: "",
};
const logDrafts = new Map<string, LogDraft>();

const FIELD_KEYS: Record<LogSampleFieldLabel, keyof LogDraft> = {
  "Order ID": "orderId",
  Client: "client",
  "Client ID": "clientId",
  Matrix: "matrix",
  Tests: "tests",
  Priority: "priority",
  Site: "site",
  Collected: "collected",
  Collector: "collector",
  Container: "container",
  Volume: "volume",
  Location: "location",
  Notes: "notes",
};

function draftValues(draft: LogDraft): Record<string, string> {
  return Object.fromEntries(LOG_SAMPLE_FIELD_LABELS.map((label) => [label, String(draft[FIELD_KEYS[label]] ?? "")]));
}

function draftStarted(draft: LogDraft): boolean {
  return Boolean(
    draft.orderId.trim() ||
      draft.client.trim() ||
      draft.clientId.trim() ||
      draft.matrix.trim() ||
      draft.tests.trim() ||
      draft.priority !== "Routine" ||
      draft.site !== "North Lab" ||
      draft.collected.trim() ||
      draft.collector.trim() ||
      draft.container.trim() ||
      draft.volume.trim() ||
      draft.location.trim() ||
      draft.notes.trim(),
  );
}

function useLogSampleRequiredFields(): string[] {
  const [required, setRequired] = useState(readLogSampleRequiredFields);
  useEffect(() => {
    const sync = () => setRequired(readLogSampleRequiredFields());
    window.addEventListener(WORKFLOW_SCREENS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WORKFLOW_SCREENS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return required;
}

export function LogSampleForm({
  tabId,
  onLogged,
}: {
  tabId?: string;
  onLogged: (sample: SampleRecord) => void;
}) {
  useSamples();
  const navigate = useNavigate();
  const tabs = useSectionTabs();
  const nextId = nextAccessionId();
  const required = useLogSampleRequiredFields();
  const [draft, setDraft] = useState<LogDraft>(() => ({ ...EMPTY_DRAFT, ...(tabId ? logDrafts.get(tabId) : undefined) }));
  const [dialog, setDialog] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [attempted, setAttempted] = useState(false);
  const missing = missingRequiredFields(draftValues(draft), required);
  const ready = missing.length === 0;
  const started = draftStarted(draft);

  function update(patch: Partial<LogDraft>) {
    setDraft((current) => {
      const next = { ...current, ...patch };
      if (tabId) logDrafts.set(tabId, next);
      return next;
    });
  }

  const setDirtyRef = useRef(tabs.setDirty);
  setDirtyRef.current = tabs.setDirty;
  useEffect(() => {
    if (!tabId) return;
    setDirtyRef.current(tabId, started);
    return () => setDirtyRef.current(tabId, false);
  }, [started, tabId]);

  useEffect(() => {
    if (tabId && tabs.leaveRequest?.tabId === tabId) setDialog(true);
  }, [tabs.leaveRequest, tabId]);

  useEffect(() => {
    if (!tabId || !started) return;
    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest("a[href]");
      if (!link || link.closest(".log-sample-form") || link.closest(".log-sample-leave-dialog")) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingHref(link.getAttribute("href"));
      setDialog(true);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [started, tabId]);

  function fieldError(label: LogSampleFieldLabel): string | undefined {
    if (!attempted || !missing.includes(label)) return undefined;
    return `${label} is required.`;
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    setAttempted(true);
    if (!ready) return false;
    const sample = logSample({
      accountId: SAMPLE_ACCOUNT.id,
      accountName: SAMPLE_ACCOUNT.name,
      orderId: draft.orderId.trim(),
      client: draft.client.trim(),
      clientId: draft.clientId.trim(),
      matrix: draft.matrix.trim() || "—",
      tests: draft.tests.trim(),
      priority: draft.priority,
      site: draft.site,
      collected: draft.collected.trim(),
      collector: draft.collector.trim(),
      container: draft.container.trim(),
      volume: draft.volume.trim(),
      location: draft.location.trim(),
      notes: draft.notes.trim(),
    });
    if (tabId) logDrafts.delete(tabId);
    onLogged(sample);
    return true;
  }

  function keepEditing() {
    setPendingHref(null);
    setDialog(false);
    if (tabId) tabs.cancelLeave();
  }

  function saveAndLeave() {
    const href = pendingHref;
    if (!submit()) return;
    setPendingHref(null);
    setDialog(false);
    if (tabId) tabs.acceptLeave();
    if (href) navigate(href);
  }

  const requiredSet = new Set(required);

  function labelText(label: LogSampleFieldLabel) {
    return (
      <>
        {label}
        {requiredSet.has(label) ? <span className="log-sample-required" aria-hidden="true"> *</span> : null}
      </>
    );
  }

  return (
    <section className="lims-panel log-sample-form" aria-labelledby="log-sample-title">
      <form onSubmit={submit} noValidate>
        <div className="receipt-form">
          <p className="lims-eyebrow">Manual intake</p>
          <h2 id="log-sample-title">Log sample</h2>
          <p className="receipt-form-lede">
            Manually create a sample when no electronic order exists. Accession {nextId} is next for {SAMPLE_ACCOUNT.name}.
          </p>
          {attempted && missing.length ? (
            <p className="log-sample-form-error" role="alert">
              Complete the required fields before logging this sample: {missing.join(", ")}.
            </p>
          ) : null}
          <div className="receive-fields">
            <label className={fieldError("Order ID") ? "is-invalid" : undefined}>
              {labelText("Order ID")}
              <input aria-label="Order ID" aria-required={requiredSet.has("Order ID")} aria-invalid={Boolean(fieldError("Order ID"))} value={draft.orderId} onChange={(event) => update({ orderId: event.target.value })} />
              {fieldError("Order ID") ? <small className="log-sample-field-error">{fieldError("Order ID")}</small> : null}
            </label>
            <label className={fieldError("Client") ? "is-invalid" : undefined}>
              {labelText("Client")}
              <input aria-label="Client" aria-required={requiredSet.has("Client")} aria-invalid={Boolean(fieldError("Client"))} value={draft.client} onChange={(event) => update({ client: event.target.value })} />
              {fieldError("Client") ? <small className="log-sample-field-error">{fieldError("Client")}</small> : null}
            </label>
            <label className={fieldError("Client ID") ? "is-invalid" : undefined}>
              {labelText("Client ID")}
              <input aria-label="Client ID" aria-required={requiredSet.has("Client ID")} aria-invalid={Boolean(fieldError("Client ID"))} value={draft.clientId} onChange={(event) => update({ clientId: event.target.value })} />
              {fieldError("Client ID") ? <small className="log-sample-field-error">{fieldError("Client ID")}</small> : null}
            </label>
            <label className={fieldError("Matrix") ? "is-invalid" : undefined}>
              {labelText("Matrix")}
              <input aria-label="Matrix" aria-required={requiredSet.has("Matrix")} aria-invalid={Boolean(fieldError("Matrix"))} value={draft.matrix} onChange={(event) => update({ matrix: event.target.value })} />
              {fieldError("Matrix") ? <small className="log-sample-field-error">{fieldError("Matrix")}</small> : null}
            </label>
            <label className={fieldError("Tests") ? "is-invalid" : undefined}>
              {labelText("Tests")}
              <input aria-label="Tests" aria-required={requiredSet.has("Tests")} aria-invalid={Boolean(fieldError("Tests"))} value={draft.tests} onChange={(event) => update({ tests: event.target.value })} />
              {fieldError("Tests") ? <small className="log-sample-field-error">{fieldError("Tests")}</small> : null}
            </label>
            <label className={fieldError("Priority") ? "is-invalid" : undefined}>
              {labelText("Priority")}
              <select aria-label="Priority" aria-required={requiredSet.has("Priority")} value={draft.priority} onChange={(event) => update({ priority: event.target.value as SampleRecord["priority"] })}>
                <option>Routine</option>
                <option>Rush</option>
                <option>STAT</option>
              </select>
            </label>
            <label className={fieldError("Site") ? "is-invalid" : undefined}>
              {labelText("Site")}
              <select aria-label="Site" aria-required={requiredSet.has("Site")} value={draft.site} onChange={(event) => update({ site: event.target.value as (typeof SITES)[number] })}>
                {SITES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className={fieldError("Collected") ? "is-invalid" : undefined}>
              {labelText("Collected")}
              <input aria-label="Collected" type="datetime-local" aria-required={requiredSet.has("Collected")} aria-invalid={Boolean(fieldError("Collected"))} value={draft.collected} onChange={(event) => update({ collected: event.target.value })} />
              {fieldError("Collected") ? <small className="log-sample-field-error">{fieldError("Collected")}</small> : null}
            </label>
            <label className={fieldError("Collector") ? "is-invalid" : undefined}>
              {labelText("Collector")}
              <input aria-label="Collector" aria-required={requiredSet.has("Collector")} aria-invalid={Boolean(fieldError("Collector"))} value={draft.collector} onChange={(event) => update({ collector: event.target.value })} />
              {fieldError("Collector") ? <small className="log-sample-field-error">{fieldError("Collector")}</small> : null}
            </label>
            <label className={fieldError("Container") ? "is-invalid" : undefined}>
              {labelText("Container")}
              <input aria-label="Container" aria-required={requiredSet.has("Container")} aria-invalid={Boolean(fieldError("Container"))} value={draft.container} onChange={(event) => update({ container: event.target.value })} />
              {fieldError("Container") ? <small className="log-sample-field-error">{fieldError("Container")}</small> : null}
            </label>
            <label className={fieldError("Volume") ? "is-invalid" : undefined}>
              {labelText("Volume")}
              <input aria-label="Volume" aria-required={requiredSet.has("Volume")} aria-invalid={Boolean(fieldError("Volume"))} value={draft.volume} onChange={(event) => update({ volume: event.target.value })} />
              {fieldError("Volume") ? <small className="log-sample-field-error">{fieldError("Volume")}</small> : null}
            </label>
            <label className={fieldError("Location") ? "is-invalid" : undefined}>
              {labelText("Location")}
              <input aria-label="Location" aria-required={requiredSet.has("Location")} aria-invalid={Boolean(fieldError("Location"))} value={draft.location} onChange={(event) => update({ location: event.target.value })} />
              {fieldError("Location") ? <small className="log-sample-field-error">{fieldError("Location")}</small> : null}
            </label>
            <label className={`is-wide${fieldError("Notes") ? " is-invalid" : ""}`}>
              {labelText("Notes")}
              <textarea aria-label="Notes" aria-required={requiredSet.has("Notes")} aria-invalid={Boolean(fieldError("Notes"))} rows={3} value={draft.notes} onChange={(event) => update({ notes: event.target.value })} />
              {fieldError("Notes") ? <small className="log-sample-field-error">{fieldError("Notes")}</small> : null}
            </label>
          </div>
        </div>
        <div className="lims-modal-actions log-sample-actions">
          <button type="submit" className="btn btn-primary">
            Log sample
          </button>
        </div>
      </form>
      {dialog ? (
        <div className="lims-modal-backdrop log-sample-leave-dialog instrument-leave-dialog" role="presentation">
          <div className="lims-modal instrument-leave-modal" role="dialog" aria-modal="true" aria-labelledby="log-sample-save-title">
            <h2 id="log-sample-save-title">Save this sample</h2>
            <p>{ready ? "This tab stays open until the sample is logged." : `Complete the required fields before this sample can be logged: ${missing.join(", ") || "required fields"}.`}</p>
            <div className="connect-connector-actions">
              <button type="button" className="btn" onClick={keepEditing}>Keep editing</button>
              <button type="button" className="btn btn-primary" onClick={saveAndLeave}>Log sample</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
