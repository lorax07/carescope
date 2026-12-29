import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useSectionTabs } from "../sectionTabs";
import { logSample, nextAccessionId, SAMPLE_ACCOUNT, useSamples, type SampleRecord } from "../samples";

const SITES = ["North Lab", "East Lab"] as const;

export const LOG_SAMPLE_TAB = { kind: "sample-log", recordId: "new", title: "Log sample" } as const;

type LogDraft = {
  orderId: string;
  client: string;
  matrix: string;
  tests: string;
  priority: SampleRecord["priority"];
  site: (typeof SITES)[number];
};

const EMPTY_DRAFT: LogDraft = { orderId: "", client: "", matrix: "", tests: "", priority: "Routine", site: "North Lab" };
const logDrafts = new Map<string, LogDraft>();

function draftStarted(draft: LogDraft): boolean {
  return Boolean(draft.orderId.trim() || draft.client.trim() || draft.matrix.trim() || draft.tests.trim() || draft.priority !== "Routine" || draft.site !== "North Lab");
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
  const [draft, setDraft] = useState<LogDraft>(() => (tabId && logDrafts.get(tabId)) || EMPTY_DRAFT);
  const [dialog, setDialog] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const ready = Boolean(draft.orderId.trim() && draft.client.trim() && draft.tests.trim());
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

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!ready) return;
    const sample = logSample({
      accountId: SAMPLE_ACCOUNT.id,
      accountName: SAMPLE_ACCOUNT.name,
      orderId: draft.orderId.trim(),
      client: draft.client.trim(),
      matrix: draft.matrix.trim() || "—",
      tests: draft.tests.trim(),
      priority: draft.priority,
      site: draft.site,
    });
    if (tabId) logDrafts.delete(tabId);
    onLogged(sample);
  }

  function keepEditing() {
    setPendingHref(null);
    setDialog(false);
    if (tabId) tabs.cancelLeave();
  }

  function saveAndLeave() {
    if (!ready) return;
    const href = pendingHref;
    setPendingHref(null);
    setDialog(false);
    submit();
    if (tabId) tabs.acceptLeave();
    if (href) navigate(href);
  }

  return (
    <section className="lims-panel log-sample-form" aria-labelledby="log-sample-title">
      <form onSubmit={submit}>
        <div className="receipt-form">
          <p className="lims-eyebrow">Manual intake</p>
          <h2 id="log-sample-title">Log sample</h2>
          <p className="receipt-form-lede">
            Manually create a sample when no electronic order exists. Accession {nextId} is next for {SAMPLE_ACCOUNT.name}.
          </p>
          <div className="receive-fields">
            <label>
              Order ID
              <input aria-label="Order ID" value={draft.orderId} onChange={(event) => update({ orderId: event.target.value })} />
            </label>
            <label>
              Client
              <input aria-label="Client" value={draft.client} onChange={(event) => update({ client: event.target.value })} />
            </label>
            <label>
              Matrix
              <input aria-label="Matrix" value={draft.matrix} onChange={(event) => update({ matrix: event.target.value })} />
            </label>
            <label>
              Tests
              <input aria-label="Tests" value={draft.tests} onChange={(event) => update({ tests: event.target.value })} />
            </label>
            <label>
              Priority
              <select aria-label="Priority" value={draft.priority} onChange={(event) => update({ priority: event.target.value as SampleRecord["priority"] })}>
                <option>Routine</option>
                <option>Rush</option>
                <option>STAT</option>
              </select>
            </label>
            <label>
              Site
              <select aria-label="Site" value={draft.site} onChange={(event) => update({ site: event.target.value as (typeof SITES)[number] })}>
                {SITES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div className="lims-modal-actions log-sample-actions">
          <button type="submit" className="btn btn-primary" disabled={!ready}>
            Log sample
          </button>
        </div>
      </form>
      {dialog ? (
        <div className="lims-modal-backdrop log-sample-leave-dialog instrument-leave-dialog" role="presentation">
          <div className="lims-modal instrument-leave-modal" role="dialog" aria-modal="true" aria-labelledby="log-sample-save-title">
            <h2 id="log-sample-save-title">Save this sample</h2>
            <p>{ready ? "This tab stays open until the sample is logged." : "Enter the Order ID, Client, and Tests before this sample can be logged."}</p>
            <div className="connect-connector-actions">
              <button type="button" className="btn" onClick={keepEditing}>Keep editing</button>
              <button type="button" className="btn btn-primary" disabled={!ready} onClick={saveAndLeave}>Log sample</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
