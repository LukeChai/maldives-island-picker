import {
  BedDouble,
  CalendarRange,
  Check,
  ChevronDown,
  Plane,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Utensils,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  type CSSProperties,
  type KeyboardEvent,
  useId,
  useRef,
  useState,
} from "react";
import { islands } from "../data/islands";
import {
  type FilterState,
  type MealPlan,
  type PreferenceKey,
  type RoomTag,
  type StarRating,
  type TransferMode,
  mealLabels,
  preferenceLabels,
  roomLabels,
  transferLabels,
} from "../data/types";

export interface FilterPanelProps {
  filters: FilterState;
  maxBudget: number;
  resultCount: number;
  activeCount?: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  onApply?: () => void;
}

export type FilterDockProps = FilterPanelProps;
export type FilterGroupKey =
  | "budget-season"
  | "transfer"
  | "star"
  | "meal"
  | "experience"
  | "hard-condition"
  | "room";

interface FilterGroupDefinition {
  key: FilterGroupKey;
  label: string;
  note: string;
  Icon: LucideIcon;
}

type SetFilter = <K extends keyof FilterState>(
  key: K,
  value: FilterState[K],
) => void;

const MIN_BUDGET = 2000;
const transferOptions = Object.keys(transferLabels) as TransferMode[];
const roomOptions = Object.keys(roomLabels) as RoomTag[];
const mealOptions = Object.keys(mealLabels) as MealPlan[];
const preferenceOptions = Object.keys(preferenceLabels) as PreferenceKey[];
const starOptions: StarRating[] = [4, 5];

const filterGroups: FilterGroupDefinition[] = [
  {
    key: "budget-season",
    label: "预算与季节",
    note: "2 名成人、5 天 4 晚",
    Icon: CalendarRange,
  },
  {
    key: "transfer",
    label: "上岛方式",
    note: "可多选",
    Icon: Plane,
  },
  {
    key: "star",
    label: "星级",
    note: "当前收录 4 星与 5 星",
    Icon: Star,
  },
  {
    key: "meal",
    label: "餐制",
    note: "可多选",
    Icon: Utensils,
  },
  {
    key: "experience",
    label: "最在意的体验",
    note: "偏好等权，最多选择 3 项",
    Icon: Sparkles,
  },
  {
    key: "hard-condition",
    label: "硬条件",
    note: "可组合筛选",
    Icon: ShieldCheck,
  },
  {
    key: "room",
    label: "房型",
    note: "按房型标签筛选",
    Icon: BedDouble,
  },
];

