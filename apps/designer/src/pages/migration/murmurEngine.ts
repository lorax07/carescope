import { useSyncExternalStore } from "react";
import { MIGRATION_TEMPLATES, SEQUENCE_FIELDS, fieldLabel, type FieldMap, type MigrationTemplate } from "./migrationModel";

export const ENGINE_STEPS = [
  { id: "types", label: "Databases" },
  { id: "connect", label: "Connection" },
  { id: "tables", label: "Tables" },
  { id: "map", label: "Mapping" },
  { id: "migrate", label: "Migrate" },
] as const;

export type EngineStep = (typeof ENGINE_STEPS)[number]["id"];

export type DbFamily = "relational" | "warehouse" | "desktop" | "document";

export type DbType = { id: string; label: string; family: DbFamily; defaultPort: string };

export const DB_TYPES: DbType[] = [
  { id: "oracle", label: "Oracle", family: "relational", defaultPort: "1521" },
  { id: "sqlserver", label: "SQL Server", family: "relational", defaultPort: "1433" },
  { id: "azuresql", label: "Azure SQL", family: "relational", defaultPort: "1433" },
  { id: "postgres", label: "PostgreSQL", family: "relational", defaultPort: "5432" },
  { id: "mysql", label: "MySQL", family: "relational", defaultPort: "3306" },
  { id: "mariadb", label: "MariaDB", family: "relational", defaultPort: "3306" },
  { id: "db2", label: "IBM DB2", family: "relational", defaultPort: "50000" },
  { id: "hana", label: "SAP HANA", family: "relational", defaultPort: "30015" },
  { id: "sybase", label: "Sybase", family: "relational", defaultPort: "5000" },
  { id: "snowflake", label: "Snowflake", family: "warehouse", defaultPort: "443" },
  { id: "redshift", label: "Amazon Redshift", family: "warehouse", defaultPort: "5439" },
  { id: "sqlite", label: "SQLite", family: "desktop", defaultPort: "0" },
  { id: "access", label: "Microsoft Access", family: "desktop", defaultPort: "0" },
  { id: "mongodb", label: "MongoDB", family: "document", defaultPort: "27017" },
];

export type DbBlock = { enabled: boolean; reason: string };

/** Warehouses and large engines cannot land in a desktop file. Documents stay with documents. */
export function dbTarget(fromId: string, toId: string): DbBlock {
  const from = DB_TYPES.find((item) => item.id === fromId);
  const to = DB_TYPES.find((item) => item.id === toId);
  if (!from || !to) return { enabled: false, reason: "Choose a database type." };
  if (from.family === "document" || to.family === "document") {
    if (from.id === "mongodb" && to.id === "mongodb") return { enabled: true, reason: "" };
    return { enabled: false, reason: "MongoDB only migrates to MongoDB." };
  }
  if (to.family === "desktop" && (from.family === "warehouse" || from.family === "relational" && ["oracle", "db2", "hana"].includes(from.id))) {
    return { enabled: false, reason: `${from.label} cannot migrate into ${to.label}.` };
  }
  return { enabled: true, reason: "" };
}

export function dbLabel(id: string): string {
  return DB_TYPES.find((item) => item.id === id)?.label ?? id;
}

export type ConnFields = { host: string; port: string; database: string; username: string; password: string };

export const EMPTY_CONN: ConnFields = { host: "", port: "", database: "", username: "", password: "" };

export function connectionErrors(fields: ConnFields): Partial<Record<keyof ConnFields, string>> {
  const errors: Partial<Record<keyof ConnFields, string>> = {};
  if (!fields.host.trim()) errors.host = "Host is required.";
  else if (!fields.host.includes(".") && fields.host !== "localhost") errors.host = "Host needs a domain or localhost.";
  const port = Number(fields.port);
  if (!fields.port.trim()) errors.port = "Port is required.";
  else if (!Number.isInteger(port) || port < 0 || port > 65535) errors.port = "Port must be a whole number from 0 to 65535.";
  if (!fields.database.trim()) errors.database = "Database name is required.";
  if (!fields.username.trim()) errors.username = "Username is required.";
  if (!fields.password.trim()) errors.password = "Password is required.";
  return errors;
}

