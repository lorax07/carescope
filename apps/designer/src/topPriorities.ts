/** Stand-in counts until priority rules are defined. */
export const PRIORITY_BOUNCE_MS = 30 * 60 * 1000;

export type PriorityItem = {
  id: string;
  label: string;
  to: string;
  count: number;
};

export type PriorityModule = {
  id: string;
  label: string;
  to: string;
  tone: string;
  detail: string;
  count: number;
  accessible: boolean;
  submodules: PriorityItem[];
};

export function priorityTotal(counts: number[]): number {
  return counts.reduce((sum, count) => sum + count, 0);
}

/** Modules the person can open, and only when something there still needs a person. */
export function modulesForPriorities(modules: PriorityModule[], added: Record<string, string[]>): Array<PriorityModule & { pinned: PriorityItem[] }> {
  return modules
    .filter((module) => module.accessible && module.count > 0)
    .map((module) => ({
      ...module,
      pinned: module.submodules.filter((item) => (added[module.id] ?? []).includes(item.id)),
    }));
}

export function addPrioritySubmodule(added: Record<string, string[]>, moduleId: string, submoduleId: string): Record<string, string[]> {
  const current = added[moduleId] ?? [];
  if (current.includes(submoduleId)) return added;
  return { ...added, [moduleId]: [...current, submoduleId] };
}

export function removePrioritySubmodule(added: Record<string, string[]>, moduleId: string, submoduleId: string): Record<string, string[]> {
  return { ...added, [moduleId]: (added[moduleId] ?? []).filter((id) => id !== submoduleId) };
}

/** Bounce when a new priority appears, and again every 30 minutes while any remain. */
export function priorityBounceDue(input: { total: number; seen: number; lastBounceAt: number; now: number }): boolean {
  if (input.total <= 0) return false;
  if (input.total > input.seen) return true;
  return input.now - input.lastBounceAt >= PRIORITY_BOUNCE_MS;
}
