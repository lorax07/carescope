import { describe, expect, it } from "vitest";
import { REGIONS, REGULATIONS, regionById, regulationBySlug, regulationsFor } from "./regulations";

describe("regulatory catalog", () => {
  it("gives every regulation a region, a page, and a module", () => {
    const regionIds = new Set(REGIONS.map((region) => region.id));
    const slugs = REGULATIONS.map((item) => item.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const item of REGULATIONS) {
      expect(item.regions.length).toBeGreaterThan(0);
      expect(item.regions.every((id) => regionIds.has(id))).toBe(true);
      expect(item.modules.length).toBeGreaterThan(0);
      expect(item.about.length).toBeGreaterThan(item.summary.length / 2);
    }
  });

  it("keeps US rules in the US and shared standards in every region that uses them", () => {
    expect(regulationsFor("us").map((item) => item.code)).toContain("21 CFR 11");
    expect(regulationsFor("eu").map((item) => item.code)).not.toContain("21 CFR 11");
    expect(regulationsFor("br").map((item) => item.code)).toEqual(["ISO 17025", "ISO 15189"]);
    expect(regulationsFor("eu").map((item) => item.code)).toContain("EU Annex 11");
    expect(regulationBySlug("clia")?.regions).toEqual(["us"]);
    expect(regionById("uk")?.label).toBe("The UK");
  });
});
