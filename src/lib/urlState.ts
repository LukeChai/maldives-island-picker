import {
  type FilterState,
  mealPlans,
  preferenceKeys,
  roomTags,
  transferModes,
} from "../data/types";

function parseList<T extends string>(value: string | null, allowed: readonly T[]) {
  if (!value) return [];
  return value
    .split(",")
    .filter((item): item is T => allowed.includes(item as T));
}

export function stateToSearch(
  filters: FilterState,
  shortlist: string[],
): string {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  params.set("budget", String(filters.budget));
  params.set("season", filters.season);
  if (filters.stars.length) params.set("stars", filters.stars.join(","));
  if (filters.transfers.length)
    params.set("transfer", filters.transfers.join(","));
  if (filters.mealPlans.length)
    params.set("meals", filters.mealPlans.join(","));
  if (filters.rooms.length) params.set("rooms", filters.rooms.join(","));
  if (filters.familyOnly) params.set("family", "1");
  if (filters.houseReefOnly) params.set("reef", "1");
  if (filters.preferences.length)
    params.set("prefs", filters.preferences.join(","));
  if (shortlist.length) params.set("list", shortlist.join(","));
  return params.toString();
}

export function searchToState(
  search: string,
  fallback: FilterState,
): { filters: FilterState; shortlist: string[] } {
  const params = new URLSearchParams(search);
  const budget = Number(params.get("budget"));
  const season = params.get("season");
  const stars = parseList(params.get("stars"), ["4", "5"] as const).map(
    Number,
  ) as Array<4 | 5>;

  return {
    filters: {
      query: params.get("q") ?? fallback.query,
      budget: Number.isFinite(budget) && budget > 0 ? budget : fallback.budget,
      season: season === "low" || season === "peak" ? season : fallback.season,
      stars,
      transfers: parseList(params.get("transfer"), transferModes),
      mealPlans: parseList(params.get("meals"), mealPlans),
      rooms: parseList(params.get("rooms"), roomTags),
      familyOnly: params.get("family") === "1",
      houseReefOnly: params.get("reef") === "1",
      preferences: parseList(params.get("prefs"), preferenceKeys).slice(0, 3),
    },
    shortlist: (params.get("list") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 5),
  };
}
