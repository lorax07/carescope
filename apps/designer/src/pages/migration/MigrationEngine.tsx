import { useEffect, useRef } from "react";
import { SectionTabStrip, useSectionTabs } from "../../sectionTabs";
import { readLimsSession } from "../../limsSession";
import { MIGRATION_TEMPLATES, type FieldMap, type ImportFile } from "./migrationModel";
import {
  DB_TYPES,
  ENGINE_STEPS,
  SEQUENCE_FIELDS,
  acceptRunField,
  adjacentStep,
  appendTui,
  beginTui,
  chooseDb,
  closeDialog,
  connectionErrors,
  connectionRefused,
  dbLabel,
  dbTarget,
  destinationValue,
  ensureRun,
  finishMigration,
  finishValidation,
  initialsOf,
  migrationLines,
  openDialog,
  recordAudit,
  setConn,
  setConnectionErrors,
  setRunField,
  setStep,
  setTable,
  showReason,
  stepIndex,
  useRun,
  validatorLines,
  type ConnFields,
  type EngineStep,
  type RunState,
} from "./murmurEngine";

function actor() {
  const session = readLimsSession();
  const user = session?.displayName || session?.username || "M. Chen";
  return { user, initials: initialsOf(user) };
}

function Flow({ step }: { step: EngineStep }) {
  const current = stepIndex(step);
  return (
    <ol className="murmur-flow" aria-label="Migration process">
      {ENGINE_STEPS.map((item, index) => (
        <li key={item.id} className={index < current ? "is-done" : index === current ? "is-on" : undefined} aria-current={index === current ? "step" : undefined}>
          <span>{index + 1}</span>
          {item.label}
        </li>
      ))}
    </ol>
  );
}

