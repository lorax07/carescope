import type { SampleRecord } from "./samples";

export type StorageKind = "Rack" | "Bench" | "Refrigerator" | "Freezer" | "Archive" | "Hold" | "Room";
export type StorageStatus = "Available" | "Near full" | "Full" | "Hold";

export type StorageLocation = {
  id: string;
  name: string;
  kind: StorageKind;
  temperature: string;
  capacity: number;
  site: string;
};

export const STORAGE_LOCATIONS: StorageLocation[] = [
  { id: "north-intake", name: "Intake rack A", kind: "Rack", temperature: "Ambient", capacity: 12, site: "North Lab" },
  { id: "north-accession", name: "Accession bench", kind: "Bench", temperature: "Ambient", capacity: 8, site: "North Lab" },
  { id: "north-bench-3", name: "Bench 3", kind: "Bench", temperature: "Ambient", capacity: 6, site: "North Lab" },
  { id: "north-review", name: "Review bench", kind: "Bench", temperature: "Ambient", capacity: 6, site: "North Lab" },
  { id: "north-fridge", name: "Refrigerator R1", kind: "Refrigerator", temperature: "4°C", capacity: 20, site: "North Lab" },
  { id: "north-freezer-20", name: "Freezer F1", kind: "Freezer", temperature: "-20°C", capacity: 30, site: "North Lab" },
  { id: "north-freezer-80", name: "Freezer F2", kind: "Freezer", temperature: "-80°C", capacity: 18, site: "North Lab" },
  { id: "north-archive", name: "Archive", kind: "Archive", temperature: "Ambient", capacity: 60, site: "North Lab" },
  { id: "north-qa", name: "QA hold", kind: "Hold", temperature: "Ambient", capacity: 8, site: "North Lab" },
  { id: "north-micro", name: "Micro suite", kind: "Room", temperature: "Ambient", capacity: 12, site: "North Lab" },
  { id: "north-metals", name: "Metals lab", kind: "Room", temperature: "Ambient", capacity: 10, site: "North Lab" },
  { id: "north-reject", name: "Intake reject", kind: "Hold", temperature: "Ambient", capacity: 6, site: "North Lab" },
  { id: "east-intake", name: "Intake rack A", kind: "Rack", temperature: "Ambient", capacity: 10, site: "East Lab" },
  { id: "east-qa", name: "QA hold", kind: "Hold", temperature: "Ambient", capacity: 8, site: "East Lab" },
  { id: "east-return", name: "Return shelf", kind: "Hold", temperature: "Ambient", capacity: 6, site: "East Lab" },
  { id: "east-freezer", name: "Freezer F1", kind: "Freezer", temperature: "-20°C", capacity: 24, site: "East Lab" },
  { id: "east-archive", name: "Archive", kind: "Archive", temperature: "Ambient", capacity: 40, site: "East Lab" },
];

const CUSTODY_ALIASES: Record<string, string> = {
  Intake: "Intake rack A",
  "Bench 3 · QR verified": "Bench 3",
  "Deviation DEV-118": "QA hold",
  "Deviation DEV-221": "QA hold",
  "Cancelled by client": "Return shelf",
};

export function storagePlaceName(custody: string): string {
  return CUSTODY_ALIASES[custody] ?? custody;
}

export function locationForSample(sample: Pick<SampleRecord, "custody" | "site">, locations = STORAGE_LOCATIONS): StorageLocation | undefined {
  const place = storagePlaceName(sample.custody);
  return locations.find((location) => location.site === sample.site && location.name === place)
    ?? locations.find((location) => location.name === place);
}

export function samplesInLocation(samples: SampleRecord[], location: StorageLocation): SampleRecord[] {
  return samples.filter((sample) => locationForSample(sample)?.id === location.id);
}

export function storageStatus(location: StorageLocation, occupied: number): StorageStatus {
  if (location.kind === "Hold") return "Hold";
  if (occupied >= location.capacity) return "Full";
  if (occupied / location.capacity >= 0.8) return "Near full";
  return "Available";
}

export function storageStatusTone(status: StorageStatus): string {
  if (status === "Available") return "ok";
  if (status === "Near full") return "warn";
  if (status === "Full") return "block";
  return "wait";
}

export type StorageKindGroup = "Ambient storage" | "Refrigerators" | "Freezers" | "Archive" | "Hold" | "Rooms";

export function storageKindGroup(kind: StorageKind): StorageKindGroup {
  if (kind === "Refrigerator") return "Refrigerators";
  if (kind === "Freezer") return "Freezers";
  if (kind === "Archive") return "Archive";
  if (kind === "Hold") return "Hold";
  if (kind === "Room") return "Rooms";
  return "Ambient storage";
}

export function storagePlacePath(location: Pick<StorageLocation, "site" | "kind" | "name">): string {
  return `${location.site} → ${storageKindGroup(location.kind)} → ${location.name}`;
}

export function storageFill(occupied: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.min(100, Math.round((occupied / capacity) * 100));
}

export function isAwaitingStorage(sample: Pick<SampleRecord, "status" | "custody" | "site">): boolean {
  const place = locationForSample(sample);
  return sample.status === "received" && (place?.kind === "Rack" || storagePlaceName(sample.custody) === "Intake rack A");
}

export function isLocationException(sample: SampleRecord, locations = STORAGE_LOCATIONS): boolean {
  if (sample.condition !== "normal") return true;
  const place = locationForSample(sample, locations);
  if (!place) return true;
  return place.kind === "Hold";
}
