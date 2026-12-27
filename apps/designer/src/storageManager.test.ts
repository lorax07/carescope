import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { getSamples, moveSampleCustody, reloadSamplesFromStorage } from "./samples";
import { moveSamplesToPlace, storagePlaceRows } from "./pages/StorageManagerPage";
import { STORAGE_LOCATIONS, isAwaitingStorage, isLocationException, locationForSample, storageFill, storageKindGroup, storagePlacePath, storageStatus } from "./storageManager";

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

describe("storage manager", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "localStorage", { value: memoryStore(), configurable: true });
    Object.defineProperty(globalThis, "sessionStorage", { value: memoryStore(), configurable: true });
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    reloadSamplesFromStorage();
  });

  it("maps every seed custody onto a storage place", () => {
    const samples = getSamples();
    expect(samples.length).toBeGreaterThan(0);
    for (const sample of samples) {
      expect(locationForSample(sample), sample.accessionId).toBeTruthy();
    }
    const north = storagePlaceRows(samples, "lab-north");
    expect(north.every((place) => place.site === "North Lab")).toBe(true);
    expect(north.find((place) => place.name === "Bench 3")?.occupied).toBe(1);
    expect(north.find((place) => place.name === "Micro suite")?.occupied).toBe(2);
    expect(storagePlaceRows(samples, "lab-east").find((place) => place.name === "QA hold")?.occupied).toBe(2);
  });

  it("marks hold places and full places", () => {
    const hold = STORAGE_LOCATIONS.find((place) => place.id === "north-qa")!;
    const rack = STORAGE_LOCATIONS.find((place) => place.id === "north-intake")!;
    expect(storageStatus(hold, 1)).toBe("Hold");
    expect(storageStatus(rack, rack.capacity)).toBe("Full");
    expect(storageStatus(rack, Math.ceil(rack.capacity * 0.8))).toBe("Near full");
    expect(storageStatus(rack, 1)).toBe("Available");
  });

  it("groups places and counts storage attention", () => {
    const fridge = STORAGE_LOCATIONS.find((place) => place.id === "north-fridge")!;
    const intake = getSamples().find((row) => row.accessionId === "SCP-20485")!;
    const held = getSamples().find((row) => row.accessionId === "SCP-20479")!;
    expect(storageKindGroup(fridge.kind)).toBe("Refrigerators");
    expect(storagePlacePath(fridge)).toBe("North Lab → Refrigerators → Refrigerator R1");
    expect(storageFill(9, 12)).toBe(75);
    expect(isAwaitingStorage(intake)).toBe(true);
    expect(isLocationException(held)).toBe(true);
  });

  it("moves a sample and keeps the new place after reload", () => {
    const fridge = STORAGE_LOCATIONS.find((place) => place.id === "north-fridge")!;
    const sample = getSamples().find((row) => row.accessionId === "SCP-20485")!;
    expect(moveSamplesToPlace(getSamples(), [sample], fridge)).toBeNull();
    expect(getSamples().find((row) => row.accessionId === "SCP-20485")?.custody).toBe("Refrigerator R1");
    expect(reloadSamplesFromStorage().find((row) => row.accessionId === "SCP-20485")?.custody).toBe("Refrigerator R1");
    expect(moveSampleCustody("SCP-20485", "Intake rack A")?.custody).toBe("Intake rack A");
  });
});
