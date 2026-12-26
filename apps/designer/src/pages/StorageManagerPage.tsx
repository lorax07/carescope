import { useMemo, useState } from "react";
import { Filter01 } from "../components/Filter01";
import { conditionFilterIcon, stageFilterIcon } from "../components/sampleFilterIcons";
import { ReceiptFormDialog } from "../components/ReceiptFormDialog";
import { SampleLocationDialog } from "../components/SampleLocationDialog";
import { ResultWindow } from "../components/ResultWindow";
import { SampleResultButton } from "../components/SampleResultButton";
import { SampleRowMenu } from "../components/SampleRowMenu";
import { sampleColumnClass, sampleTableCell } from "../components/sampleTableCells";
import { filter01Match } from "../filter01";
import { priorityRank, useLabOperations, type SampleColumnId } from "../labOperations";
import { useProfileColumns } from "../profileColumns";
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
  locationForSample,
  samplesInLocation,
  storageStatus,
  storageStatusTone,
  type StorageLocation,
  type StorageStatus,
} from "../storageManager";
import { useWorkflowStages } from "../workflowStages";
import { ModuleHeader } from "./ModuleHeader";
import { SampleDetailBody } from "./SampleDetailPage";

const CONDITION_OPTIONS = Object.entries(CONDITION_LABEL) as [SampleCondition, string][];
const STATUS_FILTERS: Array<"All" | StorageStatus> = ["All", "Available", "Near full", "Full", "Hold"];

type PlaceRow = StorageLocation & {
  occupied: number;
  status: StorageStatus;
};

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

export function StorageManagerPage() {
  const { menu, columns, priorities } = useLabOperations();
  const { visible, moveColumn } = useProfileColumns(columns);
  const stages = useWorkflowStages();
  const sectionTabs = useSectionTabs();
  const labId = currentLabId();
  const samples = recordsInLabGroup(useSamples(), labId);
  const title = menu.find((item) => item.view === "storage")?.label || "Storage Manager";
  const places = useMemo(() => storagePlaceRows(samples, labId), [samples, labId]);
  const [placeStatus, setPlaceStatus] = useState<"All" | StorageStatus>("All");
  const [selectedPlace, setSelectedPlace] = useState<string | null>(null);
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

  const visiblePlaces = places.filter((place) => placeStatus === "All" || place.status === placeStatus);
  const selected = places.find((place) => place.id === selectedPlace) ?? null;
  const placeSamples = selected ? samplesInLocation(samples, selected) : samples;
  const testOptions = unique(placeSamples.flatMap(testNames));
  const clientOptions = unique(placeSamples.map((sample) => sample.client));
  const locationOptions = unique(placeSamples.map((sample) => sample.custody));
  const rows = placeSamples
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

  return (
    <div className="lims-page">
      <ModuleHeader
        title={title}
        name="storage"
        subtitle="See where samples sit, how full each place is, and move them to another location."
        action={
          <div className="lims-page-actions">
            <button type="button" className="btn btn-primary" disabled={selectedSamples.length === 0} onClick={openMove}>
              Move sample
            </button>
          </div>
        }
      />
      <SectionTabStrip mainLabel={title} />

      <section className="lims-panel storage-places" aria-label="Storage places">
        <div className="lims-panel-head">
          <h2>
            Storage places <span className="lims-count">{visiblePlaces.length}</span>
          </h2>
          <div className="filter-button-01" role="group" aria-label="Storage status">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                className={placeStatus === status ? "is-current" : undefined}
                aria-pressed={placeStatus === status}
                onClick={() => setPlaceStatus(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
        <div className="lims-table-wrap">
          <table className="lims-table">
            <thead>
              <tr>
                <th>Place</th>
                <th>Type</th>
                <th>Temperature</th>
                <th>Occupied</th>
                <th>Site</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visiblePlaces.map((place) => {
                const fill = Math.min(100, Math.round((place.occupied / place.capacity) * 100));
                const on = selectedPlace === place.id;
                return (
                  <tr
                    key={place.id}
                    className={on ? "is-selected" : undefined}
                    aria-selected={on}
                    onClick={() => setSelectedPlace((current) => (current === place.id ? null : place.id))}
                  >
                    <td>
                      <button type="button" className="instrument-link" onClick={(event) => {
                        event.stopPropagation();
                        setSelectedPlace((current) => (current === place.id ? null : place.id));
                      }}>
                        {place.name}
                      </button>
                    </td>
                    <td>{place.kind}</td>
                    <td>{place.temperature}</td>
                    <td>
                      <span className="storage-capacity">
                        <span>{place.occupied} / {place.capacity}</span>
                        <i aria-hidden="true"><b style={{ width: `${fill}%` }} /></i>
                      </span>
                    </td>
                    <td>{place.site}</td>
                    <td>
                      <span className={`migration-pill is-${storageStatusTone(place.status)}`}>{place.status}</span>
                    </td>
                  </tr>
                );
              })}
              {visiblePlaces.length === 0 ? (
                <tr>
                  <td className="lims-empty" colSpan={6}>
                    {places.length === 0 ? "No storage places on this lab." : "No storage places match this filter."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="lims-panel" aria-label="Stored samples">
        <div className="lims-panel-head">
          <h2>
            {selected ? selected.name : "Samples"} <span className="lims-count">{rows.length}</span>
          </h2>
        </div>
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
                    {selected ? "No samples sit in this place." : "No samples match this filter."}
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
      </section>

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
