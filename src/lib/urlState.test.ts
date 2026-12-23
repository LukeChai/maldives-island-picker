import { describe, expect, it } from "vitest";
import { createDefaultFilters } from "./filter";
import { searchToState, stateToSearch } from "./urlState";

describe("shareable URL state", () => {
  it("round-trips filters and a shortlist through the query string", () => {
    const fallback = createDefaultFilters(50_000);
    const filters = {
      ...fallback,
      query: "Ari",
      budget: 14_500,
      season: "low" as const,
      stars: [5 as const],
      transfers: ["seaplane" as const],
      mealPlans: ["HB" as const, "AI" as const],
      rooms: ["overwater" as const],
      familyOnly: true,
      houseReefOnly: true,
      preferences: ["snorkel" as const, "quiet" as const],
    };

    const search = stateToSearch(filters, ["bandos", "villa-nautica"]);
    expect(searchToState(search, fallback)).toEqual({
      filters,
      shortlist: ["bandos", "villa-nautica"],
    });
  });

  it("sanitizes unknown options and caps shared shortlists at five", () => {
    const fallback = createDefaultFilters(50_000);
    const state = searchToState(
      "?budget=oops&season=monsoon&stars=3%2C4%2C5&transfer=rocket&prefs=beach%2Cunknown&list=a%2Cb%2Cc%2Cd%2Ce%2Cf",
      fallback,
    );

    expect(state.filters.budget).toBe(fallback.budget);
    expect(state.filters.season).toBe(fallback.season);
    expect(state.filters.stars).toEqual([4, 5]);
    expect(state.filters.transfers).toEqual([]);
    expect(state.filters.preferences).toEqual(["beach"]);
    expect(state.shortlist).toHaveLength(5);
  });
});
