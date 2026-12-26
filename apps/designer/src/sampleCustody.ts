import { readLimsSession } from "./limsSession";
import { custodyMovesFor, isOnHold, type SampleRecord } from "./samples";
import { sampleLocationPath } from "./sampleLocation";

export type CustodyEvent = {
  title: string;
  detail: string;
  actor: string;
  minutes?: number;
  at?: string;
};

export function custodyActor(): string {
  const session = readLimsSession();
  return session?.displayName || session?.username || "M. Chen";
}

export function custodyEventTime(sample: SampleRecord, event: CustodyEvent): string {
  if (event.at) return event.at;
  const parsed = new Date(sample.received.replace(" ", "T"));
  if (Number.isNaN(parsed.getTime())) return sample.received;
  parsed.setMinutes(parsed.getMinutes() + (event.minutes ?? 0));
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

export function custodyEvents(sample: SampleRecord): CustodyEvent[] {
  const rank = { received: 0, accessioning: 0, processing: 0, testing: 1, review: 2, released: 4 }[sample.status] ?? 0;
  const location = sampleLocationPath(sample);
  const events: CustodyEvent[] = [
    {
      title: "Sample logged",
      detail: `Electronic or manual order verified at ${sample.site}`,
      actor: "M. Chen",
      minutes: 0,
    },
  ];
  if (rank >= 1) {
    events.push({
      title: "Testing started",
      detail: `Sample assigned for ${sample.tests}`,
      actor: "J. Patel",
      minutes: 40,
    });
  }
  if (rank >= 2) {
    events.push(
      {
        title: "Testing complete",
        detail: "Results and instrument records attached",
        actor: "J. Patel",
        minutes: 120,
      },
      {
        title: "Review started",
        detail: "Results routed for peer review",
        actor: "A. Rivera",
        minutes: 135,
      },
    );
  }
  if (rank >= 4) {
    events.push({
      title: "Review complete",
      detail: "Peer review completed and routed to QA",
      actor: "A. Rivera",
      minutes: 210,
    });
  }
  if (rank >= 4) {
    events.push({
      title: "Sample released",
      detail: "Final result and certificate released",
      actor: "M. Chen",
      minutes: 260,
    });
  }
  if (isOnHold(sample)) {
    events.push({
      title: "Sample placed on hold",
      detail: location.path,
      actor: "R. Alvarez",
      minutes: 25,
    });
  }
  const movementMinute = rank >= 4 ? 270 : rank >= 3 ? 200 : rank >= 2 ? 125 : rank >= 1 ? 30 : 15;
  events.push({
    title: "Location updated",
    detail: location.path,
    actor: rank >= 2 ? "A. Rivera" : "R. Alvarez",
    minutes: movementMinute,
  });
  for (const move of custodyMovesFor(sample.accessionId)) {
    events.push({
      title: "Sample moved",
      detail: `${move.from} → ${move.to}`,
      actor: move.actor,
      at: move.at,
    });
  }
  return events.sort((a, b) => custodyEventTime(sample, a).localeCompare(custodyEventTime(sample, b)));
}
