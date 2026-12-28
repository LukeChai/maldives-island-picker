import {
  type FilterState,
  mealLabels,
  preferenceLabels,
  roomLabels,
  transferLabels,
} from "../data/types";

export interface MapFilterChip {
  id: string;
  label: string;
  nextFilters: FilterState;
}

const seasonLabels: Record<FilterState["season"], string> = {
  peak: "旺季",
  low: "淡季",
};

export function getMapFilterChips(
  filters: FilterState,
  maxBudget: number,
): MapFilterChip[] {
  const chips: MapFilterChip[] = [];
  const query = filters.query.trim();

  if (query) {
    chips.push({
      id: "query",
      label: `搜索：${query}`,
      nextFilters: { ...filters, query: "" },
    });
  }

  if (filters.season !== "peak" || filters.budget < maxBudget) {
    chips.push({
      id: "season-budget",
      label: `${seasonLabels[filters.season]} · ≤$${filters.budget.toLocaleString("en-US")}`,
      nextFilters: {
        ...filters,
        season: "peak",
        budget: maxBudget,
      },
    });
  }

  for (const star of filters.stars) {
    chips.push({
      id: `star-${star}`,
      label: `${star} 星`,
      nextFilters: {
        ...filters,
        stars: filters.stars.filter((value) => value !== star),
      },
    });
  }

  for (const transfer of filters.transfers) {
    chips.push({
      id: `transfer-${transfer}`,
      label: transferLabels[transfer],
      nextFilters: {
        ...filters,
        transfers: filters.transfers.filter((value) => value !== transfer),
      },
    });
  }

  for (const mealPlan of filters.mealPlans) {
    chips.push({
      id: `meal-${mealPlan}`,
      label: `${mealPlan} · ${mealLabels[mealPlan]}`,
      nextFilters: {
        ...filters,
        mealPlans: filters.mealPlans.filter((value) => value !== mealPlan),
      },
    });
  }

  for (const room of filters.rooms) {
    chips.push({
      id: `room-${room}`,
      label: roomLabels[room],
      nextFilters: {
        ...filters,
        rooms: filters.rooms.filter((value) => value !== room),
      },
    });
  }

  if (filters.familyOnly) {
    chips.push({
      id: "family-only",
      label: "亲子友好",
      nextFilters: { ...filters, familyOnly: false },
    });
  }

  if (filters.houseReefOnly) {
    chips.push({
      id: "house-reef-only",
      label: "A 级房礁",
      nextFilters: { ...filters, houseReefOnly: false },
    });
  }

  for (const preference of filters.preferences) {
    chips.push({
      id: `preference-${preference}`,
      label: preferenceLabels[preference],
      nextFilters: {
        ...filters,
        preferences: filters.preferences.filter(
          (value) => value !== preference,
        ),
      },
    });
  }

  return chips;
}
