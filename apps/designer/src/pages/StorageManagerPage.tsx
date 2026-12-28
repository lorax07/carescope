import { useEffect, useMemo, useState } from "react";
import { Filter01 } from "../components/Filter01";
import { conditionFilterIcon, stageFilterIcon } from "../components/sampleFilterIcons";
import { ReceiptFormDialog } from "../components/ReceiptFormDialog";
import { SampleLocationDialog } from "../components/SampleLocationDialog";
import { StorageContentsGrid } from "../components/StorageContentsGrid";
import { ResultWindow } from "../components/ResultWindow";
import { SampleResultButton } from "../components/SampleResultButton";
import { SampleRowMenu } from "../components/SampleRowMenu";
import { sampleColumnClass, sampleTableCell } from "../components/sampleTableCells";
import { filter01Match } from "../filter01";
import { priorityRank, useLabOperations, type SampleColumnId } from "../labOperations";
import { useProfileColumns } from "../profileColumns";
import { custodyEventTime, custodyEvents } from "../sampleCustody";
import { matchesConditionFilter, matchesQuickFilter, type QuickFilter } from "../sampleFilters";
import {
  CONDITION_LABEL,
  moveSampleCustody,
  testNames,
  useSamples,
  type SampleCondition,
  type SampleRecord,
} from "../samples";
import { SectionTabStrip, useSectionTabs } from "../sectionTabs";
import { currentLabId, labIdFromSite, recordsInLabGroup } from "../storageScope";
import {
  STORAGE_LOCATIONS,
  isAwaitingStorage,
  isLocationException,
  locationForSample,
  samplesInLocation,
  storageFill,
  storageKindGroup,
  storagePlacePath,
  storageStatus,
  storageStatusTone,
  type StorageKindGroup,
  type StorageLocation,
  type StorageStatus,
} from "../storageManager";
import { useWorkflowStages } from "../workflowStages";
import { ModuleHeader } from "./ModuleHeader";
import { SampleDetailBody } from "./SampleDetailPage";

const CONDITION_OPTIONS = Object.entries(CONDITION_LABEL) as [SampleCondition, string][];
const KIND_GROUPS: StorageKindGroup[] = ["Ambient storage", "Refrigerators", "Freezers", "Archive", "Hold", "Rooms"];
const DETAIL_TABS = ["Contents", "Capacity", "Movement History", "Related Samples"] as const;

type PlaceRow = StorageLocation & {
  occupied: number;
  status: StorageStatus;
};

type DetailTab = (typeof DETAIL_TABS)[number];
type ListFocus = "all" | "awaiting" | "exceptions";
type StorageKpiIconName = "stored" | "capacity" | "awaiting" | "exceptions";

function StorageKpiIcon({ name }: { name: StorageKpiIconName }) {
  const common = {
    viewBox: "0 0 24 24",
    width: 24,
    height: 24,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (name === "stored") {
    return (
      <svg {...common}>
        <rect x="4.5" y="4" width="15" height="16" rx="1.6" />
        <path d="M4.5 9.2h15M4.5 14.4h15" />
        <path d="M8 6.6h2.2M8 11.8h2.2M8 17h2.2" />
      </svg>
    );
  }
  if (name === "capacity") {
    return (
      <svg {...common}>
        <path d="M5 19V10.5" />
        <path d="M12 19V5" />
        <path d="M19 19v-6.5" />
      </svg>
    );
  }
  if (name === "awaiting") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4.2l2.7 1.6" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 4.4 20.6 19.2H3.4L12 4.4Z" />
      <path d="M12 10.1v4" />
      <path d="M12 16.7h.01" />
    </svg>
  );
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort();
}

function placesForLab(labId: string): StorageLocation[] {
  if (!labId) return STORAGE_LOCATIONS;
  return STORAGE_LOCATIONS.filter((location) => labIdFromSite(location.site) === labId);
}

export function storagePlaceRows(samples: SampleRecord[], labId = currentLabId()): PlaceRow[] {
  const scoped = recordsInLabGroup(samples, labId);
  return placesForLab(labId).map((location) => {
    const occupied = samplesInLocation(scoped, location).length;
    return { ...location, occupied, status: storageStatus(location, occupied) };
  });
}

