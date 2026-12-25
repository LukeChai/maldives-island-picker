import {
  type FilterState,
  mealPlans,
  preferenceKeys,
  roomTags,
  transferModes,
} from "../data/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeList<T extends string | number>(
  value: unknown,
  allowed: readonly T[],
  limit = allowed.length,
): T[] {
  if (!Array.isArray(value)) return [];

  return [
    ...new Set(
      value.filter((item): item is T => allowed.includes(item as T)),
    ),
  ].slice(0, limit);
}

export function sanitizeFilters(
  value: unknown,
  fallback: FilterState,
): FilterState {
  if (!isRecord(value)) return fallback;

  return {
    query:
      typeof value.query === "string" ? value.query : fallback.query,
    budget:
      typeof value.budget === "number" &&
      Number.isFinite(value.budget) &&
      value.budget > 0
        ? value.budget
        : fallback.budget,
    season:
      value.season === "low" || value.season === "peak"
        ? value.season
        : fallback.season,
    stars: sanitizeList(value.stars, [4, 5] as const),
    transfers: sanitizeList(value.transfers, transferModes),
    mealPlans: sanitizeList(value.mealPlans, mealPlans),
    rooms: sanitizeList(value.rooms, roomTags),
    familyOnly:
      typeof value.familyOnly === "boolean"
        ? value.familyOnly
        : fallback.familyOnly,
    houseReefOnly:
      typeof value.houseReefOnly === "boolean"
        ? value.houseReefOnly
        : fallback.houseReefOnly,
    preferences: sanitizeList(value.preferences, preferenceKeys, 3),
  };
}

function parseList<T extends string>(value: string | null, allowed: readonly T[]) {
  if (!value) return [];
  return value
    .split(",")
    .filter((item): item is T => allowed.includes(item as T));
}

export function stateToSearch(
  filters: FilterState,
  favorites: string[],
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
  if (favorites.length) params.set("favorites", favorites.join(","));
  return params.toString();
}

export function searchToState(
  search: string,
  fallback: FilterState,
): { filters: FilterState; favorites: string[] } {
  const params = new URLSearchParams(search);
  const filters = sanitizeFilters(
    {
      query: params.get("q") || fallback.query,
      budget: params.has("budget")
        ? Number(params.get("budget"))
        : fallback.budget,
      season: params.get("season") || fallback.season,
      stars: parseList(params.get("stars"), ["4", "5"] as const).map(Number),
      transfers: parseList(params.get("transfer"), transferModes),
      mealPlans: parseList(params.get("meals"), mealPlans),
      rooms: parseList(params.get("rooms"), roomTags),
      familyOnly: params.get("family") === "1",
      houseReefOnly: params.get("reef") === "1",
      preferences: parseList(params.get("prefs"), preferenceKeys),
    },
    fallback,
  );

  return {
    filters,
    favorites: [
      ...new Set(
        (params.get("favorites") ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ].slice(0, 5),
  };
}