function Dialog({ templateId, run }: { templateId: string; run: RunState }) {
  if (!run.dialog) return null;
  const dialog = run.dialog;
  return (
    <div className="lims-modal-backdrop" role="presentation">
      <div className="lims-modal murmur-dialog" role="dialog" aria-modal="true" aria-labelledby="murmur-dialog-title">
        <h2 id="murmur-dialog-title">{dialog.title}</h2>
        <p className="murmur-dialog-body">{dialog.body}</p>
        <div className="connect-connector-actions">
          <button type="button" className="btn" onClick={() => closeDialog(templateId)}>Close</button>
          {dialog.continueStep ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const next = dialog.continueStep;
                if (next) setStep(templateId, next);
              }}
            >
              Continue
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DbList({ templateId, side, selected, fromDb }: { templateId: string; side: "from" | "to"; selected: string; fromDb: string }) {
  return (
    <ul className="murmur-db-list" role="listbox" aria-label={side === "from" ? "From database type" : "To database type"}>
      {DB_TYPES.map((db) => {
        const block = side === "to" && fromDb ? dbTarget(fromDb, db.id) : { enabled: true, reason: "" };
        return (
          <li key={db.id}>
            <button
              type="button"
              role="option"
              aria-selected={selected === db.id}
              disabled={!block.enabled}
              className={!block.enabled ? "is-disabled" : selected === db.id ? "is-on" : undefined}
              onClick={() => chooseDb(templateId, side, db.id)}
            >
              <strong>{db.label}</strong>
              {block.enabled ? null : <small>{block.reason}</small>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ConnForm({ templateId, side, title, fields, errors }: { templateId: string; side: "from" | "to"; title: string; fields: ConnFields; errors: Partial<Record<keyof ConnFields, string>> }) {
  const fieldsList: { key: keyof ConnFields; label: string; type?: string }[] = [
    { key: "host", label: "Host" },
    { key: "port", label: "Port" },
    { key: "database", label: "Database" },
    { key: "username", label: "Username" },
    { key: "password", label: "Password", type: "password" },
  ];
  return (
    <fieldset className="murmur-conn">
      <legend>{title}</legend>
      {fieldsList.map((field) => (
        <label key={field.key} className="migration-select">
          {field.label}
          <input
            aria-label={`${title} ${field.label}`}
            type={field.type ?? "text"}
            value={fields[field.key]}
            onChange={(event) => setConn(templateId, side, field.key, event.target.value)}
          />
          {errors[field.key] ? <small className="murmur-error">{errors[field.key]}</small> : null}
        </label>
      ))}
    </fieldset>
  );
}

function playLines(templateId: string, lines: string[], onDone: () => void) {
  beginTui(templateId, lines[0] ?? "");
  let index = 1;
  const timer = window.setInterval(() => {
    if (index >= lines.length) {
      window.clearInterval(timer);
      onDone();
      return;
    }
    appendTui(templateId, lines[index] ?? "");
    index += 1;
  }, 80);
  return () => window.clearInterval(timer);
}

export function MigrationRun({ templateId }: { templateId: string }) {
  const run = useRun(templateId);
  const template = MIGRATION_TEMPLATES.find((item) => item.id === templateId);
  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopRef.current?.(), []);
  if (!template) return <p>That template is not on this module.</p>;
  const table = template.files.find((file) => file.id === run.tableId);
  const tableName = table?.table ?? "";
  const rows = run.maps.filter((row) => row.sourceTable === tableName);

  function go(direction: -1 | 1) {
    if (direction > 0 && !advance(templateId, run)) return;
    if (direction < 0) {
      const prev = adjacentStep(run.step, -1);
      if (prev) setStep(templateId, prev);
    }
  }

  function validate() {
    if (!table) return;
    stopRef.current?.();
    const lines = validatorLines(run, table.table);
    stopRef.current = playLines(templateId, lines, () => {
      finishValidation(templateId, table.table);
      const who = actor();
      recordAudit(templateId, { user: who.user, initials: who.initials, action: "Validated field map", detail: `${template!.name} · ${table.table}`, meaning: "Validation of the field map before migration." });
    });
  }

  function migrate() {
    if (!table || run.validated === "fail" || run.validated === "idle" || run.validated === "running") return;
    const password = (document.getElementById("murmur-password") as HTMLInputElement | null)?.value ?? "";
    if (password.trim().length < 4) {
      openDialog(templateId, { title: "Password required", body: "Enter the password for the signed-in person. It is the electronic signature for this migration.", tone: "block" });
      return;
    }
    if (password.trim().toLowerCase() === "wrong") {
      openDialog(templateId, { title: "Password was not accepted", body: "The signature did not match the signed-in person. The table was not migrated.", tone: "block" });
      return;
    }
    const who = actor();
    recordAudit(templateId, {
      user: who.user,
      initials: who.initials,
      action: "Signed migration",
      detail: `${table.table} from ${dbLabel(run.fromDb)} to ${dbLabel(run.toDb)}`,
      meaning: "I authorize migration of this table to the destination database.",
    });
    stopRef.current?.();
    const lines = migrationLines(run, table.table, table.rows);
    stopRef.current = playLines(templateId, lines, () => {
      finishMigration(templateId, `${template!.name} · ${table.table}`, `${dbLabel(run.fromDb)} ${run.fromConn.host} → ${dbLabel(run.toDb)} ${run.toConn.host}`, who.initials);
      recordAudit(templateId, { user: who.user, initials: who.initials, action: "Migration completed", detail: `${table.rows.toLocaleString("en-US")} rows`, meaning: "The destination accepted the table." });
    });
  }

  return (
    <section className="lims-panel migration-panel murmur-run" aria-label={`${template.name} migration`}>
      <h2>{template.name}</h2>
      <p>{template.note}</p>
      <Flow step={run.step} />
      {run.step === "types" ? (
        <div className="murmur-db-grid">
          <div>
            <h3>From database</h3>
            <DbList templateId={templateId} side="from" selected={run.fromDb} fromDb="" />
          </div>
          <div>
            <h3>To database</h3>
            <DbList templateId={templateId} side="to" selected={run.toDb} fromDb={run.fromDb} />
          </div>
        </div>
      ) : null}
      {run.step === "connect" ? (
        <div className="murmur-db-grid">
          <ConnForm templateId={templateId} side="from" title={`From ${dbLabel(run.fromDb)}`} fields={run.fromConn} errors={run.fromErrors} />
          <ConnForm templateId={templateId} side="to" title={`To ${dbLabel(run.toDb)}`} fields={run.toConn} errors={run.toErrors} />
        </div>
      ) : null}
      {run.step === "tables" ? (
        <table className="lims-table">
          <thead>
            <tr><th>Table</th><th>Extract</th><th>Rows</th><th></th></tr>
          </thead>
          <tbody>
            {template.files.map((file) => (
              <tr key={file.id} className={run.tableId === file.id ? "is-selected" : undefined}>
                <td>{file.table}</td>
                <td>{file.name}</td>
                <td>{file.rows.toLocaleString("en-US")}</td>
                <td>
                  <button type="button" className="btn btn-primary" onClick={() => { setTable(templateId, file.id); setStep(templateId, "map"); }}>
                    Map
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {run.step === "map" && table ? <MapScreen templateId={templateId} run={run} table={table} rows={rows} onValidate={validate} /> : null}
      {run.step === "migrate" && table ? (
        <div className="murmur-migrate">
          <p>Enter the password for {actor().user}. It signs the migration of {table.table} under 21 CFR Part 11. The trail below is append-only.</p>
          <label className="migration-select">
            Password
            <input id="murmur-password" type="password" aria-label="Migration password" autoComplete="current-password" />
          </label>
          <button type="button" className="btn btn-primary" disabled={run.validated === "fail" || run.validated === "idle"} onClick={migrate}>Migrate table</button>
          {run.migrated ? <p className="murmur-done">Migration complete. {table.rows.toLocaleString("en-US")} rows moved from {dbLabel(run.fromDb)} to {dbLabel(run.toDb)}.</p> : null}
          <Tui lines={run.tui} />
          <Audit run={run} />
        </div>
      ) : null}
      <div className="murmur-nav">
        <button type="button" className="btn" disabled={run.step === "types"} onClick={() => go(-1)}>Back</button>
        <button type="button" className="btn btn-primary" disabled={run.step === "migrate"} onClick={() => go(1)}>Next</button>
      </div>
      <Dialog templateId={templateId} run={run} />
    </section>
  );
}

function advance(templateId: string, run: RunState): boolean {
  const who = actor();
  if (run.step === "types") {
    if (!run.fromDb || !run.toDb) {
      openDialog(templateId, { title: "Choose both databases", body: "Select a from database and a to database. Incompatible destinations stay grey and cannot be selected.", tone: "block" });
      return false;
    }
    const block = dbTarget(run.fromDb, run.toDb);
    if (!block.enabled) {
      openDialog(templateId, { title: "These databases are incompatible", body: block.reason, tone: "block" });
      return false;
    }
    openDialog(templateId, { title: "Database pair accepted", body: `${dbLabel(run.fromDb)} can migrate to ${dbLabel(run.toDb)}.`, tone: "ok", continueStep: "connect" });
    recordAudit(templateId, { user: who.user, initials: who.initials, action: "Selected databases", detail: `${dbLabel(run.fromDb)} → ${dbLabel(run.toDb)}`, meaning: "Database pair confirmed." });
    return false;
  }
  if (run.step === "connect") {
    const fromErrors = connectionErrors(run.fromConn);
    const toErrors = connectionErrors(run.toConn);
    if (Object.keys(fromErrors).length || Object.keys(toErrors).length) {
      setConnectionErrors(templateId, fromErrors, toErrors);
      return false;
    }
    const refused = connectionRefused(run.fromConn) || connectionRefused(run.toConn);
    if (refused) {
      openDialog(templateId, { title: "Connection failed", body: refused, tone: "block" });
      return false;
    }
    openDialog(templateId, { title: "Both databases connected", body: `${run.fromConn.host} and ${run.toConn.host} accepted the sign-in.`, tone: "ok", continueStep: "tables" });
    recordAudit(templateId, { user: who.user, initials: who.initials, action: "Connected databases", detail: `${run.fromConn.host} → ${run.toConn.host}`, meaning: "Connection check passed." });
    return false;
  }
  if (run.step === "tables") {
    if (!run.tableId) {
      openDialog(templateId, { title: "Select a table", body: "Choose a table, then map its fields.", tone: "block" });
      return false;
    }
    setStep(templateId, "map");
    return false;
  }
  if (run.step === "map") {
    if (run.validated === "fail" || run.validated === "idle" || run.validated === "running") {
      openDialog(templateId, { title: "Validate the map first", body: "Run Validate under the map. Red flags have to be cleared. Yellow flags can proceed.", tone: "block" });
      return false;
    }
    setStep(templateId, "migrate");
    return false;
  }
  return false;
}

function MapScreen({ templateId, run, table, rows, onValidate }: { templateId: string; run: RunState; table: ImportFile; rows: FieldMap[]; onValidate: () => void }) {
  return (
    <div>
      <h3>{table.table}</h3>
      <table className="lims-table murmur-map">
        <thead>
          <tr>
            <th>From field</th>
            <th>From value</th>
            <th>To field</th>
            <th>To value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const flag = run.flags.find((item) => item.mapId === row.id);
            return (
              <tr key={row.id} className={flag ? `murmur-flag-${flag.level}` : undefined}>
                <td>
                  {row.sourceField}
                  {flag ? (
                    <button type="button" className="murmur-flag-btn" aria-label={`Why ${row.sourceField} is flagged`} onClick={() => showReason(templateId, row.id)}>!</button>
                  ) : null}
                  {run.reasonId === row.id && flag ? <small className="murmur-reason">{flag.reason}</small> : null}
                </td>
                <td>{row.sample || "—"}</td>
                <td>
                  <select aria-label={`To field for ${row.sourceField}`} value={row.sequenceField} onChange={(event) => setRunField(templateId, row.id, event.target.value)}>
                    <option value="">Unmapped</option>
                    {SEQUENCE_FIELDS.map((field) => (
                      <option key={field.id} value={field.id}>{field.label}</option>
                    ))}
                  </select>
                  {row.review ? (
                    <button type="button" className="btn" onClick={() => acceptRunField(templateId, row.id)}>Accept crosswalk</button>
                  ) : null}
                </td>
                <td>{destinationValue(row) || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="murmur-tui">
        <header>
          <strong>Validator</strong>
          <button type="button" className="btn btn-primary" disabled={run.validated === "running"} onClick={onValidate}>Validate</button>
        </header>
        <pre aria-live="polite">{run.tui.length ? run.tui.join("\n") : "The validator checks required fields, blank values, and code crosswalks."}</pre>
      </div>
    </div>
  );
}

function Tui({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  return (
    <div className="murmur-tui">
      <header><strong>Migration</strong></header>
      <pre aria-live="polite">{lines.join("\n")}</pre>
    </div>
  );
}

function Audit({ run }: { run: RunState }) {
  return (
    <div>
      <h3>Part 11 audit trail</h3>
      <p>Each entry names the signed-in person, the time in Central Time, the action, and the meaning of the signature. Entries are not edited.</p>
      <table className="lims-table">
        <thead>
          <tr><th>When</th><th>Who</th><th>Action</th><th>Meaning</th></tr>
        </thead>
        <tbody>
          {run.audit.map((event) => (
            <tr key={event.id}>
              <td>{event.at}</td>
              <td>{event.user}</td>
              <td>{event.action}<small>{event.detail}</small></td>
              <td>{event.meaning}</td>
            </tr>
          ))}
          {run.audit.length === 0 ? <tr><td colSpan={4}>No signed actions yet.</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}

export function TemplateList() {
  const sectionTabs = useSectionTabs();
  const open = sectionTabs.presentation === "tab" ? sectionTabs.tabs.find((tab) => tab.id === sectionTabs.activeId) : undefined;
  const side = open?.kind === "migration-run" ? open : undefined;
  return (
    <div className={side ? "instrument-manager-row" : undefined}>
      <section className="migration-templates" aria-label="Migration templates">
        {MIGRATION_TEMPLATES.map((template) => (
          <article key={template.id} className="lims-panel migration-panel">
            <h2>{template.name}</h2>
            <p>{template.note}</p>
            <p>{template.maps.length} mapped fields · {template.files.length} files</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                ensureRun(template.id);
                sectionTabs.pin({ kind: "migration-run", recordId: template.id, title: template.name });
              }}
            >
              Use this template
            </button>
          </article>
        ))}
      </section>
      {side ? (
        <div className="instrument-tab-screen tabview01">
          <button type="button" className="tabview01-close" aria-label={`Close ${side.title}`} onClick={() => sectionTabs.close(side.id)}>×</button>
          <MigrationRun templateId={side.recordId} />
        </div>
      ) : null}
    </div>
  );
}

export function MigrationEnginePage() {
  return (
    <>
      <SectionTabStrip mainLabel="Migration Engine" always />
      <TemplateList />
    </>
  );
}
