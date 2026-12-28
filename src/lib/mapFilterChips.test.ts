import { describe, expect, it } from "vitest";
import type { FilterState } from "../data/types";
import { createDefaultFilters } from "./filter";
import { getMapFilterChips } from "./mapFilterChips";

function filtersWith(overrides: Partial<FilterState>): FilterState {
  return { ...createDefaultFilters(80_000), ...overrides };
}

describe("map filter chips", () => {
  it("uses one combined season and budget pill", () => {
    const filters = filtersWith({
      season: "peak",
      budget: 12_000,
      stars: [5],
    });

    const chip = getMapFilterChips(filters, 80_000)[0];

    expect(chip.label).toBe("旺季 · ≤$12,000");
    expect(chip.nextFilters).toEqual({
      ...filters,
      season: "peak",
      budget: 80_000,
    });
  });

  it("returns no chips for the default filters", () => {
    expect(
      getMapFilterChips(createDefaultFilters(80_000), 80_000),
    ).toEqual([]);
  });

  it("removes only the selected transfer mode", () => {
    const filters = filtersWith({
      transfers: ["seaplane", "speedboat"],
    });
    const chip = getMapFilterChips(filters, 80_000).find(
      (item) => item.label === "水上飞机",
    );

    expect(chip?.nextFilters.transfers).toEqual(["speedboat"]);
    expect(chip?.nextFilters.stars).toEqual(filters.stars);
  });

  const allValuesFilters = filtersWith({
    stars: [4, 5],
    transfers: ["speedboat", "seaplane", "domestic-flight-plus-speedboat"],
    mealPlans: ["BB", "HB", "FB", "AI"],
    rooms: [
      "beachfront",
      "overwater",
      "private-pool",
      "water-slide",
      "two-bedroom",
      "glass-floor",
    ],
    preferences: [
      "beach",
      "snorkel",
      "quiet",
      "honeymoon",
      "family",
      "design",
      "value",
    ],
  });

  it.each([
    ["4 星", { stars: [5] }],
    ["5 星", { stars: [4] }],
    ["快艇", { transfers: ["seaplane", "domestic-flight-plus-speedboat"] }],
    ["水上飞机", { transfers: ["speedboat", "domestic-flight-plus-speedboat"] }],
    [
      "内飞 + 快艇",
      { transfers: ["speedboat", "seaplane"] },
    ],
    ["BB · 早餐", { mealPlans: ["HB", "FB", "AI"] }],
    ["HB · 半餐", { mealPlans: ["BB", "FB", "AI"] }],
    ["FB · 全餐", { mealPlans: ["BB", "HB", "AI"] }],
    ["AI · 一价全包", { mealPlans: ["BB", "HB", "FB"] }],
    [
      "沙滩别墅",
      {
        rooms: allValuesFilters.rooms.filter(
          (room) => room !== "beachfront",
        ),
      },
    ],
    [
      "水上别墅",
      {
        rooms: allValuesFilters.rooms.filter((room) => room !== "overwater"),
      },
    ],
    [
      "私人泳池",
      {
        rooms: allValuesFilters.rooms.filter(
          (room) => room !== "private-pool",
        ),
      },
    ],
    [
      "滑梯房",
      {
        rooms: allValuesFilters.rooms.filter(
          (room) => room !== "water-slide",
        ),
      },
    ],
    [
      "两卧家庭房",
      {
        rooms: allValuesFilters.rooms.filter(
          (room) => room !== "two-bedroom",
        ),
      },
    ],
    [
      "玻璃地板",
      {
        rooms: allValuesFilters.rooms.filter(
          (room) => room !== "glass-floor",
        ),
      },
    ],
    [
      "沙滩质量",
      {
        preferences: allValuesFilters.preferences.filter(
          (preference) => preference !== "beach",
        ),
      },
    ],
    [
      "浮潜环境",
      {
        preferences: allValuesFilters.preferences.filter(
          (preference) => preference !== "snorkel",
        ),
      },
    ],
    [
      "安静私密",
      {
        preferences: allValuesFilters.preferences.filter(
          (preference) => preference !== "quiet",
        ),
      },
    ],
    [
      "蜜月氛围",
      {
        preferences: allValuesFilters.preferences.filter(
          (preference) => preference !== "honeymoon",
        ),
      },
    ],
    [
      "亲子友好",
      {
        preferences: allValuesFilters.preferences.filter(
          (preference) => preference !== "family",
        ),
      },
    ],
    [
      "设计感",
      {
        preferences: allValuesFilters.preferences.filter(
          (preference) => preference !== "design",
        ),
      },
    ],
    [
      "性价比",
      {
        preferences: allValuesFilters.preferences.filter(
          (preference) => preference !== "value",
        ),
      },
    ],
  ] as const)("removes only the selected value for %s", (label, overrides) => {
    const chip = getMapFilterChips(allValuesFilters, 80_000).find(
      (item) => item.label === label,
    );

    expect(chip?.nextFilters).toEqual({
      ...allValuesFilters,
      ...overrides,
    });
  });

  it("removes each hard filter without changing other filters", () => {
    const filters = filtersWith({
      familyOnly: true,
      houseReefOnly: true,
      preferences: ["quiet"],
    });
    const chips = getMapFilterChips(filters, 80_000);

    expect(
      chips.find((chip) => chip.label === "亲子友好")?.nextFilters,
    ).toEqual({ ...filters, familyOnly: false });
    expect(
      chips.find((chip) => chip.label === "A 级房礁")?.nextFilters,
    ).toEqual({ ...filters, houseReefOnly: false });
  });

  it("clears only the query", () => {
    const filters = filtersWith({
      query: "Ari",
      stars: [5],
    });
    const chip = getMapFilterChips(filters, 80_000).find(
      (item) => item.label === "搜索：Ari",
    );

    expect(chip?.nextFilters).toEqual({ ...filters, query: "" });
  });
});
