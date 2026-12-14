import { useState, type DragEvent, type FormEvent } from "react";
import {
  DESIGN_CONDITIONS,
  DESIGN_PALETTE,
  DESIGN_PATHS,
  DESIGN_SCHEDULES,
  TEMPLATE_FIELDS,
  VISUAL_TEMPLATES,
  saveReportDesign,
  useReportDesigns,
  type DesignField,
  type ReportDesign,
} from "../../reports/reportDesigns";

const SAMPLES: Record<string, string> = {
  "accession.sample": "SCP-20491",
  "accession.client": "Northwind Clinics",
  "accession.site": "North",
  "accession.order": "ORD-20491",
  "accession.collected": "Dec 10, 2026",
  "result.test": "CBC",
  "result.value": "Released",
  "result.unit": "g/dL",
  "result.limit": "12.0–16.0",
  "result.flag": "Normal",
  "db.lab": "Sequence Laboratory",
  "db.physician": "A. Ruiz",
  "param.dates": "Dec 1–Dec 10",
  "param.user": "M. Chen",
  "param.samples": "SCP-20491",
  "param.results": "Released",
  "param.priority": "Routine",
};

type Draft = Omit<ReportDesign, "updatedAt"> & { step: "origin" | "name" | "canvas" };

function blank(id: string): Draft {
  return {
    id,
    step: "origin",
    name: "",
    reportType: "Result",
    origin: "template",
    visual: "clinical",
    fields: [],
    schedule: "On release",
    condition: "When the sample is released",
    paths: ["Email"],
  };
}

function fromDesign(design: ReportDesign): Draft {
  return { ...design, step: "canvas" };
}

