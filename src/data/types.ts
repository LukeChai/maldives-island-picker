import { z } from "zod";

export const transferModes = [
  "speedboat",
  "seaplane",
  "domestic-flight-plus-speedboat",
] as const;

export const roomTags = [
  "beachfront",
  "overwater",
  "private-pool",
  "water-slide",
  "two-bedroom",
  "glass-floor",
] as const;

export const mealPlans = ["BB", "HB", "FB", "AI"] as const;

export const preferenceKeys = [
  "beach",
  "snorkel",
  "quiet",
  "honeymoon",
  "family",
  "design",
  "value",
] as const;

export const transferModeSchema = z.enum(transferModes);
export const roomTagSchema = z.enum(roomTags);
export const mealPlanSchema = z.enum(mealPlans);
export const preferenceKeySchema = z.enum(preferenceKeys);

export type TransferMode = z.infer<typeof transferModeSchema>;
export type RoomTag = z.infer<typeof roomTagSchema>;
export type MealPlan = z.infer<typeof mealPlanSchema>;
export type PreferenceKey = z.infer<typeof preferenceKeySchema>;
export type StarRating = 4 | 5;
export type Positioning = "value" | "premium" | "luxury";
export type KidsPolicy = "family" | "adults-only";
export type TransferFee = "included" | "extra" | "confirm";
export type SeasonMode = "peak" | "low";

export interface BudgetRange {
  min: number;
  max: number;
}

export interface SeasonalBudget {
  low: BudgetRange;
  peak: BudgetRange;
  transferFee: TransferFee;
}

const budgetRangeSchema = z.object({
  min: z.number().nonnegative(),
  max: z.number().nonnegative(),
});

export const islandSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    nameZh: z.string().min(1),
    atoll: z.string().min(1),
    atollZh: z.string().min(1),
    region: z.enum(["北部", "中部", "南部"]),
    coordinates: z.object({
      lng: z.number().min(72).max(74.5),
      lat: z.number().min(-1).max(8),
    }),
    starRating: z.union([z.literal(4), z.literal(5)]),
    positioning: z.enum(["value", "premium", "luxury"]),
    transfer: z.object({
      mode: transferModeSchema,
      minutes: z.number().positive(),
      note: z.string().min(1),
    }),
    budget: z.object({
      low: budgetRangeSchema,
      peak: budgetRangeSchema,
      transferFee: z.enum(["included", "extra", "confirm"]),
    }),
    grades: z.object({
      beach: z.number().min(1).max(5),
      snorkel: z.number().min(1).max(5),
      lagoon: z.number().min(1).max(5),
      quiet: z.number().min(1).max(5),
      family: z.number().min(1).max(5),
      honeymoon: z.number().min(1).max(5),
      design: z.number().min(1).max(5),
    }),
    houseReef: z.boolean(),
    roomTags: z.array(roomTagSchema).min(1),
    signatureRoom: z.string().min(1),
    mealPlans: z.array(mealPlanSchema).min(1),
    kidsPolicy: z.enum(["family", "adults-only"]),
    bestFor: z.array(z.string()).min(1),
    notFor: z.array(z.string()).min(1),
    highlights: z.array(z.string()).min(1),
    tradeoffs: z.array(z.string()).min(1),
    officialUrl: z.string().url(),
    verifiedAt: z.string().date(),
  })
  .refine((island) => island.budget.low.max <= island.budget.peak.max, {
    message: "Low-season budget should not exceed peak-season budget",
    path: ["budget"],
  });

export type Island = z.infer<typeof islandSchema>;

export interface FilterState {
  query: string;
  budget: number;
  season: SeasonMode;
  stars: StarRating[];
  transfers: TransferMode[];
  mealPlans: MealPlan[];
  rooms: RoomTag[];
  familyOnly: boolean;
  houseReefOnly: boolean;
  preferences: PreferenceKey[];
}

export interface MatchResult {
  island: Island;
  score: number | null;
  reasons: string[];
  tradeoffs: string[];
  excludedReasons: string[];
  isMatch: boolean;
}

export const preferenceLabels: Record<PreferenceKey, string> = {
  beach: "沙滩质量",
  snorkel: "浮潜环境",
  quiet: "安静私密",
  honeymoon: "蜜月氛围",
  family: "亲子友好",
  design: "设计感",
  value: "性价比",
};

export const roomLabels: Record<RoomTag, string> = {
  beachfront: "沙滩别墅",
  overwater: "水上别墅",
  "private-pool": "私人泳池",
  "water-slide": "滑梯房",
  "two-bedroom": "两卧家庭房",
  "glass-floor": "玻璃地板",
};

export const mealLabels: Record<MealPlan, string> = {
  BB: "早餐",
  HB: "半餐",
  FB: "全餐",
  AI: "一价全包",
};

export const transferLabels: Record<TransferMode, string> = {
  speedboat: "快艇",
  seaplane: "水上飞机",
  "domestic-flight-plus-speedboat": "内飞 + 快艇",
};

export const transferFeeLabels: Record<TransferFee, string> = {
  included: "上岛费用已含",
  extra: "上岛费用另付",
  confirm: "上岛费用需确认",
};

export const positioningLabels: Record<Positioning, string> = {
  value: "入门度假",
  premium: "中高端",
  luxury: "奢华度假",
};
