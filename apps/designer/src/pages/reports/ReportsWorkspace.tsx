import { useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { Filter01, type Filter01Option } from "../../components/Filter01";
import { filter01Match } from "../../filter01";
import { SectionTabStrip, useSectionTabs } from "../../sectionTabs";
import { deliveryMethodLabel, deliveryOutcome, type DeliveryJob, type GeneratedReport } from "../../reports/reportsEngine";
import { designsByType, useReportDesigns, visualLabel, type ReportDesign } from "../../reports/reportDesigns";
import { resendDelivery, useReports } from "../../reports/reportsStore";
import { ModuleHeader } from "../ModuleHeader";

function when(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function statusText(job: DeliveryJob): string {
  const outcome = deliveryOutcome(job.status);
  if (outcome === "success") return "Success";
  if (outcome === "failed") return "Failed";
  if (job.status === "retry_scheduled") return "Retrying";
  return "Pending";
}

export function ReportsWorkspace() {
  const { section } = useParams();
  if (section && section !== "designer") return <Navigate to="/app/reports" replace />;
  return (
    <div className="lims-page report-studio">
      {section === "designer" ? <DesignerCatalog /> : <ReportingLedger />}
    </div>
  );
}

function ReportingLedger() {
  const db = useReports();
  const [filters, setFilters] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"all" | "success" | "failed">("all");
  const [selected, setSelected] = useState("");
  const [note, setNote] = useState("");

  const rows = useMemo(() => db.jobs.map((job) => ({ job, report: db.reports.find((item) => item.id === job.reportId) })), [db.jobs, db.reports]);
  const options = useMemo<Filter01Option[]>(() => {
    const clients = [...new Set(rows.map((row) => row.report?.client).filter((item): item is string => Boolean(item)))];
    const methods = [...new Set(rows.map((row) => row.job.method))];
    const tests = [...new Set(rows.map((row) => row.report?.tests).filter((item): item is string => Boolean(item)))];
    return [
      ...clients.map((client) => ({ id: `client:${client}`, label: client, category: "Client" })),
      ...methods.map((method) => ({ id: `method:${method}`, label: deliveryMethodLabel(method), category: "Path" })),
      ...tests.map((test) => ({ id: `test:${test}`, label: test, category: "Report" })),
    ];
  }, [rows]);

  const visible = rows.filter(({ job, report }) => {
    const outcome = deliveryOutcome(job.status);
    if (tab === "success" && outcome !== "success") return false;
    if (tab === "failed" && outcome !== "failed") return false;
    const clients = filters.filter((id) => id.startsWith("client:")).map((id) => id.slice(7));
    const methods = filters.filter((id) => id.startsWith("method:")).map((id) => id.slice(7));
    const tests = filters.filter((id) => id.startsWith("test:")).map((id) => id.slice(5));
    if (clients.length && !clients.includes(report?.client ?? "")) return false;
    if (methods.length && !methods.includes(job.method)) return false;
    if (tests.length && !tests.includes(report?.tests ?? "")) return false;
    const searches = [query, ...filters.filter((id) => id.startsWith("search:")).map((id) => id.slice(7))].map((item) => item.trim()).filter(Boolean);
    const text = `${job.id} ${report?.id ?? ""} ${report?.accessionId ?? ""} ${report?.client ?? ""} ${report?.tests ?? ""} ${job.address} ${deliveryMethodLabel(job.method)} ${statusText(job)}`;
    return searches.every((search) => filter01Match(text, search));
  });
  const open = visible.find((row) => row.job.id === selected);

  function resend(job: DeliveryJob) {
    const result = resendDelivery(job.id);
    if (!result.ok) {
      setNote(result.error);
      return;
    }
    const outcome = deliveryOutcome(result.value.status);
    setTab(outcome === "pending" ? "all" : outcome);
    setSelected(result.value.id);
    setNote(result.value.status === "requires_manual_review"
      ? "A new copy was recorded. The provider is not configured, so it is waiting for review."
      : "Resend recorded.");
  }

  return (
    <>
      <ModuleHeader title="Report Studio" subtitle="Reports that were sent, and reports that failed." />
      <SectionTabStrip mainLabel="Report Studio" />
      <div className="report-ledger-tools">
        <Filter01
          label="Reports"
          placeholder="Search reports..."
          scope="report-studio"
          options={options}
          selected={filters}
          onChange={setFilters}
          query={query}
          onQuery={setQuery}
        />
        <nav className="subtab01" role="tablist" aria-label="Report status">
          {(["all", "success", "failed"] as const).map((key) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? "is-on" : undefined} onClick={() => setTab(key)}>
              {key === "all" ? "All" : key === "success" ? "Success" : "Failed"}
            </button>
          ))}
        </nav>
      </div>
      <div className={`report-ledger${open ? " is-open" : ""}`}>
        <section className="lims-panel" aria-label="Reporting">
          <table className="lims-table report-ledger-table">
            <thead>
              <tr>
                <th>Report</th>
                <th>Sample</th>
                <th>Client</th>
                <th>Path</th>
                <th>Status</th>
                <th>Attempts</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(({ job, report }) => {
                const count = db.attempts.filter((item) => item.jobId === job.id).length || job.attempts;
                const on = job.id === open?.job.id;
                return (
                  <tr key={job.id} className={on ? "is-current" : undefined} onClick={() => { setSelected(job.id); setNote(""); }}>
                    <td><button type="button" aria-pressed={on} onClick={() => { setSelected(job.id); setNote(""); }}>{report?.id ?? job.reportId}</button></td>
                    <td>{report?.accessionId}</td>
                    <td>{report?.client}</td>
                    <td>{deliveryMethodLabel(job.method)}<small>{job.address}</small></td>
                    <td><span className={`report-status is-${deliveryOutcome(job.status)}`}>{statusText(job)}</span></td>
                    <td>{count}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length === 0 ? <p>No reports match.</p> : null}
        </section>
        {open ? <Detail row={open} attempts={db.attempts.filter((item) => item.jobId === open.job.id)} note={note} onClose={() => setSelected("")} onResend={() => resend(open.job)} /> : null}
      </div>
    </>
  );
}

function Detail({
  row,
  attempts,
  note,
  onClose,
  onResend,
}: {
  row: { job: DeliveryJob; report?: GeneratedReport };
  attempts: { id: string; at: string; status: string; detail: string }[];
  note: string;
  onClose: () => void;
  onResend: () => void;
}) {
  const { job, report } = row;
  const lines = report?.snapshot.lines ?? ["The issued PDF is not on this delivery."];
  return (
    <aside className="lims-panel report-detail" aria-label={`${report?.id ?? job.reportId} detail`}>
      <button type="button" className="report-detail-close" aria-label="Close report" onClick={onClose}>×</button>
      <p className={`report-status is-${deliveryOutcome(job.status)}`}>{statusText(job)}</p>
      <h2>{report?.id ?? job.reportId}</h2>
      <dl className="report-mild">
        <div><dt>Sample</dt><dd>{report?.accessionId || "—"}</dd></div>
        <div><dt>Client</dt><dd>{report?.client || "—"}</dd></div>
        <div><dt>Test</dt><dd>{report?.tests || "—"}</dd></div>
        <div><dt>Path</dt><dd>{deliveryMethodLabel(job.method)} · {job.address}</dd></div>
        <div><dt>Attempts</dt><dd>{attempts.length || job.attempts}</dd></div>
      </dl>
      <button type="button" className="btn btn-primary" onClick={onResend}>Resend</button>
      {note ? <p className="report-note">{note}</p> : null}
      {job.error ? <p className="report-note">{job.error}</p> : null}
      <h3>Attempts</h3>
      <ol className="report-attempts">
        {attempts.map((item) => (
          <li key={item.id}>
            <strong>{when(item.at)}</strong>
            <span>{item.detail}</span>
          </li>
        ))}
      </ol>
      <PdfPreview title={report?.id ?? job.reportId} lines={lines} />
    </aside>
  );
}

function PdfPreview({ title, lines }: { title: string; lines: string[] }) {
  const [zoom, setZoom] = useState(1);
  return (
    <div className="report-pdf">
      <div className="report-pdf-tools">
        <span>PDF</span>
        <button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.6, Math.round((value - 0.2) * 10) / 10))}>−</button>
        <span>{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(2, Math.round((value + 0.2) * 10) / 10))}>+</button>
      </div>
      <div className="report-pdf-stage">
        <article className="report-pdf-page" style={{ zoom }}>
          <header>{title}</header>
          {lines.map((line, index) => <p key={`${index}-${line}`}>{line || " "}</p>)}
        </article>
      </div>
    </div>
  );
}

