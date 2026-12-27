import { useMemo, useState } from "react";
import { Filter01, type Filter01Option } from "../components/Filter01";
import { InstrumentDetailsDialog } from "../components/InstrumentDetailsDialog";
import { filter01Match } from "../filter01";
import { SectionTabStrip } from "../sectionTabs";
import { currentLabId, recordsInLabGroup } from "../storageScope";
import { INSTRUMENT_CATALOG, type ConnectedInstrument } from "./connect/connectModel";
import { useConnect } from "./connect/connectStore";
import { ModuleHeader } from "./ModuleHeader";

export type OpsInstrumentRow = {
  id: string;
  label: string;
  name: string;
  type: string;
  maker: string;
  protocol: string;
  site: string;
  status: ConnectedInstrument["status"];
};

/** Connected instruments for the lab the user is in, with the catalog name and class. */
export function opsInstrumentRows(instruments: ConnectedInstrument[]): OpsInstrumentRow[] {
  return instruments.map((item) => {
    const catalog = INSTRUMENT_CATALOG.find((entry) => entry.id === item.catalogId);
    return {
      id: item.id,
      label: catalog?.label ?? "",
      name: item.name,
      type: catalog?.instrumentType ?? "",
      maker: catalog?.maker ?? "",
      protocol: item.protocol,
      site: item.site,
      status: item.status,
    };
  });
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

function filterOptions(rows: OpsInstrumentRow[]): Filter01Option[] {
  return [
    ...unique(rows.map((row) => row.label)).map((label) => ({ id: `label:${label}`, label, category: "Label/Name" })),
    ...unique(rows.map((row) => row.type)).map((label) => ({ id: `type:${label}`, label, category: "Instrument type" })),
    ...unique(rows.map((row) => row.maker)).map((label) => ({ id: `maker:${label}`, label, category: "Manufacturer" })),
    ...unique(rows.map((row) => row.site)).map((label) => ({ id: `site:${label}`, label, category: "Site" })),
    ...unique(rows.map((row) => row.status)).map((label) => ({ id: `status:${label}`, label, category: "Status" })),
  ];
}

function matches(row: OpsInstrumentRow, filters: string[], query: string): boolean {
  const picked = (prefix: string) => filters.filter((id) => id.startsWith(prefix)).map((id) => id.slice(prefix.length));
  const labels = picked("label:");
  const types = picked("type:");
  const makers = picked("maker:");
  const sites = picked("site:");
  const statuses = picked("status:");
  if (labels.length && !labels.includes(row.label)) return false;
  if (types.length && !types.includes(row.type)) return false;
  if (makers.length && !makers.includes(row.maker)) return false;
  if (sites.length && !sites.includes(row.site)) return false;
  if (statuses.length && !statuses.includes(row.status)) return false;
  const searches = [query, ...picked("search:")].map((item) => item.trim()).filter(Boolean);
  const text = `${row.label} ${row.name} ${row.type} ${row.maker} ${row.protocol} ${row.site} ${row.status}`;
  return searches.every((search) => filter01Match(text, search));
}

export function OpsInstrumentsPage() {
  const state = useConnect();
  const labId = currentLabId();
  const [filters, setFilters] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [openInstrument, setOpenInstrument] = useState<OpsInstrumentRow | null>(null);
  const source = useMemo(() => opsInstrumentRows(recordsInLabGroup(state.instruments, labId)), [labId, state.instruments]);
  const options = useMemo(() => filterOptions(source), [source]);
  const rows = useMemo(() => source.filter((row) => matches(row, filters, query)), [source, filters, query]);

  return (
    <div className="lims-page">
      <ModuleHeader
        title="Instruments"
        name="instruments"
        subtitle="Instruments on this lab."
        sheet={
          <div className="tab01" role="tablist" aria-label="Instruments">
            <button type="button" role="tab" aria-selected className="is-on">
              Connected instruments
            </button>
          </div>
        }
      />
      <SectionTabStrip mainLabel="Connected instruments" />
      <Filter01
        label="Instruments"
        placeholder="Search instruments..."
        scope="lab-operations-instruments"
        options={options}
        selected={filters}
        onChange={setFilters}
        query={query}
        onQuery={setQuery}
      />
      <section className="lims-panel" aria-label="Instruments">
        <div className="lims-table-wrap">
          <table className="lims-table">
            <thead>
              <tr>
                <th>Label/Name</th>
                <th>Instrument</th>
                <th>Instrument type</th>
                <th>Manufacturer</th>
                <th>Protocol</th>
                <th>Site</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.label}</td>
                  <td>
                    <button type="button" className="lims-linkish" onClick={() => setOpenInstrument(row)}>
                      {row.name}
                    </button>
                  </td>
                  <td>{row.type}</td>
                  <td>{row.maker}</td>
                  <td>{row.protocol}</td>
                  <td>{row.site}</td>
                  <td>
                    <span className={`migration-pill is-${row.status === "Online" ? "ok" : "wait"}`}>{row.status}</span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7}>{source.length === 0 ? "No instruments on this lab." : "No instruments match this filter."}</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
      {openInstrument ? (
        <InstrumentDetailsDialog recordId={openInstrument.id} title={openInstrument.name} onClose={() => setOpenInstrument(null)} />
      ) : null}
    </div>
  );
}
