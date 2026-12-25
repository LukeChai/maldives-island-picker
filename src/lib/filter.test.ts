import { describe, expect, it } from "vitest";
import { islands } from "../data/islands";
import {
  applyFilters,
  createDefaultFilters,
  getExcludedReasons,
  getRecoverySuggestions,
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

  it("offers only additive one-step recovery suggestions", () => {
    const filters = {
      ...defaults,
      query: "definitely-no-resort",
    };
    const suggestions = getRecoverySuggestions(islands, filters);

    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.length).toBeLessThanOrEqual(3);
    for (const suggestion of suggestions) {
      expect(suggestion.addedMatches).toBeGreaterThan(0);
      expect(
        applyFilters(islands, suggestion.updatedFilters).filter(
          (result) => result.isMatch,
        ).length,
      ).toBe(
        applyFilters(islands, filters).filter((result) => result.isMatch)
          .length + suggestion.addedMatches,
      );
    }
  });

  it("finds a higher budget threshold when the nearest one cannot match", () => {
    const target = [...islands].sort(
      (left, right) => right.budget.peak.min - left.budget.peak.min,
    )[0];
    const lowestOtherMinimum = Math.min(
      ...islands
        .filter((island) => island.id !== target.id)
        .map((island) => island.budget.peak.min),
    );
    const filters = {
      ...defaults,
      query: target.name,
      budget: lowestOtherMinimum - 500,
    };

    const suggestions = getRecoverySuggestions(islands, filters);
    const budgetSuggestion = suggestions.find(
      (suggestion) => suggestion.id === "raise-budget",
    );

    expect(budgetSuggestion).toBeDefined();
    expect(budgetSuggestion?.updatedFilters.budget).toBeGreaterThanOrEqual(
      target.budget.peak.min,
    );
    expect(budgetSuggestion?.addedMatches).toBeGreaterThan(0);
  });
});