export function moveSamplesToPlace(allSamples: SampleRecord[], moving: SampleRecord[], destination: StorageLocation): string | null {
  if (moving.length === 0) return "Select at least one sample.";
  const sites = unique(moving.map((sample) => sample.site));
  if (sites.length !== 1 || sites[0] !== destination.site) return "Move samples within the same laboratory.";
  const incoming = moving.filter((sample) => locationForSample(sample)?.id !== destination.id);
  const occupied = samplesInLocation(allSamples, destination).length;
  if (occupied + incoming.length > destination.capacity) return `${destination.name} does not have room for those samples.`;
  for (const sample of incoming) moveSampleCustody(sample.accessionId, destination.name);
  return null;
}

function groupId(site: string, group: StorageKindGroup): string {
  return `${site}::${group}`;
}

function treeBranchIds(places: PlaceRow[]): string[] {
  return unique(places.map((place) => place.site)).flatMap((site) => [site, ...KIND_GROUPS.map((group) => groupId(site, group))]);
}

function collapsedExcept(places: PlaceRow[], place: PlaceRow | null): Set<string> {
  const ids = new Set(treeBranchIds(places));
  if (place) {
    ids.delete(place.site);
    ids.delete(groupId(place.site, storageKindGroup(place.kind)));
  }
  return ids;
}

function barcodeBars(value: string): number[] {
  return [...value].flatMap((char, index) => {
    const code = char.charCodeAt(0) + index;
    return [1 + (code % 3), 1 + ((code >> 2) % 2), 2 + (code % 2)];
  });
}