/** A recognizable bad password or host is refused. Other complete entries connect. */
export function connectionRefused(fields: ConnFields): string {
  const password = fields.password.trim().toLowerCase();
  const host = fields.host.trim().toLowerCase();
  if (password === "wrong" || password === "incorrect") return "The database rejected that password.";
  if (host.startsWith("bad.") || host.startsWith("down.")) return "The host did not accept the connection.";
  return "";
}

export type FieldFlag = { mapId: string; field: string; level: "red" | "yellow"; reason: string };

export function fieldFlags(maps: FieldMap[], table: string): FieldFlag[] {
  const flags: FieldFlag[] = [];
  for (const row of maps) {
    if (row.sourceTable !== table) continue;
    if (!row.sequenceField) {
      flags.push({ mapId: row.id, field: row.sourceField, level: "red", reason: `${row.sourceField} has no destination field, so the row cannot load.` });
    } else if (!row.sample.trim()) {
      flags.push({ mapId: row.id, field: row.sourceField, level: "red", reason: `${row.sourceField} has a blank value. A required column is missing.` });
    } else if (row.review) {
      flags.push({ mapId: row.id, field: row.sourceField, level: "yellow", reason: `${row.sourceField} uses codes the destination does not store as-is. You can proceed, or accept the crosswalk.` });
    }
  }
  return flags;
}

const CROSSWALK: Record<string, string> = {
  "M / F / U / X": "Male",
  "ST / RT / UR": "Stat",
  M: "Male",
  F: "Female",
  ST: "Stat",
  RT: "Routine",
};

export function destinationValue(row: FieldMap): string {
  if (!row.sequenceField) return "";
  return CROSSWALK[row.sample] ?? row.sample;
}

export function destinationName(row: FieldMap): string {
  return row.sequenceField ? fieldLabel(row.sequenceField) : "";
}

export type AuditEvent = {
  id: string;
  at: string;
  user: string;
  initials: string;
  action: string;
  detail: string;
  meaning: string;
};

export type RecentConnection = {
  id: string;
  title: string;
  detail: string;
  at: string;
  iso: string;
  initials: string;
};

export type RunDialog = { title: string; body: string; tone: "ok" | "warn" | "block"; continueStep?: EngineStep };

export type RunState = {
  templateId: string;
  step: EngineStep;
  fromDb: string;
  toDb: string;
  fromConn: ConnFields;
  toConn: ConnFields;
  tableId: string;
  maps: FieldMap[];
  validated: "idle" | "running" | "pass" | "risk" | "fail";
  flags: FieldFlag[];
  migrated: boolean;
  tui: string[];
  dialog: RunDialog | null;
  reasonId: string;
  audit: AuditEvent[];
  fromErrors: Partial<Record<keyof ConnFields, string>>;
  toErrors: Partial<Record<keyof ConnFields, string>>;
};

export function initialsOf(name: string): string {
  const parts = name.replace(/\./g, " ").split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return `${first}${last}`.toUpperCase();
}

