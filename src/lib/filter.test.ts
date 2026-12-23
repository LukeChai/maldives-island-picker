import { describe, expect, it } from "vitest";
import { islands } from "../data/islands";
import {
  applyFilters,
  createDefaultFilters,
  getExcludedReasons,
  scoreIsland,
} from "./filter";

describe("island filtering and scoring", () => {
  const defaults = createDefaultFilters(50_000);

  it("excludes a resort when its lowest peak-season price exceeds the cap", () => {
    const island = islands[0];
    const filters = {
      ...defaults,
      budget: island.budget.peak.min - 1,
    };

    expect(getExcludedReasons(island, filters)).toContain(
      "旺季参考价已超出预算",
    );
    expect(scoreIsland(island, filters).isMatch).toBe(false);
  });

  it("matches Chinese names, English names, and atolls with the same query", () => {
    const island = islands[0];

    for (const query of [island.nameZh, island.name, island.atollZh]) {
      expect(
        getExcludedReasons(island, { ...defaults, query }),
      ).not.toContain("与搜索词不匹配");
    }
  });

  it("applies room, family, and house-reef requirements as hard filters", () => {
    const adultsOnly = islands.find(
      (island) => island.kidsPolicy === "adults-only",
    );
    const islandWithoutReef = islands.find((island) => !island.houseReef);
    expect(adultsOnly).toBeDefined();
    expect(islandWithoutReef).toBeDefined();

    expect(
      getExcludedReasons(adultsOnly!, { ...defaults, familyOnly: true }),
    ).toContain("该岛不接受儿童");
    expect(
      getExcludedReasons(islandWithoutReef!, {
        ...defaults,
        houseReefOnly: true,
      }),
    ).toContain("没有明确可用的房礁");
    expect(
      getExcludedReasons(islands[0], {
        ...defaults,
        rooms: ["room-that-does-not-exist" as never],
      }),
    ).toContain("缺少所需房型标签");
  });

  it("sorts matching resorts by equal-weight preference score", () => {
    const filters = {
      ...defaults,
      budget: 50_000,
      preferences: ["beach", "snorkel"] as const,
    };
    const results = applyFilters(islands, {
      ...filters,
      preferences: [...filters.preferences],
    });
    const matched = results.filter((result) => result.isMatch);

    expect(matched.length).toBeGreaterThan(0);
    for (let index = 1; index < matched.length; index += 1) {
      expect(matched[index - 1].score ?? -1).toBeGreaterThanOrEqual(
        matched[index].score ?? -1,
      );
    }
  });
});
