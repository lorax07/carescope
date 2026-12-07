import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PROVIDER_REQUIREMENTS, dashboard, previewLines, DELIVERY_METHODS, type DashboardFilter, type DeliveryMethod, type GeneratedReport, type ReportTemplate, type TemplateSection } from "../../reports/reportsEngine";
import {
  acceptAcknowledgment,
  activateDistributionRule,
  activateTemplateDraft,
  actorCan,
  actorRole,
  approveTemplateDraft,
  cancelDelivery,
  copyTemplate,
  retryDelivery,
  deactivateTemplateDraft,
  distributeReport,
  downloadReport,
  draftTemplate,
  eligibleAccessions,
  issueCorrection,
  issueReport,
  previewRule,
  releaseIssuedReport,
  reportActor,
  resolveDelivery,
  retireTemplateDraft,
  runDeliveryQueue,
  saveDeliveryConfiguration,
  saveDistributionRule,
  saveTemplateDraft,
  setRetentionDays,
  startTemplateVersion,
  submitTemplateDraft,
  useReports,
} from "../../reports/reportsStore";

function Notice({ text }: { text: string }) {
  if (!text) return null;
  return <p className="settings-error">{text}</p>;
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="lims-page rcm-page client-studio">
      <div className="client-home report-home">
        <h1 className="client-overview-title">Report & Delivery Manager</h1>
        <p className="report-role">Signed in as {reportActor()} · {actorRole()}</p>
        {children}
      </div>
    </div>
  );
}

