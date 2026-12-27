import { beforeAll, describe, expect, it } from "vitest";
import { getSamples } from "./samples";
import { STORAGE_LOCATIONS, samplesInLocation } from "./storageManager";
import { buildStorageLayout, compartmentForSample, storageVessel } from "./storageLayout";

function memoryStore() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => {
      map.clear();
    },
  };
}

describe("storage layout", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "localStorage", { value: memoryStore(), configurable: true });
    Object.defineProperty(globalThis, "sessionStorage", { value: memoryStore(), configurable: true });
  });

  it("draws a fridge with racks and keeps every slot unique", () => {
    const fridge = STORAGE_LOCATIONS.find((place) => place.id === "north-fridge")!;
    const samples = samplesInLocation(getSamples(), fridge);
    const layout = buildStorageLayout(fridge, samples);
    const slots = layout.compartments.flatMap((compartment) => compartment.slots);
    expect(storageVessel(fridge.kind)).toBe("fridge");
    expect(layout.nested).toBe(true);
    expect(layout.compartments.map((compartment) => compartment.name)).toEqual(["Rack A", "Rack B", "Door rack"]);
    expect(slots).toHaveLength(fridge.capacity);
    expect(new Set(slots.map((slot) => slot.id)).size).toBe(slots.length);
    expect(slots.filter((slot) => slot.sample).map((slot) => slot.sample?.accessionId).sort()).toEqual(samples.map((sample) => sample.accessionId).sort());
  });

  it("places a rack as one clickable grid", () => {
    const rack = STORAGE_LOCATIONS.find((place) => place.id === "north-intake")!;
    const samples = samplesInLocation(getSamples(), rack);
    const layout = buildStorageLayout(rack, samples);
    expect(layout.vessel).toBe("rack");
    expect(layout.nested).toBe(false);
    expect(layout.compartments).toHaveLength(1);
    expect(layout.compartments[0]?.slots).toHaveLength(rack.capacity);
    if (samples[0]) expect(compartmentForSample(layout, samples[0].accessionId)?.id).toBe(layout.compartments[0]?.id);
  });
});