function toggleInArray<T>(items: T[], value: T) {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

function countActiveFilters(filters: FilterState, maxBudget: number) {
  return [
    filters.query.trim().length > 0,
    filters.budget < maxBudget,
    filters.season === "low",
    filters.stars.length > 0,
    filters.transfers.length > 0,
    filters.mealPlans.length > 0,
    filters.rooms.length > 0,
    filters.familyOnly,
    filters.houseReefOnly,
    filters.preferences.length > 0,
  ].filter(Boolean).length;
}

function isGroupActive(
  group: FilterGroupKey,
  filters: FilterState,
  maxBudget: number,
) {
  switch (group) {
    case "budget-season":
      return filters.budget < maxBudget || filters.season === "low";
    case "transfer":
      return filters.transfers.length > 0;
    case "star":
      return filters.stars.length > 0;
    case "meal":
      return filters.mealPlans.length > 0;
    case "experience":
      return filters.preferences.length > 0;
    case "hard-condition":
      return filters.familyOnly || filters.houseReefOnly;
    case "room":
      return filters.rooms.length > 0;
  }
}

function getGroupSummary(
  group: FilterGroupKey,
  filters: FilterState,
  maxBudget: number,
) {
  switch (group) {
    case "budget-season":
      if (filters.budget < maxBudget) {
        return `${filters.season === "peak" ? "旺季" : "淡季"} ≤$${filters.budget.toLocaleString("en-US")}`;
      }
      return filters.season === "peak" ? "旺季" : "淡季";
    case "transfer":
      return filters.transfers.length
        ? `${filters.transfers.length} 项`
        : "全部";
    case "star":
      return filters.stars.length ? `${filters.stars.length} 项` : "全部";
    case "meal":
      return filters.mealPlans.length
        ? `${filters.mealPlans.length} 项`
        : "全部";
    case "experience":
      return `${filters.preferences.length} / 3`;
    case "hard-condition": {
      const count =
        Number(filters.familyOnly) + Number(filters.houseReefOnly);
      return count ? `${count} 项` : "不限";
    }
    case "room":
      return filters.rooms.length ? `${filters.rooms.length} 项` : "全部";
  }
}

function SelectedCheck() {
  return <Check className="filter-chip-check" size={13} aria-hidden="true" />;
}

function ToggleChip({
  label,
  selected,
  onClick,
  disabled = false,
  compact = false,
  className = "",
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={[
        "filter-chip",
        compact ? "filter-chip-small" : "",
        className,
        selected ? "is-selected" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      {selected && <SelectedCheck />}
      {label}
    </button>
  );
}

function QuerySearch({
  filters,
  set,
  compact = false,
}: {
  filters: FilterState;
  set: SetFilter;
  compact?: boolean;
}) {
  return (
    <label
      className={
        compact ? "filter-search filter-search-compact" : "filter-search"
      }
    >
      <span className="filter-search-label">搜索海岛或环礁</span>
      <span className="filter-search-control">
        <Search className="filter-search-icon" size={17} aria-hidden="true" />
        <input
          type="search"
          value={filters.query}
          onChange={(event) => set("query", event.target.value)}
          placeholder="岛名、酒店或环礁"
        />
      </span>
    </label>
  );
}

function BudgetSeasonControls({
  filters,
  maxBudget,
  set,
}: {
  filters: FilterState;
  maxBudget: number;
  set: SetFilter;
}) {
  const budgetProgress =
    maxBudget > MIN_BUDGET
      ? Math.min(
          100,
          Math.max(
            0,
            ((filters.budget - MIN_BUDGET) / (maxBudget - MIN_BUDGET)) * 100,
          ),
        )
      : 100;
  const rangeStyle = {
    "--filter-budget-progress": `${budgetProgress}%`,
  } as CSSProperties;

  return (
    <div className="filter-group-controls budget-group">
      <div className="filter-group-heading">
        <div>
          <p className="filter-group-label">参考预算上限</p>
          <p className="filter-group-note">2 名成人、5 天 4 晚</p>
        </div>
        <output className="filter-budget-value" aria-live="polite">
          ${filters.budget.toLocaleString("en-US")}
        </output>
      </div>

      <div className="filter-segmented" role="group" aria-label="季节预算口径">
        <button
          type="button"
          className={
            filters.season === "peak"
              ? "filter-segment is-active"
              : "filter-segment"
          }
          aria-pressed={filters.season === "peak"}
          onClick={() => set("season", "peak")}
        >
          旺季
          <span>11-4 月</span>
        </button>
        <button
          type="button"
          className={
            filters.season === "low"
              ? "filter-segment is-active"
              : "filter-segment"
          }
          aria-pressed={filters.season === "low"}
          onClick={() => set("season", "low")}
        >
          淡季
          <span>5-10 月</span>
        </button>
      </div>

      <div className="filter-range-wrap">
        <input
          className="filter-range"
          type="range"
          min={MIN_BUDGET}
          max={maxBudget}
          step="500"
          value={filters.budget}
          style={rangeStyle}
          onChange={(event) => set("budget", Number(event.target.value))}
          aria-label="五天四晚住宿预算上限，美元"
        />
        <div className="filter-range-ends" aria-hidden="true">
          <span>$2,000</span>
          <span>${maxBudget.toLocaleString("en-US")}</span>
        </div>
      </div>
      <p className="filter-fine-print">不含上岛交通，价格用于同口径比较。</p>
    </div>
  );
}

function TransferControls({
  filters,
  set,
}: {
  filters: FilterState;
  set: SetFilter;
}) {
  return (
    <div className="filter-group-controls">
      <p className="filter-control-note">可选择一种或多种上岛方式。</p>
      <div className="filter-chip-grid">
        {transferOptions.map((mode) => {
          const selected = filters.transfers.includes(mode);
          return (
            <ToggleChip
              key={mode}
              label={transferLabels[mode]}
              selected={selected}
              onClick={() =>
                set("transfers", toggleInArray(filters.transfers, mode))
              }
            />
          );
        })}
      </div>
    </div>
  );
}

function StarControls({
  filters,
  set,
}: {
  filters: FilterState;
  set: SetFilter;
}) {
  return (
    <div className="filter-group-controls">
      <p className="filter-control-note">当前数据只收录 4 星与 5 星度假岛。</p>
      <div className="filter-chip-grid filter-chip-grid-compact">
        {starOptions.map((star) => (
          <ToggleChip
            key={star}
            label={`${star} 星`}
            selected={filters.stars.includes(star)}
            compact
            onClick={() => set("stars", toggleInArray(filters.stars, star))}
          />
        ))}
      </div>
    </div>
  );
}

function MealControls({
  filters,
  set,
}: {
  filters: FilterState;
  set: SetFilter;
}) {
  return (
    <div className="filter-group-controls">
      <p className="filter-control-note">选择你能接受的餐制方案。</p>
      <div className="filter-chip-grid filter-chip-grid-compact">
        {mealOptions.map((meal) => (
          <ToggleChip
            key={meal}
            label={mealLabels[meal]}
            selected={filters.mealPlans.includes(meal)}
            compact
            onClick={() =>
              set("mealPlans", toggleInArray(filters.mealPlans, meal))
            }
          />
        ))}
      </div>
    </div>
  );
}

function ExperienceControls({
  filters,
  set,
}: {
  filters: FilterState;
  set: SetFilter;
}) {
  return (
    <div className="filter-group-controls preference-group">
      <p className="filter-control-note">偏好等权，最多选择 3 项。</p>
      <div className="filter-chip-grid preference-chip-grid">
        {preferenceOptions.map((preference) => {
          const selected = filters.preferences.includes(preference);
          const maxed = filters.preferences.length >= 3 && !selected;
          return (
            <ToggleChip
              key={preference}
              label={preferenceLabels[preference]}
              selected={selected}
              disabled={maxed}
              className="filter-chip-preference"
              onClick={() =>
                set(
                  "preferences",
                  selected
                    ? filters.preferences.filter(
                        (item) => item !== preference,
                      )
                    : [...filters.preferences, preference],
                )
              }
            />
          );
        })}
      </div>
      <p className="filter-fine-print">未选择偏好时，结果按编辑推荐排序。</p>
    </div>
  );
}

function HardConditionControls({
  filters,
  set,
}: {
  filters: FilterState;
  set: SetFilter;
}) {
  return (
    <div className="filter-group-controls">
      <p className="filter-control-note">只保留必须满足的住宿条件。</p>
      <div className="filter-check-list">
        <label className="filter-check-row">
          <span>
            <strong>亲子友好</strong>
            <small>只看接受儿童入住的岛</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={filters.familyOnly}
            onChange={(event) => set("familyOnly", event.target.checked)}
          />
        </label>
        <label className="filter-check-row">
          <span>
            <strong>明确房礁</strong>
            <small>只看有可用房礁记录的岛</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={filters.houseReefOnly}
            onChange={(event) => set("houseReefOnly", event.target.checked)}
          />
        </label>
      </div>
    </div>
  );
}

function RoomControls({
  filters,
  set,
}: {
  filters: FilterState;
  set: SetFilter;
}) {
  return (
    <div className="filter-group-controls">
      <p className="filter-control-note">可组合选择想要的房型标签。</p>
      <div className="filter-chip-grid filter-chip-grid-compact">
        {roomOptions.map((room) => (
          <ToggleChip
            key={room}
            label={roomLabels[room]}
            selected={filters.rooms.includes(room)}
            compact
            onClick={() => set("rooms", toggleInArray(filters.rooms, room))}
          />
        ))}
      </div>
    </div>
  );
}

function FilterGroupControls({
  group,
  filters,
  maxBudget,
  set,
}: {
  group: FilterGroupKey;
  filters: FilterState;
  maxBudget: number;
  set: SetFilter;
}) {
  switch (group) {
    case "budget-season":
      return (
        <BudgetSeasonControls
          filters={filters}
          maxBudget={maxBudget}
          set={set}
        />
      );
    case "transfer":
      return <TransferControls filters={filters} set={set} />;
    case "star":
      return <StarControls filters={filters} set={set} />;
    case "meal":
      return <MealControls filters={filters} set={set} />;
    case "experience":
      return <ExperienceControls filters={filters} set={set} />;
    case "hard-condition":
      return <HardConditionControls filters={filters} set={set} />;
    case "room":
      return <RoomControls filters={filters} set={set} />;
  }
}

function useFilterGroupState(
  initialOpenGroup: FilterGroupKey | null = "budget-season",
) {
  const id = useId();
  const [openGroup, setOpenGroup] =
    useState<FilterGroupKey | null>(initialOpenGroup);
  const triggerRefs = useRef<
    Partial<Record<FilterGroupKey, HTMLButtonElement | null>>
  >({});

  const closeGroup = (group: FilterGroupKey, restoreFocus = true) => {
    setOpenGroup(null);
    if (restoreFocus) {
      window.requestAnimationFrame(() => triggerRefs.current[group]?.focus());
    }
  };

  const handlePanelEscape = (
    event: KeyboardEvent<HTMLDivElement>,
    group: FilterGroupKey,
  ) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    closeGroup(group);
  };

  return {
    id,
    openGroup,
    setOpenGroup,
    triggerRefs,
    closeGroup,
    handlePanelEscape,
  };
}

export function FilterPanel({
  filters,
  maxBudget,
  resultCount,
  activeCount,
  onChange,
  onReset,
  onApply,
}: FilterPanelProps) {
  const {
    id,
    openGroup,
    setOpenGroup,
    triggerRefs,
    closeGroup,
    handlePanelEscape,
  } = useFilterGroupState();
  const visibleActiveCount =
    activeCount ?? countActiveFilters(filters, maxBudget);

  const set: SetFilter = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <aside className="filter-rail" aria-label="选岛筛选">
      <div className="filter-rail-body">
        <header className="filter-rail-intro">
          <div className="filter-rail-heading">
            <div>
              <p className="filter-eyebrow">筛选条件</p>
              <h2>筛选海岛</h2>
            </div>
            <span
              className="filter-result-count"
              aria-live="polite"
              aria-atomic="true"
            >
              <strong>{resultCount}</strong>
              <span>/ {islands.length} 座</span>
            </span>
          </div>
          <p className="filter-lead">
            按预算、上岛方式和住宿条件，找到更合拍的岛。
          </p>
        </header>

        <QuerySearch filters={filters} set={set} />

        <div className="filter-group-list">
          {filterGroups.map((group) => {
            const open = openGroup === group.key;
            const panelId = `${id}-${group.key}-panel`;
            const summary = getGroupSummary(group.key, filters, maxBudget);
            const active = isGroupActive(group.key, filters, maxBudget);
            const Icon = group.Icon;

            return (
              <section
                className={[
                  "filter-group",
                  "filter-accordion",
                  open ? "is-open" : "",
                  active ? "is-active" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                key={group.key}
              >
                <button
                  ref={(node) => {
                    triggerRefs.current[group.key] = node;
                  }}
                  type="button"
                  className="filter-group-toggle"
                  aria-expanded={open}
                  aria-controls={panelId}
                  aria-label={`${group.label}，${summary}`}
                  onClick={() =>
                    setOpenGroup((current) =>
                      current === group.key ? null : group.key,
                    )
                  }
                >
                  <span className="filter-group-icon" aria-hidden="true">
                    <Icon size={16} />
                  </span>
                  <span className="filter-group-copy">
                    <strong>{group.label}</strong>
                    <small>{group.note}</small>
                  </span>
                  <span
                    className={
                      active
                        ? "filter-group-summary is-active"
                        : "filter-group-summary"
                    }
                  >
                    {summary}
                  </span>
                  <ChevronDown
                    className={open ? "filter-group-chevron is-open" : "filter-group-chevron"}
                    size={16}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id={panelId}
                  className="filter-group-panel"
                  role="region"
                  aria-label={`${group.label}筛选`}
                  hidden={!open}
                  onKeyDown={(event) => handlePanelEscape(event, group.key)}
                >
                  {open && (
                    <FilterGroupControls
                      group={group.key}
                      filters={filters}
                      maxBudget={maxBudget}
                      set={set}
                    />
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <footer className="filter-footer">
        <div className="filter-footer-summary">
          <span>{visibleActiveCount} 项条件</span>
          <strong>
            {resultCount} / {islands.length} 座符合
          </strong>
        </div>
        <div className="filter-footer-actions">
          <button
            type="button"
            className="filter-reset"
            onClick={onReset}
            aria-label="清空全部筛选条件"
          >
            <RotateCcw size={15} aria-hidden="true" />
            清空
          </button>
          {onApply && (
            <button type="button" className="filter-apply" onClick={onApply}>
              查看 {resultCount} 座岛
            </button>
          )}
        </div>
      </footer>
    </aside>
  );
}

/**
 * Content-only filter dock. Mount this inside App's existing `.filter-dock`
 * placement wrapper; the wrapper owns fixed/absolute positioning.
 */
export function FilterDock({
  filters,
  maxBudget,
  resultCount,
  activeCount,
  onChange,
  onReset,
  onApply,
}: FilterDockProps) {
  const {
    id,
    openGroup,
    setOpenGroup,
    triggerRefs,
    closeGroup,
    handlePanelEscape,
  } = useFilterGroupState(null);
  const visibleActiveCount =
    activeCount ?? countActiveFilters(filters, maxBudget);
  const activeDefinition =
    filterGroups.find((group) => group.key === openGroup) ?? null;
  const ActiveGroupIcon = activeDefinition?.Icon;
  const panelId = `${id}-dock-panel`;
  const set: SetFilter = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <aside
      className="filter-workbench-dock"
      aria-label="选岛筛选工具"
    >
      <div className="filter-workbench-dock__rail">
        <QuerySearch filters={filters} set={set} compact />

        <div
          className="filter-dock-group-list"
          role="group"
          aria-label="筛选分组"
        >
          {filterGroups.map((group) => {
            const open = openGroup === group.key;
            const summary = getGroupSummary(group.key, filters, maxBudget);
            const active = isGroupActive(group.key, filters, maxBudget);
            const Icon = group.Icon;

            return (
              <button
                ref={(node) => {
                  triggerRefs.current[group.key] = node;
                }}
                type="button"
                className={[
                  "filter-dock-group-trigger",
                  open ? "is-open" : "",
                  active ? "is-active" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                key={group.key}
                aria-expanded={open}
                aria-controls={panelId}
                aria-label={`${group.label}，${summary}`}
                onClick={() =>
                  setOpenGroup((current) =>
                    current === group.key ? null : group.key,
                  )
                }
              >
                <Icon size={15} aria-hidden="true" />
                <span>{group.label}</span>
                <strong>{summary}</strong>
              </button>
            );
          })}
        </div>

        <div className="filter-workbench-dock__meta">
          <span>{visibleActiveCount} 项</span>
          <strong aria-live="polite" aria-atomic="true">
            {resultCount} / {islands.length}
          </strong>
        </div>
      </div>

      <div
        id={panelId}
        className="filter-dock-popover"
        role="region"
        aria-label={
          activeDefinition ? `${activeDefinition.label}筛选` : "筛选内容"
        }
        hidden={!activeDefinition}
        onKeyDown={(event) => {
          if (openGroup) handlePanelEscape(event, openGroup);
        }}
      >
        {activeDefinition && openGroup && (
          <>
            <header className="filter-dock-popover__heading">
              <span className="filter-group-icon" aria-hidden="true">
                {ActiveGroupIcon && <ActiveGroupIcon size={17} />}
              </span>
              <div>
                <h2>{activeDefinition.label}</h2>
                <p>{activeDefinition.note}</p>
              </div>
              <button
                type="button"
                className="filter-dock-popover__close"
                aria-label={`关闭${activeDefinition.label}筛选`}
                onClick={() => closeGroup(openGroup)}
              >
                <X size={17} aria-hidden="true" />
              </button>
            </header>
            <div className="filter-dock-popover__body">
              <FilterGroupControls
                group={openGroup}
                filters={filters}
                maxBudget={maxBudget}
                set={set}
              />
            </div>
            <footer className="filter-dock-popover__footer">
              <span>
                <strong>{resultCount}</strong> / {islands.length} 座符合
              </span>
              <div>
                <button
                  type="button"
                  className="filter-reset"
                  onClick={onReset}
                  aria-label="清空全部筛选条件"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  清空
                </button>
                {onApply && (
                  <button
                    type="button"
                    className="filter-dock-apply"
                    onClick={onApply}
                  >
                    查看 {resultCount} 座岛
                  </button>
                )}
              </div>
            </footer>
          </>
        )}
      </div>
    </aside>
  );
}