export function ReportDesignScreen({ designId }: { designId: string }) {
  const designs = useReportDesigns();
  const existing = designs.find((item) => item.id === designId);
  const [draft, setDraft] = useState<Draft>(() => (existing ? fromDesign(existing) : blank(designId)));
  const [saved, setSaved] = useState(false);

  function choose(origin: "template" | "scratch") {
    setDraft((current) => ({ ...current, origin, step: "name" }));
  }

  function continueWithName(event: FormEvent) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) return;
    setDraft((current) => ({
      ...current,
      name,
      step: "canvas",
      visual: current.origin === "scratch" ? "letter" : "clinical",
      fields: current.origin === "template" ? TEMPLATE_FIELDS : [],
    }));
  }

  function addField(id: string) {
    const field = DESIGN_PALETTE.find((item) => item.id === id);
    if (!field) return;
    setDraft((current) => (current.fields.some((item) => item.id === field.id) ? current : { ...current, fields: [...current.fields, field] }));
    setSaved(false);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    addField(event.dataTransfer.getData("text/plain"));
  }

  function togglePath(path: string) {
    setDraft((current) => ({
      ...current,
      paths: current.paths.includes(path) ? current.paths.filter((item) => item !== path) : [...current.paths, path],
    }));
    setSaved(false);
  }

  function save() {
    const name = draft.name.trim();
    if (!name) return;
    saveReportDesign({
      id: draft.id,
      name,
      reportType: draft.reportType.trim() || "Result",
      origin: draft.origin,
      visual: draft.visual,
      fields: draft.fields,
      schedule: draft.schedule,
      condition: draft.condition,
      paths: draft.paths,
      updatedAt: new Date().toISOString(),
    });
    setSaved(true);
  }

  if (draft.step === "origin") {
    return (
      <section className="report-design-screen" aria-label="New report design">
        <h2>How should this report start?</h2>
        <div className="report-choice">
          <button type="button" onClick={() => choose("template")}>
            <strong>Use a template</strong>
            <span>Start from a result layout. You can still change it.</span>
          </button>
          <button type="button" onClick={() => choose("scratch")}>
            <strong>Start from scratch</strong>
            <span>An empty page. Place only the fields you need.</span>
          </button>
        </div>
      </section>
    );
  }

  if (draft.step === "name") {
    return (
      <section className="report-design-screen" aria-label="Report name">
        <h2>Name this report</h2>
        <form className="report-name-form" onSubmit={continueWithName}>
          <label>
            Report name
            <input value={draft.name} autoFocus onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} />
          </label>
          <button type="submit" className="btn btn-primary" disabled={!draft.name.trim()}>Continue</button>
        </form>
      </section>
    );
  }

  const tables = [...new Set(DESIGN_PALETTE.map((field) => field.table))];

  return (
    <section className="report-design-screen" aria-label={`${draft.name} designer`}>
      <header className="report-design-head">
        <div>
          <h2>{draft.name}</h2>
          <label>
            Report type
            <input value={draft.reportType} onChange={(event) => { setSaved(false); setDraft((current) => ({ ...current, reportType: event.target.value })); }} />
          </label>
        </div>
        <button type="button" className="btn btn-primary" onClick={save}>Save design</button>
      </header>
      {saved ? <p className="report-saved">Saved. It is in Report Designer under {draft.reportType.trim() || "Result"}.</p> : null}
      <div className="report-designer-grid">
        <div className="report-palette" aria-label="Fields">
          {tables.map((table) => (
            <div key={table}>
              <h3>{table}</h3>
              <ul>
                {DESIGN_PALETTE.filter((field) => field.table === table).map((field) => (
                  <li key={field.id}>
                    <button
                      type="button"
                      draggable
                      onDragStart={(event) => event.dataTransfer.setData("text/plain", field.id)}
                      onClick={() => addField(field.id)}
                    >
                      {field.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="report-canvas-column">
          <div className="report-template-switch" role="group" aria-label="Template">
            {VISUAL_TEMPLATES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={draft.visual === item.id ? "is-on" : undefined}
                aria-pressed={draft.visual === item.id}
                onClick={() => { setSaved(false); setDraft((current) => ({ ...current, visual: item.id })); }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <Preview draft={draft} />
          <div className="report-canvas" onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
            {draft.fields.length === 0 ? <p>Drop data sources and parameters here.</p> : null}
            <ul>
              {draft.fields.map((field) => (
                <li key={field.id}>
                  <span>{field.label}</span>
                  <button type="button" aria-label={`Remove ${field.label}`} onClick={() => { setSaved(false); setDraft((current) => ({ ...current, fields: current.fields.filter((item) => item.id !== field.id) })); }}>×</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <form className="report-delivery-setup" onSubmit={(event) => { event.preventDefault(); save(); }}>
          <label>
            Schedule
            <select value={draft.schedule} onChange={(event) => { setSaved(false); setDraft((current) => ({ ...current, schedule: event.target.value })); }}>
              {DESIGN_SCHEDULES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            Deliver when
            <select value={draft.condition} onChange={(event) => { setSaved(false); setDraft((current) => ({ ...current, condition: event.target.value })); }}>
              {DESIGN_CONDITIONS.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <fieldset>
            <legend>Delivery path</legend>
            {DESIGN_PATHS.map((path) => (
              <label key={path}>
                <input type="checkbox" checked={draft.paths.includes(path)} onChange={() => togglePath(path)} />
                {path}
              </label>
            ))}
          </fieldset>
        </form>
      </div>
    </section>
  );
}

function Preview({ draft }: { draft: Draft }) {
  return (
    <article className={`report-sheet is-${draft.visual}`} aria-label="Report preview">
      <p className="report-sheet-brand">Sequence</p>
      <h3>{draft.name}</h3>
      {draft.fields.length === 0 ? <p className="report-sheet-empty">The page is empty.</p> : null}
      {draft.fields.map((field: DesignField) => (
        <p key={field.id}><span>{field.label}</span><strong>{SAMPLES[field.id] ?? "—"}</strong></p>
      ))}
      <footer>{draft.schedule} · {draft.condition} · {draft.paths.join(", ") || "No path yet"}</footer>
    </article>
  );
}
