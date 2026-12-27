import { sampleLocationPath } from "./sampleLocation";
import type { SampleRecord } from "./samples";
import type { StorageKind, StorageLocation } from "./storageManager";

export type StorageVessel = "fridge" | "freezer" | "rack" | "bench" | "archive" | "hold" | "room";
export type StorageCompartmentKind = "Rack" | "Shelf" | "Drawer" | "Tray" | "Bench";

export type StorageSlot = {
  id: string;
  label: string;
  sample: SampleRecord | null;
};

export type StorageCompartment = {
  id: string;
  name: string;
  kind: StorageCompartmentKind;
  columns: number;
  slots: StorageSlot[];
};

export type StorageLayout = {
  vessel: StorageVessel;
  nested: boolean;
  compartments: StorageCompartment[];
};

type CompartmentPlan = {
  name: string;
  kind: StorageCompartmentKind;
  columns: number;
  count: number;
};

function hash(value: string): number {
  let next = 0;
  for (const char of value) next = (next * 33 + char.charCodeAt(0)) >>> 0;
  return next;
}

export function storageVessel(kind: StorageKind): StorageVessel {
  if (kind === "Refrigerator") return "fridge";
  if (kind === "Freezer") return "freezer";
  if (kind === "Rack") return "rack";
  if (kind === "Bench") return "bench";
  if (kind === "Archive") return "archive";
  if (kind === "Hold") return "hold";
  return "room";
}

function splitCounts(capacity: number, parts: number): number[] {
  const size = Math.max(1, parts);
  const base = Math.floor(capacity / size);
  const extra = capacity % size;
  return Array.from({ length: size }, (_, index) => base + (index < extra ? 1 : 0)).filter((count) => count > 0);
}

function compartmentPlans(place: StorageLocation): CompartmentPlan[] {
  const capacity = Math.max(1, place.capacity);
  if (place.kind === "Refrigerator") {
    const counts = splitCounts(capacity, 3);
    return counts.map((count, index) => ({
      name: index === counts.length - 1 ? "Door rack" : `Rack ${String.fromCharCode(65 + index)}`,
      kind: "Rack",
      columns: Math.min(4, count),
      count,
    }));
  }
  if (place.kind === "Freezer") {
    const counts = splitCounts(capacity, Math.min(4, Math.max(2, Math.ceil(capacity / 8))));
    return counts.map((count, index) => ({
      name: `Drawer ${index + 1}`,
      kind: "Drawer",
      columns: Math.min(5, count),
      count,
    }));
  }
  if (place.kind === "Archive") {
    const counts = splitCounts(capacity, Math.min(4, Math.max(2, Math.ceil(capacity / 12))));
    return counts.map((count, index) => ({
      name: `Shelf ${index + 1}`,
      kind: "Shelf",
      columns: Math.min(6, count),
      count,
    }));
  }
  if (place.kind === "Room") {
    const counts = splitCounts(capacity, 2);
    return counts.map((count, index) => ({
      name: `Rack ${String.fromCharCode(65 + index)}`,
      kind: "Rack",
      columns: Math.min(4, count),
      count,
    }));
  }
  if (place.kind === "Bench") {
    return [{ name: place.name, kind: "Bench", columns: Math.min(4, capacity), count: capacity }];
  }
  if (place.kind === "Hold") {
    return [{ name: place.name, kind: "Shelf", columns: Math.min(4, capacity), count: capacity }];
  }
  return [{ name: place.name, kind: "Rack", columns: Math.min(4, capacity), count: capacity }];
}

function slotLabel(index: number, columns: number): string {
  const row = Math.floor(index / columns);
  const col = index % columns;
  return `${String.fromCharCode(65 + row)}${col + 1}`;
}

function preferredSlot(sample: SampleRecord, compartments: StorageCompartment[]): { compartment: number; slot: number } {
  const path = sampleLocationPath(sample);
  const compartment = hash(`${path.box}|${path.tray}`) % compartments.length;
  const slot = hash(`${sample.accessionId}:slot`) % compartments[compartment].slots.length;
  return { compartment, slot };
}

export function buildStorageLayout(place: StorageLocation, samples: SampleRecord[]): StorageLayout {
  const vessel = storageVessel(place.kind);
  const plans = compartmentPlans(place);
  const compartments: StorageCompartment[] = plans.map((plan, index) => ({
    id: `${place.id}-${index}`,
    name: plan.name,
    kind: plan.kind,
    columns: Math.max(1, plan.columns),
    slots: Array.from({ length: plan.count }, (_, slotIndex) => ({
      id: `${place.id}-${index}-${slotIndex}`,
      label: slotLabel(slotIndex, Math.max(1, plan.columns)),
      sample: null,
    })),
  }));

  const ordered = [...samples].sort((a, b) => a.accessionId.localeCompare(b.accessionId));
  for (const sample of ordered) {
    const preferred = preferredSlot(sample, compartments);
    let placed = false;
    for (let offset = 0; offset < compartments.length && !placed; offset += 1) {
      const compartment = compartments[(preferred.compartment + offset) % compartments.length];
      for (let step = 0; step < compartment.slots.length; step += 1) {
        const slot = compartment.slots[(preferred.slot + step) % compartment.slots.length];
        if (!slot.sample) {
          slot.sample = sample;
          placed = true;
          break;
        }
      }
    }
  }

  return {
    vessel,
    nested: vessel === "fridge" || vessel === "freezer" || vessel === "archive" || vessel === "room",
    compartments,
  };
}

export function compartmentForSample(layout: StorageLayout, accessionId: string): StorageCompartment | undefined {
  return layout.compartments.find((compartment) => compartment.slots.some((slot) => slot.sample?.accessionId === accessionId));
}
