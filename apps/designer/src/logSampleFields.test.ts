import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_LOG_SAMPLE_REQUIRED,
  missingRequiredFields,
  readLogSampleRequiredFields,
  workflowScreensKey,
} from "./logSampleFields";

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
    key: (index: number) => [...map.keys()][index] ?? null,
    get length() {
      return map.size;
    },
  };
}

beforeAll(() => {
  Object.defineProperty(globalThis, "localStorage", { value: memoryStore(), configurable: true });
});

beforeEach(() => {
  localStorage.clear();
});

describe("log sample required fields", () => {
  it("uses Order ID, Client, and Tests when no workflow screen is saved", () => {
    expect(readLogSampleRequiredFields()).toEqual(DEFAULT_LOG_SAMPLE_REQUIRED);
  });

  it("reads mandatory fields from a saved Log sample screen", () => {
    localStorage.setItem(
      workflowScreensKey("wf-home"),
      JSON.stringify([
        {
          id: "operations-home-log",
          name: "Log sample",
          title: "Manually log sample",
          fields: "Order ID\nClient\nMatrix",
          requiredFields: ["Order ID", "Matrix"],
        },
      ]),
    );
    expect(readLogSampleRequiredFields()).toEqual(["Order ID", "Matrix"]);
  });

  it("treats an empty required list as no mandatory fields", () => {
    localStorage.setItem(
      workflowScreensKey("wf-home"),
      JSON.stringify([
        {
          id: "operations-home-log",
          name: "Log sample",
          title: "Manually log sample",
          fields: "Order ID\nClient",
          requiredFields: [],
        },
      ]),
    );
    expect(readLogSampleRequiredFields()).toEqual([]);
  });

  it("reports blank mandatory values", () => {
    expect(missingRequiredFields({ "Order ID": "ORD-1", Client: "  ", Tests: "Assay" }, ["Order ID", "Client", "Tests"])).toEqual(["Client"]);
  });
});