function downloadPdf(report: GeneratedReport) {
  const saved = downloadReport(report.id);
  if (!saved.ok) return saved.error;
  const binary = atob(report.pdfBase64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${report.id}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
  return "";
}

function Dashboard() {
  const db = useReports();
  const [filter, setFilter] = useState<DashboardFilter>({});
  const [templateId, setTemplateId] = useState("");
  const [accessionId, setAccessionId] = useState("");
  const [message, setMessage] = useState("");
  const metrics = dashboard(db, filter);
  const eligible = eligibleAccessions();
  const activeTemplates = db.templates.filter((item) => item.status === "active");
  const clients = [...new Set(db.reports.map((item) => item.client))];
  const tests = [...new Set(db.reports.map((item) => item.tests))];
  const sites = [...new Set(db.reports.map((item) => item.snapshot.source.site))];

  return (
    <Shell>
      <div className="client-kpis report-metrics">
        <article><span>Generated</span><strong>{metrics.generated}</strong></article>
        <article><span>Delivered</span><strong>{metrics.delivered}</strong></article>
        <article><span>Pending</span><strong>{metrics.pending}</strong></article>
        <article><span>Failed</span><strong>{metrics.failed}</strong></article>
        <article><span>Needs attention</span><strong>{metrics.attention}</strong></article>
        <article><span>Amended or corrected</span><strong>{metrics.amended}</strong></article>
      </div>
      <section className="client-card report-card">
        <h2>Generate from a released result</h2>
        <p>Only a released order that already has analyte results can be issued. The PDF is stored with the report and is not rebuilt from later edits.</p>
        <div className="report-form">
          <label>Order<select value={accessionId} onChange={(event) => setAccessionId(event.target.value)}><option value="">Choose</option>{eligible.map((item) => <option key={item.accessionId} value={item.accessionId}>{item.accessionId} · {item.client} · {item.tests}</option>)}</select></label>
          <label>Active template<select value={templateId} onChange={(event) => setTemplateId(event.target.value)}><option value="">Choose</option>{activeTemplates.map((item) => <option key={item.id} value={item.id}>{item.name} v{item.version}</option>)}</select></label>
          <button type="button" className="btn btn-primary" disabled={!actorCan("generate") || !accessionId || !templateId} onClick={() => { const result = issueReport(accessionId, templateId); setMessage(result.ok ? `${result.value.id} is waiting for release.` : result.error); }}>{actorCan("generate") ? "Generate report" : "Generate is not allowed for this role"}</button>
        </div>
        <Notice text={message} />
      </section>
      <section className="client-card report-card">
        <h2>Filters</h2>
        <div className="report-form">
          <label>From<input type="date" value={filter.from ?? ""} onChange={(event) => setFilter({ ...filter, from: event.target.value })} /></label>
          <label>To<input type="date" value={filter.to ?? ""} onChange={(event) => setFilter({ ...filter, to: event.target.value })} /></label>
          <label>Client<select value={filter.client ?? ""} onChange={(event) => setFilter({ ...filter, client: event.target.value })}><option value="">All</option>{clients.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Test<select value={filter.test ?? ""} onChange={(event) => setFilter({ ...filter, test: event.target.value })}><option value="">All</option>{tests.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Laboratory<select value={filter.site ?? ""} onChange={(event) => setFilter({ ...filter, site: event.target.value })}><option value="">All</option>{sites.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Method<select value={filter.method ?? ""} onChange={(event) => setFilter({ ...filter, method: event.target.value as DeliveryMethod | "" })}><option value="">All</option>{DELIVERY_METHODS.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <label>Status<select value={filter.status ?? ""} onChange={(event) => setFilter({ ...filter, status: event.target.value as DashboardFilter["status"] })}><option value="">All</option><option value="pending">Pending</option><option value="delivered">Delivered</option><option value="failed">Failed</option><option value="requires_manual_review">Needs review</option></select></label>
        </div>
      </section>
      <div className="report-split">
        <section className="client-card report-card">
          <h2>Recent activity</h2>
          {metrics.recent.length ? <ul>{metrics.recent.map((event) => <li key={event.id}>{event.at.slice(0, 16).replace("T", " ")} · {event.action} · {event.recordId}</li>)}</ul> : <p className="client-empty">No report activity yet.</p>}
        </section>
        <section className="client-card report-card">
          <h2>Failed and held deliveries</h2>
          {metrics.failedJobs.length ? <ul>{metrics.failedJobs.map((job) => <li key={job.id}>{job.id} · {job.method} · {job.error || job.status}</li>)}</ul> : <p className="client-empty">No failed deliveries.</p>}
        </section>
        <section className="client-card report-card">
          <h2>Delivery channel usage</h2>
          {metrics.channels.length ? <ul>{metrics.channels.map((item) => <li key={item.method}>{item.method}: {item.jobs} job{item.jobs === 1 ? "" : "s"}</li>)}</ul> : <p className="client-empty">No delivery jobs yet. Usage is counted from jobs, not from sample data.</p>}
        </section>
      </div>
    </Shell>
  );
}

function Templates() {
  const db = useReports();
  const [form, setForm] = useState({ name: "", description: "", category: "Clinical", tests: "", clients: "", effectiveOn: "", expiresOn: "" });
  const [message, setMessage] = useState("");
  return (
    <Shell>
      <section className="client-card report-card">
        <h2>New template</h2>
        <div className="report-form">
          <label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label>Description<input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <label>Category<input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></label>
          <label>Tests<input value={form.tests} placeholder="Comma-separated" onChange={(event) => setForm({ ...form, tests: event.target.value })} /></label>
          <label>Clients<input value={form.clients} placeholder="Comma-separated. Blank means any client." onChange={(event) => setForm({ ...form, clients: event.target.value })} /></label>
          <label>Effective<input type="date" value={form.effectiveOn} onChange={(event) => setForm({ ...form, effectiveOn: event.target.value })} /></label>
          <label>Expires<input type="date" value={form.expiresOn} onChange={(event) => setForm({ ...form, expiresOn: event.target.value })} /></label>
          <button type="button" className="btn btn-primary" disabled={!actorCan("manage_templates")} onClick={() => { const result = draftTemplate(form); setMessage(result.ok ? `Draft ${result.value.id} created.` : result.error); }}>Create draft</button>
        </div>
        <Notice text={message} />
      </section>
      <table className="lims-table">
        <thead><tr><th>Template</th><th>Version</th><th>Status</th><th>Laboratory</th><th /></tr></thead>
        <tbody>
          {db.templates.map((template) => (
            <tr key={template.id}>
              <td><Link to={`/app/reports/templates/${template.id}`}>{template.name}</Link><small>{template.id}</small></td>
              <td>{template.version}</td>
              <td>{template.status.replaceAll("_", " ")}</td>
              <td>{template.labName || "This account"}</td>
              <td><button type="button" className="btn" disabled={!actorCan("manage_templates")} onClick={() => { const result = copyTemplate(template.id); setMessage(result.ok ? `Copied as ${result.value.id}.` : result.error); }}>Duplicate</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {!db.templates.length ? <p className="client-empty">No templates yet.</p> : null}
    </Shell>
  );
}

function moveSection(sections: TemplateSection[], index: number, direction: -1 | 1): TemplateSection[] {
  const next = sections.slice();
  const target = index + direction;
  if (target < 0 || target >= next.length) return sections;
  const [row] = next.splice(index, 1);
  if (!row) return sections;
  next.splice(target, 0, row);
  return next;
}

function TemplateDesigner() {
  const navigate = useNavigate();
  const { templateId = "" } = useParams();
  const db = useReports();
  const stored = db.templates.find((item) => item.id === templateId);
  const [draft, setDraft] = useState<ReportTemplate | null>(stored ?? null);
  const [pin, setPin] = useState("");
  const [message, setMessage] = useState("");
  const [addKind, setAddKind] = useState<TemplateSection["kind"]>("static_text");
  const template = draft && stored && draft.id === stored.id ? draft : stored ?? null;
  if (!template) {
    return <Shell><p className="client-empty">Template not found on this account.</p></Shell>;
  }
  const current = template;
  const preview = previewLines(current);
  function run(result: { ok: true; value: ReportTemplate } | { ok: false; error: string }) {
    setMessage(result.ok ? `${result.value.id} is ${result.value.status.replaceAll("_", " ")}.` : result.error);
    if (result.ok) {
      setDraft(result.value);
      if (result.value.id !== current.id) navigate(`/app/reports/templates/${result.value.id}`);
    }
  }
  return (
    <Shell>
      <p><Link to="/app/reports/templates">All templates</Link></p>
      <section className="client-card report-card">
        <h2>{template.name}</h2>
        <p>{template.id} · version {template.version} · {template.status.replaceAll("_", " ")} · created by {template.createdBy}</p>
        {template.approvedBy ? <p>Approved by {template.approvedBy} on {template.approvedAt.slice(0, 10)}</p> : null}
        {template.status === "draft" ? (
          <div className="report-form">
            <label>Name<input value={template.name} onChange={(event) => setDraft({ ...template, name: event.target.value })} /></label>
            <label>Description<input value={template.description} onChange={(event) => setDraft({ ...template, description: event.target.value })} /></label>
            <label>Category<input value={template.category} onChange={(event) => setDraft({ ...template, category: event.target.value })} /></label>
            <button type="button" className="btn" onClick={() => run(saveTemplateDraft(template))}>Save draft</button>
            <button type="button" className="btn btn-primary" onClick={() => run(submitTemplateDraft(template.id))}>Submit for approval</button>
          </div>
        ) : null}
        <div className="report-form">
          {template.status === "pending_approval" ? <label>Reviewer PIN<input type="password" value={pin} onChange={(event) => setPin(event.target.value)} /></label> : null}
          {template.status === "pending_approval" ? <button type="button" className="btn btn-primary" disabled={!actorCan("approve_templates")} onClick={() => run(approveTemplateDraft(template.id, pin))}>Approve</button> : null}
          {template.status === "approved" || template.status === "active" ? <button type="button" className="btn btn-primary" onClick={() => run(activateTemplateDraft(template.id))}>Activate</button> : null}
          {template.status === "active" ? <button type="button" className="btn" onClick={() => run(deactivateTemplateDraft(template.id))}>Deactivate</button> : null}
          {template.status === "approved" || template.status === "active" ? <button type="button" className="btn" onClick={() => run(retireTemplateDraft(template.id))}>Retire</button> : null}
          {template.status !== "draft" && template.status !== "pending_approval" ? <button type="button" className="btn" onClick={() => run(startTemplateVersion(template.id))}>New version</button> : null}
        </div>
        <Notice text={message} />
      </section>
      <section className="client-card report-card">
        <h2>Sections</h2>
        <ol className="report-sections">
          {template.sections.map((section, index) => (
            <li key={section.id}>
              <strong>{section.label}</strong>
              <label><input type="checkbox" checked={section.visible} disabled={!section.optional || template.status !== "draft"} onChange={(event) => {
                const sections = template.sections.map((item) => item.id === section.id ? { ...item, visible: event.target.checked } : item);
                setDraft({ ...template, sections });
              }} /> Visible</label>
              <label><input type="checkbox" checked={section.pageBreakBefore} disabled={template.status !== "draft"} onChange={(event) => {
                const sections = template.sections.map((item) => item.id === section.id ? { ...item, pageBreakBefore: event.target.checked } : item);
                setDraft({ ...template, sections });
              }} /> Page break</label>
              {section.kind === "static_text" || section.kind === "disclaimer" || section.kind === "comments" ? (
                <label>Text<input value={section.staticText} disabled={template.status !== "draft"} onChange={(event) => {
                  const sections = template.sections.map((item) => item.id === section.id ? { ...item, staticText: event.target.value } : item);
                  setDraft({ ...template, sections });
                }} /></label>
              ) : null}
              {template.status === "draft" ? (
                <>
                  <button type="button" className="btn" onClick={() => setDraft({ ...template, sections: moveSection(template.sections, index, -1) })}>Up</button>
                  <button type="button" className="btn" onClick={() => setDraft({ ...template, sections: moveSection(template.sections, index, 1) })}>Down</button>
                  {section.optional ? <button type="button" className="btn" onClick={() => setDraft({ ...template, sections: template.sections.filter((item) => item.id !== section.id) })}>Remove</button> : null}
                </>
              ) : null}
            </li>
          ))}
        </ol>
        {template.status === "draft" ? (
          <div className="report-form">
            <label>Add section<select value={addKind} onChange={(event) => setAddKind(event.target.value as TemplateSection["kind"])}>{template.sections[0] ? null : null}{["static_text", "disclaimer", "comments", "branding"].map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></label>
            <button type="button" className="btn" onClick={() => setDraft({ ...template, sections: [...template.sections, { id: `section-${addKind}-${template.sections.length}`, kind: addKind, label: addKind === "static_text" ? "Static text" : addKind, visible: true, optional: true, pageBreakBefore: false, align: "left", emphasis: "plain", staticText: "" }] })}>Add section</button>
            <button type="button" className="btn btn-primary" onClick={() => run(saveTemplateDraft(template))}>Save layout</button>
          </div>
        ) : null}
      </section>
      <section className="client-card report-card">
        <h2>Preview</h2>
        <pre className="report-preview">{preview.join("\n")}</pre>
      </section>
    </Shell>
  );
}

function Configurations() {
  const db = useReports();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [client, setClient] = useState("");
  const [methods, setMethods] = useState<DeliveryMethod[]>(["manual_download"]);
  const [message, setMessage] = useState("");
  function toggle(method: DeliveryMethod) {
    setMethods((current) => current.includes(method) ? current.filter((item) => item !== method) : [...current, method]);
  }
  return (
    <Shell>
      <section className="client-card report-card">
        <h2>New delivery configuration</h2>
        <p>Turning a method on here does not make the provider active. A provider stays inactive until its server credential exists.</p>
        <div className="report-form">
          <label>Name<input value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>Description<input value={description} onChange={(event) => setDescription(event.target.value)} /></label>
          <label>Client<input value={client} onChange={(event) => setClient(event.target.value)} /></label>
        </div>
        <div className="report-checks">
          {DELIVERY_METHODS.map((method) => (
            <label key={method}><input type="checkbox" checked={methods.includes(method)} onChange={() => toggle(method)} /> {method.replaceAll("_", " ")}</label>
          ))}
        </div>
        <button type="button" className="btn btn-primary" disabled={!actorCan("manage_delivery")} onClick={() => {
          const result = saveDeliveryConfiguration({ name, description, client, enabledMethods: methods, priority: db.configurations.length + 1, active: true });
          setMessage(result.ok ? `${result.value.name} saved.` : result.error);
        }}>Save configuration</button>
        <Notice text={message} />
      </section>
      <table className="lims-table">
        <thead><tr><th>Name</th><th>Client</th><th>Methods</th><th>Status</th><th>Created</th></tr></thead>
        <tbody>
          {db.configurations.map((item) => (
            <tr key={item.id}><td>{item.name}</td><td>{item.client || "Any"}</td><td>{item.enabledMethods.join(", ")}</td><td>{item.active ? "Active" : "Inactive"}</td><td>{item.createdAt.slice(0, 10)} · {item.createdBy}</td></tr>
          ))}
        </tbody>
      </table>
    </Shell>
  );
}

function Rules() {
  const db = useReports();
  const [name, setName] = useState("");
  const [configurationId, setConfigurationId] = useState(db.configurations[0]?.id ?? "");
  const [field, setField] = useState<"client" | "site" | "test" | "priority" | "status" | "reportType">("client");
  const [value, setValue] = useState("");
  const [method, setMethod] = useState<DeliveryMethod>("manual_download");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [plan, setPlan] = useState("");
  return (
    <Shell>
      <section className="client-card report-card">
        <h2>New rule</h2>
        <p>Rules are saved inactive. Test one against a released report before activation. A blank address is held for review and is not sent.</p>
        <div className="report-form">
          <label>Name<input value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>Configuration<select value={configurationId} onChange={(event) => setConfigurationId(event.target.value)}><option value="">Choose</option>{db.configurations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label>When<select value={field} onChange={(event) => setField(event.target.value as typeof field)}><option value="client">Client</option><option value="test">Test</option><option value="site">Laboratory</option><option value="priority">Priority</option><option value="status">Result status</option><option value="reportType">Report type</option></select></label>
          <label>Equals<input value={value} onChange={(event) => setValue(event.target.value)} /></label>
          <label>Method<select value={method} onChange={(event) => setMethod(event.target.value as DeliveryMethod)}>{DELIVERY_METHODS.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <label>Address<input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Fax, email, host, or directory" /></label>
          <button type="button" className="btn btn-primary" disabled={!actorCan("manage_rules")} onClick={() => {
            const result = saveDistributionRule({
              name,
              configurationId,
              conditions: value.trim() ? [{ field, op: "equals", value }] : [],
              destinations: [{ method, address, label: address || method }],
              allowDuplicate: false,
              priority: db.rules.length + 1,
              effectiveOn: "",
              expiresOn: "",
            });
            setMessage(result.ok ? `${result.value.id} drafted. It is not active.` : result.error);
          }}>Save inactive rule</button>
        </div>
        <Notice text={message} />
      </section>
      <table className="lims-table">
        <thead><tr><th>Rule</th><th>Match</th><th>Destination</th><th>Status</th><th /></tr></thead>
        <tbody>
          {db.rules.map((rule) => (
            <tr key={rule.id}>
              <td>{rule.name}</td>
              <td>{rule.conditions.map((item) => `${item.field} = ${item.value}`).join("; ") || "Any released report"}</td>
              <td>{rule.destinations.map((item) => `${item.method} ${item.address || "(missing)"}`).join(", ")}</td>
              <td>{rule.active ? "Active" : "Inactive"}</td>
              <td>
                <button type="button" className="btn" onClick={() => {
                  const report = db.reports.find((item) => item.status === "released");
                  if (!report) { setPlan("Release a report before testing this rule."); return; }
                  const result = previewRule(rule.id, report.id);
                  setPlan(result.ok ? result.value.map((item) => `${item.method} ${item.address || "(missing)"} ${item.review}`).join("\n") || "No destination." : result.error);
                }}>Test</button>
                <button type="button" className="btn" disabled={!actorCan("manage_rules")} onClick={() => { const result = activateDistributionRule(rule.id, !rule.active); setMessage(result.ok ? `${result.value.name} is ${result.value.active ? "active" : "inactive"}.` : result.error); }}>{rule.active ? "Deactivate" : "Activate"}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {plan ? <pre className="report-preview">{plan}</pre> : null}
    </Shell>
  );
}

function Queue() {
  const db = useReports();
  const [selected, setSelected] = useState(db.jobs[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [ack, setAck] = useState("");
  const [message, setMessage] = useState("");
  const job = db.jobs.find((item) => item.id === selected) ?? db.jobs[0];
  const attempts = job ? db.attempts.filter((item) => item.jobId === job.id) : [];
  return (
    <Shell>
      <button type="button" className="btn btn-primary" onClick={() => { const result = runDeliveryQueue(); setMessage(result.ok ? (result.value.length ? `Processed ${result.value.length} job${result.value.length === 1 ? "" : "s"}.` : "Nothing was waiting.") : result.error); }}>Run delivery worker</button>
      <Notice text={message} />
      <table className="lims-table">
        <thead><tr><th>Job</th><th>Report</th><th>Method</th><th>Destination</th><th>Status</th><th>Attempts</th><th>Error</th></tr></thead>
        <tbody>
          {db.jobs.map((item) => {
            const report = db.reports.find((row) => row.id === item.reportId);
            return (
              <tr key={item.id} onClick={() => setSelected(item.id)}>
                <td>{item.id}</td>
                <td>{item.reportId}{report ? ` · ${report.accessionId}` : ""}</td>
                <td>{item.method}</td>
                <td>{item.address || item.label}</td>
                <td>{item.status.replaceAll("_", " ")}</td>
                <td>{item.attempts}/{item.maxAttempts}</td>
                <td>{item.error}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!db.jobs.length ? <p className="client-empty">The queue is empty.</p> : null}
      {job ? (
        <section className="client-card report-card">
          <h2>{job.id}</h2>
          <p>Last attempt {job.lastAttemptAt || "none"} · next retry {job.nextRetryAt || "none"}</p>
          <div className="report-form">
            <button type="button" className="btn" disabled={!actorCan("retry")} onClick={() => { const result = retryDelivery(job.id); setMessage(result.ok ? "Retry is pending. Run the worker." : result.error); }}>Retry</button>
            <button type="button" className="btn" disabled={!actorCan("resolve")} onClick={() => { const result = cancelDelivery(job.id); setMessage(result.ok ? "Cancelled." : result.error); }}>Cancel</button>
            <label>Resolution<input value={note} onChange={(event) => setNote(event.target.value)} /></label>
            <button type="button" className="btn" disabled={!actorCan("resolve")} onClick={() => { const result = resolveDelivery(job.id, note); setMessage(result.ok ? "Resolved without sending." : result.error); }}>Resolve</button>
          </div>
          <h3>Transmission log</h3>
          {attempts.length ? <ul>{attempts.map((item) => <li key={item.id}>{item.at.slice(0, 19)} · {item.status} · {item.detail}</li>)}</ul> : <p className="client-empty">No transmission has been attempted.</p>}
          {job.method === "hl7" ? (
            <div className="report-form">
              <label>Inbound ACK<textarea value={ack} onChange={(event) => setAck(event.target.value)} placeholder="MSA|AA|control id|accepted" /></label>
              <button type="button" className="btn" disabled={job.status !== "sent" && job.status !== "processing"} onClick={() => { const result = acceptAcknowledgment(job.id, ack); setMessage(result.ok ? `Acknowledgment recorded as ${result.value.status}.` : result.error); }}>Record acknowledgment</button>
            </div>
          ) : null}
        </section>
      ) : null}
    </Shell>
  );
}

function History() {
  const db = useReports();
  const { reportId = "" } = useParams();
  const [pin, setPin] = useState("");
  const [reason, setReason] = useState("");
  const [kind, setKind] = useState<"corrected" | "amended" | "replacement" | "reissued">("corrected");
  const [message, setMessage] = useState("");
  const report = db.reports.find((item) => item.id === reportId);
  if (reportId && !report) return <Shell><p className="client-empty">Report not found on this account.</p></Shell>;
  if (!report) {
    return (
      <Shell>
        <table className="lims-table">
          <thead><tr><th>Report</th><th>Order</th><th>Client</th><th>Template</th><th>Status</th><th>Generated</th></tr></thead>
          <tbody>
            {db.reports.map((item) => (
              <tr key={item.id}>
                <td><Link to={`/app/reports/history/${item.id}`}>{item.id}</Link></td>
                <td>{item.accessionId} · {item.orderId}</td>
                <td>{item.client}</td>
                <td>{item.templateId} v{item.templateVersion}</td>
                <td>{item.status.replaceAll("_", " ")}{item.reportType !== "final" ? ` · ${item.reportType}` : ""}</td>
                <td>{item.generatedAt.slice(0, 16).replace("T", " ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!db.reports.length ? <p className="client-empty">No reports have been generated.</p> : null}
      </Shell>
    );
  }
  const jobs = db.jobs.filter((item) => item.reportId === report.id);
  const original = report.supersedesId ? db.reports.find((item) => item.id === report.supersedesId) : undefined;
  const successor = report.supersededById ? db.reports.find((item) => item.id === report.supersededById) : undefined;
  const audit = db.audit.filter((item) => item.recordId === report.id);
  return (
    <Shell>
      <p><Link to="/app/reports/history">All reports</Link></p>
      <section className="client-card report-card">
        <h2>{report.id}</h2>
        <p>{report.accessionId} · {report.orderId} · {report.client} · {report.tests}</p>
        <p>Template {report.templateId} version {report.templateVersion}. Generated {report.generatedAt} by {report.generatedBy}.</p>
        <p>Status {report.status}. {report.releasedBy ? `Released by ${report.releasedBy}.` : "Not released."}</p>
        {original ? <p>Replaces <Link to={`/app/reports/history/${original.id}`}>{original.id}</Link></p> : null}
        {successor ? <p>Superseded by <Link to={`/app/reports/history/${successor.id}`}>{successor.id}</Link></p> : null}
        <div className="report-form">
          {report.status === "pending_release" ? <label>Reviewer PIN<input type="password" value={pin} onChange={(event) => setPin(event.target.value)} /></label> : null}
          {report.status === "pending_release" ? <button type="button" className="btn btn-primary" disabled={!actorCan("release")} onClick={() => { const result = releaseIssuedReport(report.id, pin); setMessage(result.ok ? "Released. Distribution can now be queued." : result.error); }}>Release</button> : null}
          {report.status === "released" ? <button type="button" className="btn" disabled={!actorCan("release") && !actorCan("manage_rules")} onClick={() => { const result = distributeReport(report.id); setMessage(result.ok ? `${result.value.length} destination${result.value.length === 1 ? "" : "s"} queued.` : result.error); }}>Queue distribution</button> : null}
          {report.status !== "pending_release" ? <button type="button" className="btn" onClick={() => setMessage(downloadPdf(report))}>Download PDF</button> : null}
        </div>
        <Notice text={message} />
      </section>
      <section className="client-card report-card">
        <h2>Issued content</h2>
        <pre className="report-preview">{report.snapshot.lines.join("\n")}</pre>
      </section>
      {report.status !== "pending_release" ? (
        <section className="client-card report-card">
          <h2>Correction</h2>
          <div className="report-form">
            <label>Kind<select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}><option value="corrected">Corrected</option><option value="amended">Amended</option><option value="replacement">Replacement</option><option value="reissued">Reissued</option></select></label>
            <label>Reason<input value={reason} onChange={(event) => setReason(event.target.value)} /></label>
            <label>Reviewer PIN<input type="password" value={pin} onChange={(event) => setPin(event.target.value)} /></label>
            <button type="button" className="btn" disabled={!actorCan("correct")} onClick={() => { const result = issueCorrection(report.id, kind, reason, pin); setMessage(result.ok ? `${result.value.id} issued. The original document was kept.` : result.error); }}>Issue correction</button>
          </div>
        </section>
      ) : null}
      <section className="client-card report-card">
        <h2>Delivery</h2>
        {jobs.length ? <ul>{jobs.map((job) => <li key={job.id}>{job.method} · {job.address || "(missing)"} · {job.status.replaceAll("_", " ")} · {job.error || job.confirmation}</li>)}</ul> : <p className="client-empty">No destinations queued.</p>}
      </section>
      <section className="client-card report-card">
        <h2>Audit</h2>
        <ul>{audit.map((event) => <li key={event.id}>{event.at.slice(0, 19)} · {event.actor} · {event.action}</li>)}</ul>
      </section>
    </Shell>
  );
}

function Administration() {
  const db = useReports();
  const [days, setDays] = useState(String(db.retentionDays));
  const [message, setMessage] = useState("");
  const providers = useMemo(() => DELIVERY_METHODS.map((method) => ({ method, text: PROVIDER_REQUIREMENTS[method] })), []);
  return (
    <Shell>
      <section className="client-card report-card">
        <h2>Where reports are stored</h2>
        <p>Templates, issued PDFs, rules, and delivery jobs are stored in this account’s laboratory record, the same store as orders and results. They are kept apart by account. The screen does not accept a tenant id.</p>
        <p>Issued report text is the snapshot taken at generation. Later changes to the order or the template do not rewrite it.</p>
        <p>Retention is {db.retentionDays} days. Reports past that age are listed for review. They are not deleted automatically.</p>
        <div className="report-form">
          <label>Retention days<input value={days} onChange={(event) => setDays(event.target.value)} /></label>
          <button type="button" className="btn" disabled={!actorCan("manage_delivery")} onClick={() => { const result = setRetentionDays(Number(days)); setMessage(result.ok ? "Retention saved." : result.error); }}>Save retention</button>
        </div>
        <Notice text={message} />
      </section>
      <section className="client-card report-card">
        <h2>Permissions</h2>
        <ul>
          <li>Laboratory administrator (admin, M. Chen): templates, delivery, rules, release, and corrections.</li>
          <li>Laboratory manager (L. Okonkwo, S. Patel): approve templates, delivery settings, and failed deliveries.</li>
          <li>Authorized reviewer (A. Ruiz, Jordan Ellis): release and corrections, with a reviewer PIN.</li>
          <li>Standard user: generate a report that still needs release, and download released reports.</li>
          <li>Read only: view status. Download is refused.</li>
        </ul>
        <p>These names follow the people already used for laboratory write access. This module does not add a second role system.</p>
      </section>
      <section className="client-card report-card">
        <h2>Provider requirements</h2>
        <p>No external provider is active. A job is not marked delivered unless that provider confirms it, or an authorized person downloads the PDF.</p>
        <ul>{providers.map((item) => <li key={item.method}><b>{item.method.replaceAll("_", " ")}</b> — {item.text}</li>)}</ul>
      </section>
    </Shell>
  );
}

export function ReportsWorkspace() {
  const params = useParams();
  if (params.templateId) return <TemplateDesigner />;
  if (params.reportId) return <History />;
  if (params.section === "templates") return <Templates />;
  if (params.section === "delivery") return <Configurations />;
  if (params.section === "rules") return <Rules />;
  if (params.section === "queue") return <Queue />;
  if (params.section === "history") return <History />;
  if (params.section === "admin") return <Administration />;
  return <Dashboard />;
}
