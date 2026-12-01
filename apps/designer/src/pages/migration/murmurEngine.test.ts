import { describe, expect, it } from "vitest";
import { MIGRATION_TEMPLATES } from "./migrationModel";
import { connectionErrors, connectionRefused, dbTarget, fieldFlags } from "./murmurEngine";

const complete = { host: "north-oracle.lab", port: "1521", database: "SUNQUEST", username: "migrate", password: "lab-migrate" };

describe("Murmur database pairs", () => {
  it("keeps MongoDB on MongoDB and blocks a desktop landing for a warehouse", () => {
    expect(dbTarget("mongodb", "mongodb").enabled).toBe(true);
    expect(dbTarget("mongodb", "postgres").enabled).toBe(false);
    expect(dbTarget("snowflake", "access").enabled).toBe(false);
    expect(dbTarget("oracle", "sqlite").enabled).toBe(false);
    expect(dbTarget("sqlserver", "postgres").enabled).toBe(true);
    expect(dbTarget("mysql", "snowflake").enabled).toBe(true);
  });

  it("requires every connection field and refuses a known bad password", () => {
    expect(connectionErrors({ ...complete, host: "" }).host).toMatch(/required/i);
    expect(connectionErrors({ ...complete, port: "70000" }).port).toMatch(/65535/);
    expect(connectionErrors(complete)).toEqual({});
    expect(connectionRefused({ ...complete, password: "wrong" })).toMatch(/password/i);
    expect(connectionRefused(complete)).toBe("");
  });

  it("flags an unmapped phone in red and a code crosswalk in yellow", () => {
    const maps = MIGRATION_TEMPLATES[0]?.maps ?? [];
    const flags = fieldFlags(maps, "Patients");
    expect(flags.find((flag) => flag.field === "PAT_PHONE")?.level).toBe("red");
    expect(flags.find((flag) => flag.field === "PAT_SEX")?.level).toBe("yellow");
  });
});