function DesignerCatalog() {
  const designs = useReportDesigns();
  const tabs = useSectionTabs();
  const [query, setQuery] = useState("");
  const groups = designsByType(designs, query);

  function openDesign(design: ReportDesign) {
    tabs.pin({ kind: "report-design", recordId: design.id, title: design.name });
    tabs.setPresentation("tab");
  }

  function openNew() {
    const id = `new-${Date.now()}`;
    tabs.pin({ kind: "report-design", recordId: id, title: "New report" });
    tabs.setPresentation("tab");
  }

  return (
    <>
      <ModuleHeader title="Report Designer" subtitle="Designs grouped by report type." />
      <SectionTabStrip mainLabel="Report Designer" />
      <div className="report-design-bar">
        <label>
          Search designs
          <input value={query} placeholder="Name, type, or path" onChange={(event) => setQuery(event.target.value)} />
        </label>
        <button type="button" className="btn btn-primary" onClick={openNew}>New Report Design</button>
      </div>
      {groups.length === 0 ? <p>No designs match.</p> : null}
      {groups.map((group) => (
        <section key={group.type} className="report-type-group" aria-label={group.type}>
          <h2>{group.type}</h2>
          <ul>
            {group.items.map((design) => (
              <li key={design.id}>
                <button type="button" onClick={() => openDesign(design)}>
                  <strong>{design.name}</strong>
                  <span>{visualLabel(design.visual)} · {design.paths.join(", ") || "No path"}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
