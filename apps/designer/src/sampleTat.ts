import type { SampleRecord } from "./samples";

const DEMO_NOW = Date.parse("2026-07-25T11:40:00");
const DEMO_END = Date.parse("2026-08-01T00:00:00");

const WINDOWS: Record<SampleRecord["priority"], { business: number; lab: number }> = {
  STAT: { business: 4 * 60, lab: 6 * 60 },
  Rush: { business: 8 * 60, lab: 12 * 60 },
  Routine: { business: 24 * 60, lab: 36 * 60 },
};

export type TatTone = "ok" | "soon" | "late";

export type TatLine = {
  mark: "B" | "L";
  name: "Business" | "Lab";
  text: string;
  tone: TatTone;
};

function receivedAt(sample: SampleRecord): number {
  const parsed = Date.parse(sample.received.replace(" ", "T"));
  return Number.isFinite(parsed) ? parsed : Date.now();
}

function clockFor(sample: SampleRecord): number {
  const received = receivedAt(sample);
  return received < DEMO_END ? DEMO_NOW : Date.now();
}

function formatSpan(minutes: number): string {
  const total = Math.max(0, Math.round(Math.abs(minutes)));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours && rest) return `${hours}h ${rest}m`;
  if (hours) return `${hours}h`;
  return `${rest}m`;
}

function line(mark: "B" | "L", name: "Business" | "Lab", remaining: number): TatLine {
  const tone: TatTone = remaining < 0 ? "late" : remaining < 60 ? "soon" : "ok";
  const span = formatSpan(remaining);
  return {
    mark,
    name,
    text: remaining < 0 ? `Overdue ${span}` : `${span} left`,
    tone,
  };
}

export function sampleTat(sample: SampleRecord): TatLine[] {
  const elapsed = (clockFor(sample) - receivedAt(sample)) / 60000;
  const windows = WINDOWS[sample.priority];
  return [
    line("B", "Business", windows.business - elapsed),
    line("L", "Lab", windows.lab - elapsed),
  ];
}
