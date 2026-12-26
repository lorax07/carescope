import type { SampleRecord } from "./samples";
import { locationForSample, storagePlaceName } from "./storageManager";

const BOXES = ["Box 1", "Box 2", "Box 3", "Box 4"] as const;
const TRAYS = ["Tray A", "Tray B", "Tray C", "Tray D"] as const;
export const LOCATION_SLOTS = ["A1", "A2", "B1", "B2"] as const;

export type LocationSlot = (typeof LOCATION_SLOTS)[number];

export type SampleLocationPath = {
  site: string;
  place: string;
  box: string;
  tray: string;
  slot: LocationSlot;
  segments: [string, string, string, string];
  path: string;
  shortLabel: string;
};

function hash(value: string): number {
  let next = 0;
  for (const char of value) next = (next * 33 + char.charCodeAt(0)) >>> 0;
  return next;
}

export function locationPlaceName(sample: Pick<SampleRecord, "custody" | "site">): string {
  return locationForSample(sample)?.name ?? storagePlaceName(sample.custody);
}

export function sampleLocationPath(sample: Pick<SampleRecord, "accessionId" | "custody" | "site">): SampleLocationPath {
  const place = locationPlaceName(sample);
  const seed = hash(`${sample.site}|${place}|${sample.accessionId}`);
  const box = BOXES[seed % BOXES.length];
  const tray = TRAYS[Math.floor(seed / BOXES.length) % TRAYS.length];
  const slot = LOCATION_SLOTS[hash(`${sample.accessionId}:slot`) % LOCATION_SLOTS.length];
  const segments: [string, string, string, string] = [sample.site, place, box, tray];
  return {
    site: sample.site,
    place,
    box,
    tray,
    slot,
    segments,
    path: segments.join(" / "),
    shortLabel: segments.slice(-2).join(" / "),
  };
}

export function locationColumnLabel(sample: Pick<SampleRecord, "accessionId" | "custody" | "site">): string {
  return sampleLocationPath(sample).shortLabel;
}

export function samplesInSameTray(
  samples: SampleRecord[],
  sample: Pick<SampleRecord, "accessionId" | "custody" | "site">,
): SampleRecord[] {
  const path = sampleLocationPath(sample).path;
  return samples.filter((row) => sampleLocationPath(row).path === path);
}
