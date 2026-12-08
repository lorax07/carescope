import { describe, expect, it } from "vitest";
import { PRIORITY_BOUNCE_MS, addPrioritySubmodule, modulesForPriorities, priorityBounceDue, priorityTotal, type PriorityModule } from "./topPriorities";

const sample: PriorityModule[] = [
  { id: "crm", label: "Sequence CRM", to: "/app/connectivity", tone: "is-mint", detail: "Open work", count: 4, accessible: true, submodules: [{ id: "tasks", label: "Cases", to: "/app/connectivity/tasks", count: 2 }] },
  { id: "resources", label: "Lab Resources", to: "/app/resources", tone: "is-pink", detail: "Open work", count: 3, accessible: false, submodules: [] },
  { id: "insights", label: "Sequence Insights", to: "/app/insights", tone: "is-amber", detail: "Nothing waiting", count: 0, accessible: true, submodules: [] },
];

describe("Top Priorities modules", () => {
  it("adds the open counts", () => {
    expect(priorityTotal([2, 1, 4, 3])).toBe(10);
  });

  it("keeps modules the person can open when something still needs to be done", () => {
    const visible = modulesForPriorities(sample, { crm: ["tasks"] });
    expect(visible.map((item) => item.id)).toEqual(["crm"]);
    expect(visible[0]?.pinned.map((item) => item.label)).toEqual(["Cases"]);
    expect(addPrioritySubmodule({}, "crm", "tasks").crm).toEqual(["tasks"]);
  });

  it("bounces when the priority count goes up and again after 30 minutes", () => {
    const now = 1_800_000_000_000;
    expect(priorityBounceDue({ total: 0, seen: 0, lastBounceAt: 0, now })).toBe(false);
    expect(priorityBounceDue({ total: 4, seen: 0, lastBounceAt: now, now })).toBe(true);
    expect(priorityBounceDue({ total: 4, seen: 4, lastBounceAt: now, now: now + PRIORITY_BOUNCE_MS - 1 })).toBe(false);
    expect(priorityBounceDue({ total: 4, seen: 4, lastBounceAt: now, now: now + PRIORITY_BOUNCE_MS })).toBe(true);
    expect(priorityBounceDue({ total: 5, seen: 4, lastBounceAt: now, now: now + 1000 })).toBe(true);
  });
});
