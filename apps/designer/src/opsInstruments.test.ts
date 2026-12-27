import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { DEFAULT_LAB_OPERATIONS, labMenuPath, readLabOperations } from "./labOperations";
import { opsInstrumentRows } from "./pages/OpsInstrumentsPage";
import { SYSTEM_WORKFLOWS } from "./systemWorkflows";
import { catalogInstrument, initialConnectState, withInstrumentIntegration } from "./pages/connect/connectModel";
import { sectionFromPath } from "./sectionTabs";
import { moduleStorageKey, recordsInLabGroup, writeJson } from "./storageScope";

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

describe("lab operations instruments", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "localStorage", { value: memoryStore(), configurable: true });
    Object.defineProperty(globalThis, "sessionStorage", { value: memoryStore(), configurable: true });
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("adds Instruments under Lab Operations", () => {
    expect(DEFAULT_LAB_OPERATIONS.menu.map((item) => item.label)).toEqual([
      "Lab Operations",
      "Home",
      "Testing",
      "Review",
      "Release",
      "Instruments",
      "Storage Manager",
    ]);
    expect(labMenuPath("instruments")).toBe("/app/ops/instruments");
    expect(sectionFromPath("/app/ops/instruments")).toBe("ops-instruments");
    expect(labMenuPath("storage")).toBe("/app/ops/storage");
    expect(sectionFromPath("/app/ops/storage")).toBe("ops-storage");
    expect(SYSTEM_WORKFLOWS.some((workflow) => workflow.module === "Sequence Operations" && workflow.submodule === "Instruments")).toBe(true);
  });

  it("keeps Instruments when an older menu is saved", () => {
    writeJson(moduleStorageKey("lab_operations", "config", "demo"), {
      "": {
        priorities: ["STAT", "Rush", "Routine"],
        menu: [
          { id: "overview", label: "Lab Operations", view: "overview", enabled: true },
          { id: "home", label: "Home", view: "home", enabled: true },
        ],
      },
    });
    expect(readLabOperations().menu.map((item) => item.view)).toContain("instruments");
    expect(readLabOperations().menu.map((item) => item.view)).toContain("storage");
  });

  it("shows an instrument on the lab it was added to", () => {
    const east = withInstrumentIntegration(initialConnectState(), catalogInstrument("alinity-c")!, "East Lab", "lab-east", "Dec 17");
    const eastRows = opsInstrumentRows(recordsInLabGroup(east.instruments, "lab-east"));
    expect(eastRows).toEqual([
      expect.objectContaining({
        label: "CHEM-2",
        name: "Alinity c",
        type: "Photometer",
        maker: "Abbott",
        site: "East Lab",
        status: "Online",
      }),
    ]);
    const northNames = opsInstrumentRows(recordsInLabGroup(east.instruments, "lab-north")).map((row) => row.name);
    expect(northNames).toContain("cobas 8000");
    expect(northNames).not.toContain("Alinity c");

    const north = withInstrumentIntegration(initialConnectState(), catalogInstrument("exploris-120")!, "North Lab", "lab-north", "Dec 17");
    expect(opsInstrumentRows(recordsInLabGroup(north.instruments, "lab-north")).map((row) => row.label)).toContain("MS-1");
    expect(opsInstrumentRows(recordsInLabGroup(north.instruments, "lab-east")).map((row) => row.label)).not.toContain("MS-1");
  });
});
