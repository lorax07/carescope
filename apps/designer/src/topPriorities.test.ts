import { describe, expect, it } from "vitest";
import { PRIORITY_BOUNCE_MS, addPriorityModule, addPriorityNote, priorityBounceDue, priorityTotal, removePriorityModule, removePriorityNote, selectedPriorityModules } from "./topPriorities";

const catalog = [
  { id: "operations", label: "Lab Operations", accessible: true },
  { id: "crm", label: "CRM", accessible: true },
  { id: "resources", label: "Resources", accessible: false },
  { id: "insights", label: "Insights", accessible: true },
];

describe("Top Priorities modules", () => {
  it("adds the open counts", () => {
    expect(priorityTotal([2, 1, 4, 3])).toBe(10);
  });

  it("starts with no modules and shows only the ones the person adds", () => {
    expect(selectedPriorityModules(catalog, [])).toEqual([]);
    const added = addPriorityModule(addPriorityModule([], "insights"), "crm");
    expect(selectedPriorityModules(catalog, added).map((item) => item.label)).toEqual(["CRM", "Insights"]);
    expect(selectedPriorityModules(catalog, addPriorityModule(added, "resources"))).toEqual(selectedPriorityModules(catalog, added));
    expect(removePriorityModule(added, "crm")).toEqual(["insights"]);
  });

  it("adds a note for the signed-in person and ignores a blank line", () => {
    const notes = addPriorityNote([], "  remind me to do something  ", { id: "n1", at: "2026-12-18T21:00:00.000Z" });
    expect(notes).toEqual([{ id: "n1", text: "remind me to do something", at: "2026-12-18T21:00:00.000Z" }]);
    expect(addPriorityNote(notes, "   ", { id: "n2", at: "2026-12-18T21:01:00.000Z" })).toEqual(notes);
    expect(removePriorityNote(notes, "n1")).toEqual([]);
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
