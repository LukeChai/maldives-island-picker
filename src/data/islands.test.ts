import { describe, expect, it } from "vitest";
import { islands } from "./islands";
import { islandSchema } from "./types";

describe("curated island data", () => {
  it("contains 36 unique resort records that pass the shared schema", () => {
    expect(islands).toHaveLength(36);
    expect(() => islandSchema.array().parse(islands)).not.toThrow();

    const ids = islands.map((island) => island.id);
    const names = islands.map((island) => island.name);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(names).size).toBe(names.length);
  });

  it("keeps all records on one verification date and within Maldives waters", () => {
    const verificationDates = new Set(
      islands.map((island) => island.verifiedAt),
    );

    expect(verificationDates).toEqual(new Set(["2026-12-23"]));
    for (const island of islands) {
      expect(island.coordinates.lng).toBeGreaterThanOrEqual(72);
      expect(island.coordinates.lng).toBeLessThanOrEqual(74.5);
      expect(island.coordinates.lat).toBeGreaterThanOrEqual(-1);
      expect(island.coordinates.lat).toBeLessThanOrEqual(8);
      expect(island.officialUrl).toMatch(/^https:\/\//);
    }
  });
});
