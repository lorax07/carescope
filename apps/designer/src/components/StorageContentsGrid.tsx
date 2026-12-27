import { useEffect, useMemo, useState } from "react";
import { filter01Match } from "../filter01";
import type { SampleRecord } from "../samples";
import { buildStorageLayout, type StorageCompartment, type StorageSlot } from "../storageLayout";
import type { StorageLocation } from "../storageManager";

export function StorageContentsGrid({
  place,
  samples,
  query,
  checked,
  focusSampleId,
  onQuery,
  onToggle,
  onOpenSample,
}: {
  place: StorageLocation;
  samples: SampleRecord[];
  query: string;
  checked: Set<string>;
  focusSampleId?: string | null;
  onQuery: (value: string) => void;
  onToggle: (accessionId: string) => void;
  onOpenSample: (sample: SampleRecord) => void;
}) {
  const layout = useMemo(() => buildStorageLayout(place, samples), [place, samples]);
  const [openCompartment, setOpenCompartment] = useState<string | null>(null);

  useEffect(() => {
    setOpenCompartment(null);
  }, [place.id]);

  useEffect(() => {
    if (!focusSampleId) return;
    const compartment = layout.compartments.find((item) => item.slots.some((slot) => slot.sample?.accessionId === focusSampleId));
    if (compartment && layout.nested) setOpenCompartment(compartment.id);
  }, [focusSampleId, layout]);

  const focused = layout.compartments.find((compartment) => compartment.id === openCompartment) ?? null;
  const visible = focused ? [focused] : layout.compartments;
  const needle = query.trim();

  function slotMatches(slot: StorageSlot): boolean {
    if (!needle) return true;
    if (!slot.sample) return false;
    return filter01Match(`${slot.sample.accessionId} ${slot.sample.client} ${slot.sample.tests} ${slot.sample.orderId}`, needle);
  }

  return (
    <div className="storage-contents storage-grid-panel">
      <div className="storage-grid-toolbar">
        <label className="storage-grid-search">
          <span className="sr-only">Search samples in this place</span>
          <input
            value={query}
            placeholder="Search by sample ID, test, or patient..."
            onChange={(event) => onQuery(event.target.value)}
          />
        </label>
        {focused ? (
          <button type="button" className="storage-text-btn" onClick={() => setOpenCompartment(null)}>
            Back to {place.name}
          </button>
        ) : (
          <p>{layout.nested ? `Open a rack or shelf in this ${place.kind.toLowerCase()} to see its positions.` : `Click a filled position to open the sample.`}</p>
        )}
      </div>

      <section className={`storage-vessel is-${layout.vessel}${focused ? " is-focused" : ""}`} aria-label={`${place.name} layout`}>
        <header className="storage-vessel-head">
          <div>
            <b>{focused ? `${place.name} · ${focused.name}` : place.name}</b>
            <span>{place.kind} · {place.temperature}</span>
          </div>
          <small>{samples.length} of {place.capacity} positions filled</small>
        </header>
        {layout.vessel === "fridge" || layout.vessel === "freezer" ? <i className="storage-vessel-handle" aria-hidden="true" /> : null}

        <div className="storage-vessel-body">
          {visible.map((compartment) => (
            <CompartmentView
              key={compartment.id}
              compartment={compartment}
              nested={layout.nested && !focused}
              showHeader={layout.nested || Boolean(focused)}
              checked={checked}
              focusSampleId={focusSampleId}
              matches={slotMatches}
              onOpen={() => setOpenCompartment(compartment.id)}
              onToggle={onToggle}
              onOpenSample={onOpenSample}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function CompartmentView({
  compartment,
  nested,
  showHeader,
  checked,
  focusSampleId,
  matches,
  onOpen,
  onToggle,
  onOpenSample,
}: {
  compartment: StorageCompartment;
  nested: boolean;
  showHeader: boolean;
  checked: Set<string>;
  focusSampleId?: string | null;
  matches: (slot: StorageSlot) => boolean;
  onOpen: () => void;
  onToggle: (accessionId: string) => void;
  onOpenSample: (sample: SampleRecord) => void;
}) {
  const filled = compartment.slots.filter((slot) => slot.sample).length;
  return (
    <section className={`storage-compartment is-${compartment.kind.toLowerCase()}`} aria-label={compartment.name}>
      {showHeader ? (
        <header>
          {nested ? (
            <button type="button" className="storage-compartment-open" onClick={onOpen}>
              {compartment.name}
            </button>
          ) : (
            <b>{compartment.name}</b>
          )}
          <span>{compartment.kind} · {filled} / {compartment.slots.length}</span>
        </header>
      ) : null}
      <div
        className="storage-slot-grid"
        style={{ gridTemplateColumns: `repeat(${compartment.columns}, minmax(0, 1fr))` }}
      >
        {compartment.slots.map((slot) => {
          const sample = slot.sample;
          const dimmed = Boolean(sample) && !matches(slot);
          const selected = sample ? checked.has(sample.accessionId) : false;
          const focused = sample?.accessionId === focusSampleId;
          return (
            <div
              key={slot.id}
              className={`storage-slot${sample ? " is-filled" : ""}${selected ? " is-selected" : ""}${focused ? " is-focus" : ""}${dimmed ? " is-dim" : ""}`}
            >
              <small>{slot.label}</small>
              {sample ? (
                <>
                  <button
                    type="button"
                    className="storage-slot-sample"
                    onClick={() => onOpenSample(sample)}
                  >
                    <b>{sample.accessionId}</b>
                    <span>{sample.client}</span>
                  </button>
                  <label className="storage-slot-check">
                    <input
                      type="checkbox"
                      checked={selected}
                      aria-label={`Select ${sample.accessionId}`}
                      onChange={() => onToggle(sample.accessionId)}
                    />
                  </label>
                </>
              ) : (
                <span>Empty</span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
