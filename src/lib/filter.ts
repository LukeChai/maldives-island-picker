import {
  type FilterState,
  type Island,
  type MatchResult,
  type PreferenceKey,
  preferenceLabels,
} from "../data/types";

const preferenceGradeKey: Record<
  Exclude<PreferenceKey, "value">,
  keyof Island["grades"]
> = {
  beach: "beach",
  snorkel: "snorkel",
  quiet: "quiet",
  honeymoon: "honeymoon",
  family: "family",
  design: "design",
};

const positioningValue = {
  value: 5,
  premium: 3.5,
  luxury: 2.2,
};

export function createDefaultFilters(peakMax = 26000): FilterState {
  return {
    query: "",
    budget: Math.ceil(peakMax / 500) * 500,
    season: "peak",
    stars: [],
    transfers: [],
    mealPlans: [],
    rooms: [],
    familyOnly: false,
    houseReefOnly: false,
    preferences: [],
  };
}

function budgetFor(island: Island, season: FilterState["season"]) {
  return island.budget[season];
}

function matchesQuery(island: Island, query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return [
    island.name,
    island.nameZh,
    island.atoll,
    island.atollZh,
    island.signatureRoom,
    ...island.bestFor,
  ].some((value) => value.toLowerCase().includes(normalized));
}

export function getExcludedReasons(
  island: Island,
  filters: FilterState,
): string[] {
  const reasons: string[] = [];
  const budget = budgetFor(island, filters.season);

  if (!matchesQuery(island, filters.query)) {
    reasons.push("与搜索词不匹配");
  }
  if (budget.min > filters.budget) {
    reasons.push(
      `${filters.season === "peak" ? "旺季" : "淡季"}参考价已超出预算`,
    );
  }
  if (filters.stars.length && !filters.stars.includes(island.starRating)) {
    reasons.push(`不是 ${filters.stars.join(" / ")} 星岛`);
  }
  if (
    filters.transfers.length &&
    !filters.transfers.includes(island.transfer.mode)
  ) {
    reasons.push("上岛交通方式不符合");
  }
  if (
    filters.mealPlans.length &&
    !filters.mealPlans.some((plan) => island.mealPlans.includes(plan))
  ) {
    reasons.push("没有所选餐制");
  }
  if (
    filters.rooms.length &&
    !filters.rooms.every((room) => island.roomTags.includes(room))
  ) {
    reasons.push("缺少所需房型标签");
  }
  if (filters.familyOnly && island.kidsPolicy === "adults-only") {
    reasons.push("该岛不接受儿童");
  }
  if (filters.houseReefOnly && !island.houseReef) {
    reasons.push("没有明确可用的房礁");
  }

  return reasons;
}

function preferenceValue(island: Island, preference: PreferenceKey): number {
  if (preference === "value") {
    return positioningValue[island.positioning];
  }
  return island.grades[preferenceGradeKey[preference]];
}

function buildReasons(
  island: Island,
  filters: FilterState,
): { reasons: string[]; tradeoffs: string[] } {
  if (!filters.preferences.length) {
    return {
      reasons: [...island.bestFor.slice(0, 2), ...island.highlights.slice(0, 1)],
      tradeoffs: island.tradeoffs.slice(0, 1),
    };
  }

  const ranked = [...filters.preferences].sort(
    (a, b) => preferenceValue(island, b) - preferenceValue(island, a),
  );
  const strengths = ranked
    .filter((preference) => preferenceValue(island, preference) >= 4)
    .slice(0, 2)
    .map((preference) => `${preferenceLabels[preference]}与偏好相符`);

  return {
    reasons: strengths.length ? strengths : island.highlights.slice(0, 2),
    tradeoffs: island.tradeoffs.slice(0, 2),
  };
}

