import { beforeAll, describe, expect, it } from "vitest";
import { getSamples } from "./samples";
import { locationColumnLabel, sampleLocationPath, samplesInSameTray } from "./sampleLocation";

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

describe("sample location path", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "localStorage", { value: memoryStore(), configurable: true });
    Object.defineProperty(globalThis, "sessionStorage", { value: memoryStore(), configurable: true });
  });

  it("shows the last two segments of the location path", () => {
    const sample = getSamples().find((row) => row.accessionId === "SCP-20491")!;
    const location = sampleLocationPath(sample);
    expect(location.segments).toHaveLength(4);
    expect(location.path).toBe(location.segments.join(" / "));
    expect(locationColumnLabel(sample)).toBe(`${location.box} / ${location.tray}`);
    expect(location.segments.slice(-2).join(" / ")).toBe(location.shortLabel);
  });

  it("keeps a sample on a stable box and tray", () => {
    const sample = getSamples().find((row) => row.accessionId === "SCP-20485")!;
    expect(sampleLocationPath(sample)).toEqual(sampleLocationPath(sample));
    expect(samplesInSameTray(getSamples(), sample).some((row) => row.accessionId === sample.accessionId)).toBe(true);
  });
});