export function stampNow(): string {
  const label = new Date().toLocaleString("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return `${label} CT`;
}

function cloneMaps(template: MigrationTemplate): FieldMap[] {
  return template.maps.map((row) => ({ ...row }));
}

function suggestedConn(dbId: string, database: string, host: string): ConnFields {
  const db = DB_TYPES.find((item) => item.id === dbId);
  return { host, port: db?.defaultPort ?? "", database, username: "migrate", password: "lab-migrate" };
}

export function createRun(templateId: string): RunState {
  const template = MIGRATION_TEMPLATES.find((item) => item.id === templateId) ?? MIGRATION_TEMPLATES[0];
  return {
    templateId: template.id,
    step: "types",
    fromDb: "",
    toDb: "",
    fromConn: suggestedConn("oracle", template.system.replace(/\s+/g, "_").toUpperCase(), "north-oracle.lab"),
    toConn: suggestedConn("postgres", "SEQUENCE", "sequence-db.lab"),
    tableId: "",
    maps: cloneMaps(template),
    validated: "idle",
    flags: [],
    migrated: false,
    tui: [],
    dialog: null,
    reasonId: "",
    audit: [],
    fromErrors: {},
    toErrors: {},
  };
}

export function stepIndex(step: EngineStep): number {
  return ENGINE_STEPS.findIndex((item) => item.id === step);
}

export function adjacentStep(step: EngineStep, direction: -1 | 1): EngineStep | null {
  const next = ENGINE_STEPS[stepIndex(step) + direction];
  return next?.id ?? null;
}

export function validatorLines(run: RunState, table: string): string[] {
  const rows = run.maps.filter((row) => row.sourceTable === table);
  return [
    "Murmur validator",
    `Template ${run.templateId} · table ${table}`,
    `Source ${dbLabel(run.fromDb)} ${run.fromConn.host} → ${dbLabel(run.toDb)} ${run.toConn.host}`,
    ...rows.map((row) => `Check ${row.sourceField} → ${destinationName(row) || "unmapped"}`),
    "Compare codes, blanks, and required destination columns",
    "Done",
  ];
}

export function migrationLines(run: RunState, table: string, rows: number): string[] {
  return [
    "Murmur migration",
    `Electronic signature accepted for ${table}`,
    `Reading ${rows.toLocaleString("en-US")} rows from ${dbLabel(run.fromDb)}`,
    `Writing ${dbLabel(run.toDb)} · ${run.toConn.database}`,
    "Row counts match",
    "Migration complete",
  ];
}

const SEED_RECENT: RecentConnection[] = [
  { id: "rc-sunquest", title: "Sunquest · Patients", detail: "Oracle north-oracle.lab → PostgreSQL sequence-db.lab", at: "Nov 18, 2026", iso: "2026-11-18", initials: "MC" },
  { id: "rc-beaker", title: "Epic Beaker · Accessions", detail: "SQL Server clarity.lab → Azure SQL sequence.lab", at: "Nov 12, 2026", iso: "2026-11-12", initials: "AR" },
  { id: "rc-orchard", title: "Orchard · Orders", detail: "MySQL orchard.lab → PostgreSQL sequence-db.lab", at: "Oct 30, 2026", iso: "2026-10-30", initials: "LS" },
];

type Snapshot = { runs: Map<string, RunState>; recent: RecentConnection[] };

let runs = new Map<string, RunState>();
let recent = SEED_RECENT.map((item) => ({ ...item }));
let snapshot: Snapshot = { runs, recent };
const listeners = new Set<() => void>();

function emit() {
  snapshot = { runs: new Map(runs), recent: recent.map((item) => ({ ...item })) };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

export function useMurmurSnapshot() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

const placeholders = new Map<string, RunState>();

export function useRun(templateId: string): RunState {
  const snap = useMurmurSnapshot();
  const found = snap.runs.get(templateId);
  if (found) return found;
  let placeholder = placeholders.get(templateId);
  if (!placeholder) {
    placeholder = createRun(templateId);
    placeholders.set(templateId, placeholder);
  }
  return placeholder;
}

export function ensureRun(templateId: string): RunState {
  const current = runs.get(templateId);
  if (current) return current;
  const created = createRun(templateId);
  runs.set(templateId, created);
  emit();
  return created;
}

function update(templateId: string, patch: Partial<RunState> | ((run: RunState) => RunState)) {
  const current = runs.get(templateId) ?? createRun(templateId);
  const next = typeof patch === "function" ? patch(current) : { ...current, ...patch };
  runs.set(templateId, next);
  emit();
}

export function recordAudit(templateId: string, event: Omit<AuditEvent, "id" | "at"> & { at?: string }) {
  update(templateId, (run) => ({
    ...run,
    audit: [...run.audit, { ...event, id: `audit-${run.audit.length + 1}`, at: event.at ?? stampNow(), meaning: event.meaning }],
  }));
}

export function setStep(templateId: string, step: EngineStep) {
  update(templateId, { step, dialog: null, reasonId: "" });
}

export function chooseDb(templateId: string, side: "from" | "to", dbId: string) {
  update(templateId, (run) => {
    const fromDb = side === "from" ? dbId : run.fromDb;
    const toDb = side === "to" ? dbId : run.toDb;
    const toStillOk = !fromDb || !toDb || dbTarget(fromDb, toDb).enabled;
    const db = DB_TYPES.find((item) => item.id === dbId);
    const connPatch = db ? { port: db.defaultPort } : {};
    return {
      ...run,
      fromDb,
      toDb: toStillOk ? toDb : "",
      fromConn: side === "from" ? { ...run.fromConn, ...connPatch } : run.fromConn,
      toConn: side === "to" ? { ...run.toConn, ...connPatch } : run.toConn,
      validated: "idle",
      migrated: false,
    };
  });
}

export function setConnectionErrors(
  templateId: string,
  fromErrors: Partial<Record<keyof ConnFields, string>>,
  toErrors: Partial<Record<keyof ConnFields, string>>,
) {
  update(templateId, { fromErrors, toErrors });
}

export function setConn(templateId: string, side: "from" | "to", field: keyof ConnFields, value: string) {
  update(templateId, (run) => ({
    ...run,
    [side === "from" ? "fromConn" : "toConn"]: { ...(side === "from" ? run.fromConn : run.toConn), [field]: value },
    [side === "from" ? "fromErrors" : "toErrors"]: {},
    validated: "idle",
    migrated: false,
  }));
}

export function setTable(templateId: string, tableId: string) {
  update(templateId, { tableId, validated: "idle", flags: [], migrated: false });
}

export function setRunField(templateId: string, mapId: string, sequenceField: string) {
  update(templateId, (run) => ({
    ...run,
    validated: "idle",
    migrated: false,
    maps: run.maps.map((row) => (row.id === mapId ? { ...row, sequenceField, review: sequenceField ? row.review : false } : row)),
    flags: [],
  }));
}

export function acceptRunField(templateId: string, mapId: string) {
  update(templateId, (run) => ({
    ...run,
    validated: "idle",
    maps: run.maps.map((row) => (row.id === mapId && row.sequenceField ? { ...row, review: false } : row)),
    flags: [],
  }));
}

export function openDialog(templateId: string, dialog: RunDialog) {
  update(templateId, { dialog });
}

export function closeDialog(templateId: string) {
  update(templateId, { dialog: null });
}

export function showReason(templateId: string, mapId: string) {
  update(templateId, { reasonId: mapId });
}

export function beginTui(templateId: string, first: string) {
  update(templateId, (run) => ({ ...run, validated: run.step === "map" ? "running" : run.validated, tui: [first] }));
}

export function appendTui(templateId: string, line: string) {
  update(templateId, (run) => ({ ...run, tui: [...run.tui, line] }));
}

export function finishValidation(templateId: string, table: string) {
  update(templateId, (run) => {
    const flags = fieldFlags(run.maps, table);
    const red = flags.filter((flag) => flag.level === "red");
    const yellow = flags.filter((flag) => flag.level === "yellow");
    const validated = red.length ? "fail" : yellow.length ? "risk" : "pass";
    const dialog: RunDialog = red.length
      ? { title: "Validation did not succeed", body: red.map((flag) => flag.reason).concat(yellow.map((flag) => flag.reason)).join("\n"), tone: "block" }
      : yellow.length
        ? { title: "Validation complete with risks", body: `Yellow flags can proceed. Nothing is blocking.\n${yellow.map((flag) => flag.reason).join("\n")}`, tone: "warn", continueStep: "migrate" }
        : { title: "Validation complete", body: "Validation complete with no errors or risks.", tone: "ok", continueStep: "migrate" };
    return { ...run, flags, validated, dialog };
  });
}

export function finishMigration(templateId: string, title: string, detail: string, initials: string) {
  const at = stampNow();
  const iso = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
  recent = [{ id: `rc-${Date.now()}`, title, detail, at, iso, initials }, ...recent].slice(0, 8);
  update(templateId, { migrated: true, dialog: { title: "Migration complete", body: `${title} finished. ${detail}`, tone: "ok" } });
}

export function recentConnections(): RecentConnection[] {
  return snapshot.recent;
}

export function templateById(id: string): MigrationTemplate | undefined {
  return MIGRATION_TEMPLATES.find((item) => item.id === id);
}

export { SEQUENCE_FIELDS };
