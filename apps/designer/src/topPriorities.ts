/** Stand-in counts until priority rules are defined. */
export const PRIORITY_BOUNCE_MS = 30 * 60 * 1000;

export type PriorityModule = {
  id: string;
  label: string;
  to: string;
  detail: string;
  count: number;
  accessible: boolean;
};

export type PriorityNote = {
  id: string;
  text: string;
  at: string;
};

export function priorityTotal(counts: number[]): number {
  return counts.reduce((sum, count) => sum + count, 0);
}

/** Modules the person chose to keep on the card, in menu order. None are shown until one is added. */
export function selectedPriorityModules<T extends { id: string; accessible: boolean }>(catalog: readonly T[], selected: readonly string[]): T[] {
  const chosen = new Set(selected);
  return catalog.filter((item) => item.accessible && chosen.has(item.id));
}

export function addPriorityModule(selected: readonly string[], moduleId: string): string[] {
  if (selected.includes(moduleId)) return [...selected];
  return [...selected, moduleId];
}

export function removePriorityModule(selected: readonly string[], moduleId: string): string[] {
  return selected.filter((id) => id !== moduleId);
}

export function addPriorityNote(notes: readonly PriorityNote[], text: string, note: { id: string; at: string }): PriorityNote[] {
  const trimmed = text.trim();
  if (!trimmed) return [...notes];
  return [{ id: note.id, text: trimmed, at: note.at }, ...notes];
}

export function removePriorityNote(notes: readonly PriorityNote[], id: string): PriorityNote[] {
  return notes.filter((item) => item.id !== id);
}

/** Bounce when a new priority appears, and again every 30 minutes while any remain. */
export function priorityBounceDue(input: { total: number; seen: number; lastBounceAt: number; now: number }): boolean {
  if (input.total <= 0) return false;
  if (input.total > input.seen) return true;
  return input.now - input.lastBounceAt >= PRIORITY_BOUNCE_MS;
}