export function scoreIsland(
  island: Island,
  filters: FilterState,
): MatchResult {
  const excludedReasons = getExcludedReasons(island, filters);
  const isMatch = excludedReasons.length === 0;
  const score = filters.preferences.length
    ? Math.round(
        (filters.preferences.reduce(
          (sum, preference) => sum + preferenceValue(island, preference),
          0,
        ) /
          (filters.preferences.length * 5)) *
          100,
      )
    : null;
  const { reasons, tradeoffs } = buildReasons(island, filters);

  return {
    island,
    score,
    reasons,
    tradeoffs,
    excludedReasons,
    isMatch,
  };
}

export function applyFilters(
  islands: Island[],
  filters: FilterState,
): MatchResult[] {
  return islands
    .map((island) => scoreIsland(island, filters))
    .sort((a, b) => {
      if (a.isMatch !== b.isMatch) return a.isMatch ? -1 : 1;
      if ((a.score ?? -1) !== (b.score ?? -1)) {
        return (b.score ?? -1) - (a.score ?? -1);
      }
      return a.island.name.localeCompare(b.island.name);
    });
}

export interface RecoverySuggestion {
  id: string;
  label: string;
  updatedFilters: FilterState;
  addedMatches: number;
}

function matchCount(islands: Island[], filters: FilterState) {
  return islands.filter((island) => scoreIsland(island, filters).isMatch)
    .length;
}

export function getRecoverySuggestions(
  islands: Island[],
  filters: FilterState,
): RecoverySuggestion[] {
  const currentCount = matchCount(islands, filters);
  const suggestions: RecoverySuggestion[] = [];
  const addSuggestion = (
    id: string,
    label: string,
    updatedFilters: FilterState,
  ) => {
    const addedMatches = matchCount(islands, updatedFilters) - currentCount;
    if (addedMatches <= 0) return;
    suggestions.push({ id, label, updatedFilters, addedMatches });
  };

  const hideReasonLabels = new Set<string>();
  const budgetThresholds = [
    ...new Set(
      islands
        .map((island) => island.budget[filters.season].min)
        .filter((minimum) => minimum > filters.budget)
        .map((minimum) => Math.ceil(minimum / 500) * 500),
    ),
  ].sort((a, b) => a - b);

  for (const budget of budgetThresholds) {
    const updatedFilters = { ...filters, budget };
    if (matchCount(islands, updatedFilters) <= currentCount) continue;

    addSuggestion(
      "raise-budget",
      `把预算放宽到 $${budget.toLocaleString("en-US")}`,
      updatedFilters,
    );
    break;
  }

  if (filters.season === "peak") {
    addSuggestion("switch-low-season", "改看淡季价格", {
      ...filters,
      season: "low",
    });
  }

  if (filters.query) {
    addSuggestion("clear-query", "清除搜索词", { ...filters, query: "" });
  }
  if (filters.stars.length) {
    addSuggestion("clear-stars", "不限星级", { ...filters, stars: [] });
  }
  if (filters.transfers.length) {
    addSuggestion("clear-transfers", "不限上岛方式", {
      ...filters,
      transfers: [],
    });
  }
  if (filters.mealPlans.length) {
    addSuggestion("clear-meals", "不限餐制", { ...filters, mealPlans: [] });
  }
  if (filters.rooms.length) {
    addSuggestion("clear-rooms", "不限房型标签", { ...filters, rooms: [] });
  }
  if (filters.familyOnly) {
    addSuggestion("clear-family", "不限制儿童入住", {
      ...filters,
      familyOnly: false,
    });
  }
  if (filters.houseReefOnly) {
    addSuggestion("clear-reef", "不要求明确房礁", {
      ...filters,
      houseReefOnly: false,
    });
  }

  return suggestions
    .filter((suggestion) => {
      const key = JSON.stringify(suggestion.updatedFilters);
      if (hideReasonLabels.has(key)) return false;
      hideReasonLabels.add(key);
      return true;
    })
    .sort(
      (a, b) =>
        b.addedMatches - a.addedMatches || a.id.localeCompare(b.id),
    )
    .slice(0, 3);
}

export function maxPeakBudget(islands: Island[]) {
  return Math.max(...islands.map((island) => island.budget.peak.max));
}
