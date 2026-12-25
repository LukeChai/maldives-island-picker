import {
  Check,
  ChevronDown,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { type CSSProperties, useId, useState } from "react";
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

interface FilterPanelProps {
  filters: FilterState;
  maxBudget: number;
  resultCount: number;
  activeCount?: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  onApply?: () => void;
}

const MIN_BUDGET = 2000;
const transferOptions = Object.keys(transferLabels) as TransferMode[];
const roomOptions = Object.keys(roomLabels) as RoomTag[];
const mealOptions = Object.keys(mealLabels) as MealPlan[];
const preferenceOptions = Object.keys(preferenceLabels) as PreferenceKey[];
const starOptions: StarRating[] = [4, 5];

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

function SelectedCheck() {
  return <Check className="filter-chip-check" size={13} aria-hidden="true" />;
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
  const [advancedOpen, setAdvancedOpen] = useState(
    () => filters.rooms.length > 0,
  );
  const advancedPanelId = useId();
  const visibleActiveCount =
    activeCount ?? countActiveFilters(filters, maxBudget);
  const hardConditionCount =
    Number(filters.familyOnly) + Number(filters.houseReefOnly);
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

  const set = <K extends keyof FilterState>(
    key: K,
    value: FilterState[K],
  ) => onChange({ ...filters, [key]: value });

  return (
    <aside className="filter-rail" aria-label="选岛筛选">
      <div className="filter-rail-body">
        <header className="filter-rail-intro">
          <div className="filter-rail-heading">
            <h2>筛选海岛</h2>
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

        <label className="filter-search">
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

        <section className="filter-group budget-group">
          <div className="filter-group-heading">
            <div>
              <p className="filter-group-label">参考预算上限</p>
              <p className="filter-group-note">2 名成人 · 5 天 4 晚</p>
            </div>
            <output className="filter-budget-value" aria-live="polite">
              ${filters.budget.toLocaleString("en-US")}
            </output>
          </div>

          <div
            className="filter-segmented"
            role="group"
            aria-label="季节预算口径"
          >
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
        </section>

        <section className="filter-group">
          <div className="filter-group-heading">
            <div>
              <p className="filter-group-label">上岛方式</p>
              <p className="filter-group-note">可多选</p>
            </div>
            <span className="filter-group-index">
              {filters.transfers.length
                ? `${filters.transfers.length} 项`
                : "全部"}
            </span>
          </div>
          <div className="filter-chip-grid">
            {transferOptions.map((mode) => {
              const selected = filters.transfers.includes(mode);
              return (
                <button
                  type="button"
                  className={
                    selected
                      ? "filter-chip filter-chip-transfer is-selected"
                      : "filter-chip filter-chip-transfer"
                  }
                  key={mode}
                  aria-pressed={selected}
                  onClick={() =>
                    set("transfers", toggleInArray(filters.transfers, mode))
                  }
                >
                  {selected && <SelectedCheck />}
                  {transferLabels[mode]}
                </button>
              );
            })}
          </div>
        </section>

        <section className="filter-group preference-group">
          <div className="filter-group-heading">
            <div>
              <p className="filter-group-label">最在意的体验</p>
              <p className="filter-group-note">偏好等权，最多选择 3 项</p>
            </div>
            <span className="filter-group-index">
              {filters.preferences.length} / 3
            </span>
          </div>
          <div className="filter-chip-grid preference-chip-grid">
            {preferenceOptions.map((preference) => {
              const selected = filters.preferences.includes(preference);
              const maxed = filters.preferences.length >= 3 && !selected;
              return (
                <button
                  type="button"
                  key={preference}
                  className={
                    selected
                      ? "filter-chip filter-chip-preference is-selected"
                      : "filter-chip filter-chip-preference"
                  }
                  aria-pressed={selected}
                  disabled={maxed}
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
                >
                  {selected && <SelectedCheck />}
                  {preferenceLabels[preference]}
                </button>
              );
            })}
          </div>
          <p className="filter-fine-print">
            未选择偏好时，结果按编辑推荐排序。
          </p>
        </section>

        <section className="filter-group">
          <div className="filter-group-heading">
            <div>
              <p className="filter-group-label">星级</p>
              <p className="filter-group-note">当前收录 4 星与 5 星</p>
            </div>
            <span className="filter-group-index">
              {filters.stars.length ? `${filters.stars.length} 项` : "全部"}
            </span>
          </div>
          <div className="filter-chip-grid filter-chip-grid-compact">
            {starOptions.map((star) => {
              const selected = filters.stars.includes(star);
              return (
                <button
                  type="button"
                  className={
                    selected
                      ? "filter-chip filter-chip-small is-selected"
                      : "filter-chip filter-chip-small"
                  }
                  aria-pressed={selected}
                  key={star}
                  onClick={() =>
                    set("stars", toggleInArray(filters.stars, star))
                  }
                >
                  {selected && <SelectedCheck />}
                  {star} 星
                </button>
              );
            })}
          </div>
        </section>

        <section className="filter-group">
          <div className="filter-group-heading">
            <div>
              <p className="filter-group-label">餐制</p>
              <p className="filter-group-note">可多选</p>
            </div>
            <span className="filter-group-index">
              {filters.mealPlans.length
                ? `${filters.mealPlans.length} 项`
                : "全部"}
            </span>
          </div>
          <div className="filter-chip-grid filter-chip-grid-compact">
            {mealOptions.map((meal) => {
              const selected = filters.mealPlans.includes(meal);
              return (
                <button
                  type="button"
                  className={
                    selected
                      ? "filter-chip filter-chip-small is-selected"
                      : "filter-chip filter-chip-small"
                  }
                  key={meal}
                  aria-pressed={selected}
                  onClick={() =>
                    set("mealPlans", toggleInArray(filters.mealPlans, meal))
                  }
                >
                  {selected && <SelectedCheck />}
                  {mealLabels[meal]}
                </button>
              );
            })}
          </div>
        </section>

        <section className="filter-group filter-hard-group">
          <div className="filter-group-heading">
            <div>
              <p className="filter-group-label">住宿硬条件</p>
              <p className="filter-group-note">可组合筛选</p>
            </div>
            <span className="filter-group-index">
              {hardConditionCount ? `${hardConditionCount} 项` : "不限"}
            </span>
          </div>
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
                onChange={(event) =>
                  set("houseReefOnly", event.target.checked)
                }
              />
            </label>
          </div>
        </section>

        <button
          type="button"
          className="filter-advanced-toggle"
          aria-expanded={advancedOpen}
          aria-controls={advancedPanelId}
          onClick={() => setAdvancedOpen((value) => !value)}
        >
          <span>
            <SlidersHorizontal size={16} aria-hidden="true" />
            更多房型标签
            <small>
              {filters.rooms.length
                ? `已选 ${filters.rooms.length} 项`
                : "按需展开"}
            </small>
          </span>
          <ChevronDown
            className={advancedOpen ? "is-open" : ""}
            size={17}
            aria-hidden="true"
          />
        </button>

        <div
          id={advancedPanelId}
          className="filter-advanced"
          hidden={!advancedOpen}
        >
          <div className="filter-group filter-group-advanced">
            <p className="filter-group-label">房型标签</p>
            <div className="filter-chip-grid filter-chip-grid-compact">
              {roomOptions.map((room) => {
                const selected = filters.rooms.includes(room);
                return (
                  <button
                    type="button"
                    className={
                      selected
                        ? "filter-chip filter-chip-small is-selected"
                        : "filter-chip filter-chip-small"
                    }
                    key={room}
                    aria-pressed={selected}
                    onClick={() =>
                      set("rooms", toggleInArray(filters.rooms, room))
                    }
                  >
                    {selected && <SelectedCheck />}
                    {roomLabels[room]}
                  </button>
                );
              })}
            </div>
          </div>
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