export function StorageManagerPage() {
  const { menu, columns, priorities } = useLabOperations();
  const { visible, moveColumn } = useProfileColumns(columns);
  const stages = useWorkflowStages();
  const sectionTabs = useSectionTabs();
  const labId = currentLabId();
  const samples = recordsInLabGroup(useSamples(), labId);
  const title = menu.find((item) => item.view === "storage")?.label || "Storage Manager";
  const places = useMemo(() => storagePlaceRows(samples, labId), [samples, labId]);
  const [selectedPlace, setSelectedPlace] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => {
    const opening = places.find((place) => place.occupied > 0) ?? places[0] ?? null;
    return collapsedExcept(places, opening);
  });
  const [locationQuery, setLocationQuery] = useState("");
  const [detailTab, setDetailTab] = useState<DetailTab>("Contents");
  const [listFocus, setListFocus] = useState<ListFocus>("all");
  const [statusFilters, setStatusFilters] = useState<QuickFilter[]>([]);
  const [conditionFilters, setConditionFilters] = useState<SampleCondition[]>([]);
  const [locationFilters, setLocationFilters] = useState<string[]>([]);
  const [testFilters, setTestFilters] = useState<string[]>([]);
  const [clientFilters, setClientFilters] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [openSample, setOpenSample] = useState<SampleRecord | null>(null);
  const [receiptSample, setReceiptSample] = useState<SampleRecord | null>(null);
  const [locationSample, setLocationSample] = useState<SampleRecord | null>(null);
  const [resultSample, setResultSample] = useState<SampleRecord | null>(null);
  const [moveOpen, setMoveOpen] = useState(false);
  const [destinationId, setDestinationId] = useState("");
  const [moveError, setMoveError] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [scanValue, setScanValue] = useState("");
  const [scanError, setScanError] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [focusSampleId, setFocusSampleId] = useState<string | null>(null);

  const selected = places.find((place) => place.id === selectedPlace) ?? places.find((place) => place.occupied > 0) ?? places[0] ?? null;
  const occupied = places.reduce((sum, place) => sum + place.occupied, 0);
  const capacity = places.reduce((sum, place) => sum + place.capacity, 0);
  const capacityFill = storageFill(occupied, capacity);
  const awaiting = samples.filter(isAwaitingStorage);
  const exceptions = samples.filter((sample) => isLocationException(sample));
  const sites = unique(places.map((place) => place.site));

  useEffect(() => {
    const tree = document.querySelector<HTMLElement>(".storage-tree");
    const node = tree?.querySelector<HTMLElement>(".storage-tree-node.is-place.is-on");
    if (!tree || !node) return;
    const treeBox = tree.getBoundingClientRect();
    const nodeBox = node.getBoundingClientRect();
    if (nodeBox.top < treeBox.top) tree.scrollTop -= treeBox.top - nodeBox.top;
    else if (nodeBox.bottom > treeBox.bottom) tree.scrollTop += nodeBox.bottom - treeBox.bottom;
  }, [selected?.id, locationQuery]);

  const treeQuery = locationQuery.trim().toLowerCase();

  const visiblePlaces = places.filter((place) => {
    if (!treeQuery) return true;
    return `${place.name} ${place.kind} ${place.site} ${place.temperature} ${storageKindGroup(place.kind)}`.toLowerCase().includes(treeQuery);
  });

  const placeSamples = selected ? samplesInLocation(samples, selected) : samples;
  const relatedSamples = selected
    ? samples.filter((sample) => {
        if (locationForSample(sample)?.id === selected.id) return false;
        return placeSamples.some((row) => row.client === sample.client || row.orderId === sample.orderId);
      })
    : [];
  const historyRows = placeSamples.flatMap((sample) =>
    custodyEvents(sample).map((event) => ({
      id: `${sample.accessionId}-${event.title}-${event.at ?? event.minutes}-${event.detail}`,
      accessionId: sample.accessionId,
      title: event.title,
      detail: event.detail,
      actor: event.actor,
      at: custodyEventTime(sample, event),
    })),
  ).sort((a, b) => b.at.localeCompare(a.at));

  const sourceSamples = listFocus === "awaiting" || listFocus === "exceptions"
    ? samples
    : detailTab === "Related Samples"
      ? relatedSamples
      : placeSamples;
  const focusedSamples = sourceSamples.filter((sample) => {
    if (listFocus === "awaiting") return isAwaitingStorage(sample);
    if (listFocus === "exceptions") return isLocationException(sample);
    return true;
  });
  const testOptions = unique(focusedSamples.flatMap(testNames));
  const clientOptions = unique(focusedSamples.map((sample) => sample.client));
  const locationOptions = unique(focusedSamples.map((sample) => sample.custody));
  const rows = focusedSamples
    .filter((sample) => statusFilters.length === 0 || statusFilters.some((item) => matchesQuickFilter(sample, item)))
    .filter((sample) => matchesConditionFilter(sample, conditionFilters))
    .filter((sample) => testFilters.length === 0 || testFilters.some((test) => testNames(sample).includes(test)))
    .filter((sample) => clientFilters.length === 0 || clientFilters.includes(sample.client))
    .filter((sample) => locationFilters.length === 0 || locationFilters.includes(sample.custody))
    .filter((sample) => filter01Match(`${Object.values(sample).join(" ")} ${locationForSample(sample)?.name ?? ""}`, query))
    .sort((a, b) => priorityRank(a.priority, priorities) - priorityRank(b.priority, priorities));
  const selectedSamples = samples.filter((sample) => checked.has(sample.accessionId));
  const allListedChecked = rows.length > 0 && rows.every((sample) => checked.has(sample.accessionId));
  const destinationChoices = places.filter((place) => {
    if (selectedSamples.length === 0) return place.status !== "Full";
    return selectedSamples.every((sample) => sample.site === place.site) && place.status !== "Full";
  });
  const selectedFill = selected ? storageFill(selected.occupied, selected.capacity) : 0;

  function toggleChecked(id: string) {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleMany(ids: string[], on: boolean) {
    setChecked((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function toggleCollapsed(id: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function revealPlace(place: PlaceRow | undefined) {
    if (!place) return;
    setCollapsed((current) => {
      const next = new Set(current);
      next.delete(place.site);
      next.delete(groupId(place.site, storageKindGroup(place.kind)));
      return next;
    });
  }

  function collapseAll() {
    setCollapsed(new Set(treeBranchIds(places)));
  }

  function expandAll() {
    setCollapsed(new Set());
  }

  function choosePlace(id: string) {
    setSelectedPlace(id);
    revealPlace(places.find((place) => place.id === id));
    setDetailTab("Contents");
    setListFocus("all");
    setQuery("");
    setFocusSampleId(null);
  }

  function openMove() {
    setMoveError("");
    setDestinationId(destinationChoices[0]?.id ?? "");
    setMoveOpen(true);
  }

  function confirmMove() {
    const destination = places.find((place) => place.id === destinationId);
    if (!destination) {
      setMoveError("Choose a storage place.");
      return;
    }
    const error = moveSamplesToPlace(samples, selectedSamples, destination);
    if (error) {
      setMoveError(error);
      return;
    }
    setChecked(new Set());
    setSelectedPlace(destination.id);
    setMoveOpen(false);
  }

  function applyScan() {
    const needle = scanValue.trim().toUpperCase();
    const sample = samples.find((row) => row.accessionId.toUpperCase() === needle);
    if (!sample) {
      setScanError("No sample matches that barcode.");
      return;
    }
    const place = locationForSample(sample);
    if (place) choosePlace(place.id);
    setFocusSampleId(sample.accessionId);
    setScanOpen(false);
    setScanValue("");
    setScanError("");
    setOpenSample(sample);
  }

  return (
    <div className="lims-page storage-page">
      <ModuleHeader
        title={title}
        name="storage"
        subtitle="Find, manage, and move samples across storage locations."
        action={
          <div className="lims-page-actions">
            <button type="button" className="btn" onClick={() => { setScanError(""); setScanOpen(true); }}>
              Scan barcode
            </button>
            <button type="button" className="btn btn-primary" disabled={selectedSamples.length === 0} onClick={openMove}>
              Move sample
            </button>
          </div>
        }
      />
      <SectionTabStrip mainLabel={title} />

      <div className="lims-kpi-row storage-kpis">
        <button type="button" className={`lims-kpi storage-kpi is-stored${listFocus === "all" ? " is-on" : ""}`} onClick={() => { setListFocus("all"); setDetailTab("Contents"); setQuery(""); }}>
          <i className="storage-kpi-icon" aria-hidden="true"><StorageKpiIcon name="stored" /></i>
          <span>Stored samples</span>
          <strong>{samples.length}</strong>
          <small>Samples sitting in a storage place</small>
        </button>
        <button type="button" className="lims-kpi storage-kpi is-capacity" onClick={() => setDetailTab("Capacity")}>
          <i className="storage-kpi-icon" aria-hidden="true"><StorageKpiIcon name="capacity" /></i>
          <span>Storage capacity</span>
          <strong>{capacityFill}%</strong>
          <small>{occupied} of {capacity} places filled</small>
        </button>
        <button type="button" className={`lims-kpi storage-kpi is-awaiting${listFocus === "awaiting" ? " is-on" : ""}`} onClick={() => {
          const intake = places.find((place) => place.name === "Intake rack A");
          if (intake) {
            setSelectedPlace(intake.id);
            revealPlace(intake);
          }
          setListFocus("awaiting");
          setDetailTab("Contents");
          setQuery("");
        }}>
          <i className="storage-kpi-icon" aria-hidden="true"><StorageKpiIcon name="awaiting" /></i>
          <span>Awaiting storage</span>
          <strong>{awaiting.length}</strong>
          <small>Received samples still at intake</small>
        </button>
        <button type="button" className={`lims-kpi storage-kpi is-exceptions${listFocus === "exceptions" ? " is-on" : ""}`} onClick={() => {
          setListFocus("exceptions");
          setDetailTab("Contents");
          setQuery("");
        }}>
          <i className="storage-kpi-icon" aria-hidden="true"><StorageKpiIcon name="exceptions" /></i>
          <span>Location exceptions</span>
          <strong>{exceptions.length}</strong>
          <small>Hold, problem, or unmatched places</small>
        </button>
      </div>

      <div className="storage-board">
        <section className="lims-panel storage-tree-panel" aria-label="Storage locations">
          <div className="lims-panel-head">
            <h2>Storage locations</h2>
            <div className="storage-tree-actions">
              <button type="button" className="storage-text-btn" onClick={expandAll}>
                Expand all
              </button>
              <button type="button" className="storage-text-btn" onClick={collapseAll}>
                Collapse all
              </button>
            </div>
          </div>
          <label className="storage-tree-search">
            <span className="sr-only">Search locations</span>
            <input
              value={locationQuery}
              placeholder="Search locations..."
              onChange={(event) => setLocationQuery(event.target.value)}
            />
          </label>
          <div className="storage-tree" role="tree" aria-label="Storage location tree">
            {sites.map((site) => {
              const sitePlaces = visiblePlaces.filter((place) => place.site === site);
              if (sitePlaces.length === 0) return null;
              const siteOpen = treeQuery ? true : !collapsed.has(site);
              const siteOccupied = sitePlaces.reduce((sum, place) => sum + place.occupied, 0);
              const siteCapacity = sitePlaces.reduce((sum, place) => sum + place.capacity, 0);
              return (
                <div key={site} className="storage-tree-site">
                  <button
                    type="button"
                    role="treeitem"
                    className="storage-tree-node is-site"
                    aria-expanded={siteOpen}
                    onClick={() => toggleCollapsed(site)}
                  >
                    <span className="storage-tree-caret" aria-hidden="true">{siteOpen ? "▾" : "▸"}</span>
                    <span>{site}</span>
                    <small>{storageFill(siteOccupied, siteCapacity)}%</small>
                  </button>
                  {siteOpen
                    ? KIND_GROUPS.map((group) => {
                        const groupPlaces = sitePlaces.filter((place) => storageKindGroup(place.kind) === group);
                        if (groupPlaces.length === 0) return null;
                        const id = groupId(site, group);
                        const groupOpen = treeQuery ? true : !collapsed.has(id);
                        const groupOccupied = groupPlaces.reduce((sum, place) => sum + place.occupied, 0);
                        const groupCapacity = groupPlaces.reduce((sum, place) => sum + place.capacity, 0);
                        return (
                          <div key={id} className="storage-tree-group">
                            <button
                              type="button"
                              role="treeitem"
                              className="storage-tree-node is-group"
                              aria-expanded={groupOpen}
                              onClick={() => toggleCollapsed(id)}
                            >
                              <span className="storage-tree-caret" aria-hidden="true">{groupOpen ? "▾" : "▸"}</span>
                              <span>{group}</span>
                              <small>{storageFill(groupOccupied, groupCapacity)}%</small>
                            </button>
                            {groupOpen
                              ? groupPlaces.map((place) => {
                                  const fill = storageFill(place.occupied, place.capacity);
                                  const on = selected?.id === place.id;
                                  return (
                                    <button
                                      key={place.id}
                                      type="button"
                                      role="treeitem"
                                      aria-selected={on}
                                      className={`storage-tree-node is-place${on ? " is-on" : ""}`}
                                      onClick={() => choosePlace(place.id)}
                                    >
                                      <span className="storage-tree-place">
                                        <span>{place.name}</span>
                                        <em>{place.kind} · {place.temperature}</em>
                                      </span>
                                      <small>{fill}%</small>
                                    </button>
                                  );
                                })
                              : null}
                          </div>
                        );
                      })
                    : null}
                </div>
              );
            })}
            {visiblePlaces.length === 0 ? (
              <p className="storage-tree-empty">{places.length === 0 ? "No storage places on this lab." : "No storage places match this search."}</p>
            ) : null}
          </div>
        </section>

        <section className="lims-panel storage-detail-panel" aria-label={selected ? selected.name : "Storage place"}>
          {selected ? (
            <>
              <div className="storage-detail-head">
                <div>
                  <p className="storage-detail-path">{storagePlacePath(selected)}</p>
                  <p className="storage-detail-meta">
                    <span className={`migration-pill is-${storageStatusTone(selected.status)}`}>{selected.status}</span>
                    <span>{selected.temperature}</span>
                    <span>{selectedFill}% occupied · {selected.capacity - selected.occupied} free positions</span>
                  </p>
                </div>
                <div className="storage-detail-actions">
                  <button type="button" className="btn" onClick={() => setDetailsOpen(true)}>
                    View location details
                  </button>
                  <button type="button" className="btn" onClick={() => setBarcodeOpen(true)}>
                    Print location barcode
                  </button>
                </div>
              </div>
              <div className="subtab01 storage-detail-tabs" role="tablist" aria-label="Storage place">
                {DETAIL_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={detailTab === tab}
                    className={detailTab === tab ? "is-on" : undefined}
                    onClick={() => setDetailTab(tab)}
                  >
                    {tab}
                    {tab === "Contents" ? ` (${placeSamples.length})` : ""}
                    {tab === "Related Samples" ? ` (${relatedSamples.length})` : ""}
                  </button>
                ))}
              </div>
              <div className="storage-capacity-bar" aria-label={`${selectedFill}% occupied`}>
                <i aria-hidden="true"><b style={{ width: `${selectedFill}%` }} /></i>
                <span>{selectedFill}%</span>
              </div>

              {detailTab === "Capacity" ? (
                <div className="storage-capacity-grid">
                  <div>
                    <span>Type</span>
                    <strong>{selected.kind}</strong>
                  </div>
                  <div>
                    <span>Temperature</span>
                    <strong>{selected.temperature}</strong>
                  </div>
                  <div>
                    <span>Occupied</span>
                    <strong>{selected.occupied} / {selected.capacity}</strong>
                  </div>
                  <div>
                    <span>Free positions</span>
                    <strong>{Math.max(0, selected.capacity - selected.occupied)}</strong>
                  </div>
                  <div>
                    <span>Site</span>
                    <strong>{selected.site}</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong>{selected.status}</strong>
                  </div>
                </div>
              ) : null}

              {detailTab === "Movement History" ? (
                <ol className="storage-history">
                  {historyRows.length === 0 ? <li className="storage-tree-empty">No movement recorded for this place.</li> : null}
                  {historyRows.map((event) => (
                    <li key={event.id}>
                      <b>{event.accessionId}</b>
                      <span>{event.title}</span>
                      <p>{event.detail}</p>
                      <small>{event.at} · {event.actor}</small>
                    </li>
                  ))}
                </ol>
              ) : null}

              {detailTab === "Contents" && listFocus === "all" && selected ? (
                <StorageContentsGrid
                  place={selected}
                  samples={placeSamples}
                  query={query}
                  checked={checked}
                  focusSampleId={focusSampleId}
                  onQuery={setQuery}
                  onToggle={toggleChecked}
                  onOpenSample={setOpenSample}
                />
              ) : null}

              {detailTab === "Related Samples" || (detailTab === "Contents" && listFocus !== "all") ? (
                <div className="storage-contents">
                  {listFocus !== "all" ? (
                    <p className="storage-list-focus">
                      {listFocus === "awaiting" ? "Awaiting storage" : "Location exceptions"}
                    </p>
                  ) : null}
                  <Filter01
                    label="Samples"
                    placeholder="Search by sample ID, test, or patient..."
                    scope="lab-operations-storage"
                    options={[
                      ...testOptions.map((name) => ({ id: `test:${name}`, label: name, category: "Tests" })),
                      ...clientOptions.map((name) => ({ id: `client:${name}`, label: name, category: "Clients" })),
                      ...stages.map((stage) => ({ id: `status:stage:${stage.id}`, label: stage.label, category: "Status", icon: stageFilterIcon(stage) })),
                      ...CONDITION_OPTIONS.map(([id, name]) => ({ id: `condition:${id}`, label: name, category: "Condition", icon: conditionFilterIcon(id) })),
                      ...locationOptions.map((name) => ({ id: `location:${name}`, label: name, category: "Locations" })),
                    ]}
                    selected={[
                      ...testFilters.map((name) => `test:${name}`),
                      ...clientFilters.map((name) => `client:${name}`),
                      ...statusFilters.map((id) => `status:${id}`),
                      ...conditionFilters.map((id) => `condition:${id}`),
                      ...locationFilters.map((name) => `location:${name}`),
                    ]}
                    onChange={(ids) => {
                      setTestFilters(ids.filter((id) => id.startsWith("test:")).map((id) => id.slice(5)));
                      setClientFilters(ids.filter((id) => id.startsWith("client:")).map((id) => id.slice(7)));
                      setStatusFilters(ids.filter((id) => id.startsWith("status:")).map((id) => id.slice(7) as QuickFilter));
                      setConditionFilters(ids.filter((id) => id.startsWith("condition:")).map((id) => id.slice(10) as SampleCondition));
                      setLocationFilters(ids.filter((id) => id.startsWith("location:")).map((id) => id.slice(9)));
                    }}
                    query={query}
                    onQuery={setQuery}
                  />
                  <div className="lims-table-wrap">
                    <table className="lims-table">
                      <thead>
                        <tr>
                          <th className="lims-check">
                            <input
                              type="checkbox"
                              aria-label="Select all samples"
                              checked={allListedChecked}
                              onChange={() => toggleMany(rows.map((sample) => sample.accessionId), !allListedChecked)}
                            />
                          </th>
                          {visible.map((column) => (
                            <th
                              key={column.id}
                              className={sampleColumnClass(column.id)}
                              draggable
                              title="Drag to rearrange columns for your profile"
                              onDragStart={(event) => {
                                event.dataTransfer.setData("text/column-id", column.id);
                                event.dataTransfer.effectAllowed = "move";
                              }}
                              onDragOver={(event) => event.preventDefault()}
                              onDrop={(event) => {
                                event.preventDefault();
                                const from = event.dataTransfer.getData("text/column-id") as SampleColumnId;
                                if (from) moveColumn(from, column.id);
                              }}
                            >
                              {column.label}
                            </th>
                          ))}
                          <th>Result</th>
                          <th className="sample-row-menu-head"><span className="sr-only">Row actions</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.length === 0 ? (
                          <tr>
                            <td className="lims-empty" colSpan={(visible.length || 1) + 3}>
                              {listFocus === "awaiting"
                                ? "No samples are awaiting storage."
                                : listFocus === "exceptions"
                                  ? "No location exceptions on this lab."
                                  : detailTab === "Related Samples"
                                    ? "No related samples sit outside this place."
                                    : "No samples sit in this place."}
                            </td>
                          </tr>
                        ) : (
                          rows.map((sample) => (
                            <tr key={sample.accessionId} className={checked.has(sample.accessionId) ? "is-selected" : undefined}>
                              <td className="lims-check">
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${sample.accessionId}`}
                                  checked={checked.has(sample.accessionId)}
                                  onChange={() => toggleChecked(sample.accessionId)}
                                />
                              </td>
                              {visible.map((column) => (
                                <td key={column.id} className={sampleColumnClass(column.id)}>
                                  {sampleTableCell(sample, column.id, sample.status, setOpenSample, setReceiptSample, "home", stages)}
                                </td>
                              ))}
                              <td>
                                <SampleResultButton sample={sample} onOpen={setResultSample} />
                              </td>
                              <td>
                                <SampleRowMenu
                                  sample={sample}
                                  onOpen={setOpenSample}
                                  onReceipt={setReceiptSample}
                                  onLocation={setLocationSample}
                                  onResults={setResultSample}
                                />
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <p className="storage-tree-empty">No storage places on this lab.</p>
          )}
        </section>
      </div>

      {moveOpen ? (
        <div className="lims-modal-backdrop" role="presentation" onClick={() => setMoveOpen(false)}>
          <div className="lims-modal" role="dialog" aria-modal="true" aria-labelledby="storage-move-title" onClick={(event) => event.stopPropagation()}>
            <div className="lims-dialog-bar">
              <h2 id="storage-move-title">Move sample</h2>
            </div>
            <p className="storage-move-copy">
              {selectedSamples.map((sample) => sample.accessionId).join(", ")}
            </p>
            <label className="storage-move-field">
              Destination
              <select value={destinationId} onChange={(event) => setDestinationId(event.target.value)}>
                {destinationChoices.map((place) => (
                  <option key={place.id} value={place.id}>
                    {place.name} · {place.site} · {place.occupied} / {place.capacity}
                  </option>
                ))}
              </select>
            </label>
            {moveError ? <p className="storage-move-error">{moveError}</p> : null}
            <div className="lims-modal-actions">
              <button type="button" className="btn" onClick={() => setMoveOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" disabled={!destinationId} onClick={confirmMove}>
                Move samples
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {scanOpen ? (
        <div className="lims-modal-backdrop" role="presentation" onClick={() => setScanOpen(false)}>
          <div className="lims-modal" role="dialog" aria-modal="true" aria-labelledby="storage-scan-title" onClick={(event) => event.stopPropagation()}>
            <div className="lims-dialog-bar">
              <h2 id="storage-scan-title">Scan barcode</h2>
              <button type="button" className="btn" onClick={() => setScanOpen(false)}>Close</button>
            </div>
            <label className="storage-move-field">
              Sample ID
              <input
                value={scanValue}
                placeholder="SCP-20491"
                onChange={(event) => setScanValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") applyScan();
                }}
              />
            </label>
            {scanError ? <p className="storage-move-error">{scanError}</p> : null}
            <div className="lims-modal-actions">
              <button type="button" className="btn" onClick={() => setScanOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={applyScan}>Find sample</button>
            </div>
          </div>
        </div>
      ) : null}

      {detailsOpen && selected ? (
        <div className="lims-modal-backdrop" role="presentation" onClick={() => setDetailsOpen(false)}>
          <div className="lims-modal" role="dialog" aria-modal="true" aria-labelledby="storage-details-title" onClick={(event) => event.stopPropagation()}>
            <div className="lims-dialog-bar">
              <h2 id="storage-details-title">{selected.name}</h2>
              <button type="button" className="btn" onClick={() => setDetailsOpen(false)}>Close</button>
            </div>
            <div className="storage-capacity-grid">
              <div><span>Path</span><strong>{storagePlacePath(selected)}</strong></div>
              <div><span>Type</span><strong>{selected.kind}</strong></div>
              <div><span>Temperature</span><strong>{selected.temperature}</strong></div>
              <div><span>Occupied</span><strong>{selected.occupied} / {selected.capacity}</strong></div>
              <div><span>Site</span><strong>{selected.site}</strong></div>
              <div><span>Status</span><strong>{selected.status}</strong></div>
            </div>
          </div>
        </div>
      ) : null}

      {barcodeOpen && selected ? (
        <div className="lims-modal-backdrop" role="presentation" onClick={() => setBarcodeOpen(false)}>
          <div className="lims-modal" role="dialog" aria-modal="true" aria-labelledby="storage-barcode-title" onClick={(event) => event.stopPropagation()}>
            <div className="lims-dialog-bar">
              <h2 id="storage-barcode-title">Location barcode</h2>
              <button type="button" className="btn" onClick={() => setBarcodeOpen(false)}>Close</button>
            </div>
            <div className="storage-barcode">
              <div className="storage-barcode-bars" aria-hidden="true">
                {barcodeBars(selected.id).map((width, index) => (
                  <i key={`${selected.id}-${index}`} style={{ width: `${width}px` }} />
                ))}
              </div>
              <b>{selected.name}</b>
              <span>{storagePlacePath(selected)}</span>
            </div>
          </div>
        </div>
      ) : null}

      {receiptSample ? <ReceiptFormDialog sample={receiptSample} onClose={() => setReceiptSample(null)} /> : null}
      {locationSample ? <SampleLocationDialog sample={locationSample} onClose={() => setLocationSample(null)} /> : null}
      {openSample ? (
        <div className="lims-modal-backdrop" role="presentation" onClick={() => setOpenSample(null)}>
          <div className="lims-modal lims-modal-wide" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <div className="lims-dialog-bar">
              <h2>Sample Details</h2>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  sectionTabs.pin({ kind: "sample", recordId: openSample.accessionId, title: openSample.accessionId });
                  setOpenSample(null);
                }}
              >
                Tab screen
              </button>
              <button type="button" className="btn" onClick={() => setOpenSample(null)}>
                Close
              </button>
            </div>
            <SampleDetailBody sample={openSample} showBack={false} showTitle={false} />
          </div>
        </div>
      ) : null}
      {resultSample ? (
        <ResultWindow samples={[resultSample]} authorize={false} onAuthorize={() => setResultSample(null)} onClose={() => setResultSample(null)} />
      ) : null}
    </div>
  );
}
