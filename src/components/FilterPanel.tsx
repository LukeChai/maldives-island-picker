import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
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
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

const transferOptions = Object.keys(transferLabels) as TransferMode[];
const roomOptions = Object.keys(roomLabels) as RoomTag[];
const mealOptions = Object.keys(mealLabels) as MealPlan[];
const preferenceOptions = Object.keys(preferenceLabels) as PreferenceKey[];

function toggleInArray<T>(items: T[], value: T) {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

export function FilterPanel({
  filters,
  maxBudget,
  resultCount,
  onChange,
  onReset,
}: FilterPanelProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const set = <K extends keyof FilterState>(
    key: K,
    value: FilterState[K],
  ) => onChange({ ...filters, [key]: value });

  return (
    <aside className="filter-panel" aria-label="选岛筛选">
      <div className="filter-intro">
        <p className="section-label">从这里开始</p>
        <h2>先排除不可能，再比较值得去。</h2>
        <p>条件会影响地图和结果，不会隐藏落选岛的位置。</p>
      </div>

      <label className="search-field">
        <Search size={17} aria-hidden="true" />
        <span className="visually-hidden">搜索岛名或环礁</span>
        <input
          type="search"
          value={filters.query}
          onChange={(event) => set("query", event.target.value)}
          placeholder="搜索岛屿、酒店、环礁"
        />
      </label>

      <section className="filter-section budget-section">
        <div className="section-title-row">
          <div>
            <p className="section-label">4 晚住宿参考</p>
            <h3>预算上限</h3>
          </div>
          <strong className="budget-value">
            ${filters.budget.toLocaleString("en-US")}
          </strong>
        </div>
        <div className="season-switch" aria-label="季节预算口径">
          <button
            type="button"
            className={filters.season === "peak" ? "active" : ""}
            onClick={() => set("season", "peak")}
          >
            旺季
          </button>
          <button
            type="button"
            className={filters.season === "low" ? "active" : ""}
            onClick={() => set("season", "low")}
          >
            淡季
          </button>
        </div>
        <input
          className="budget-range"
          type="range"
          min="2000"
          max={maxBudget}
          step="500"
          value={filters.budget}
          onChange={(event) => set("budget", Number(event.target.value))}
          aria-label="五天四晚住宿预算上限，美元"
        />
        <div className="range-ends" aria-hidden="true">
          <span>$2,000</span>
          <span>${maxBudget.toLocaleString("en-US")}</span>
        </div>
        <p className="field-note">2 名成人、5 天 4 晚，不含上岛交通。</p>
      </section>

      <section className="filter-section">
        <div className="section-title-row">
          <h3>上岛方式</h3>
          <span className="section-count">{resultCount} 个结果</span>
        </div>
        <div className="choice-grid">
          {transferOptions.map((mode) => (
            <button
              type="button"
              className={`choice-button ${
                filters.transfers.includes(mode) ? "active" : ""
              }`}
              key={mode}
              aria-pressed={filters.transfers.includes(mode)}
              onClick={() =>
                set("transfers", toggleInArray(filters.transfers, mode))
              }
            >
              {transferLabels[mode]}
            </button>
          ))}
        </div>
      </section>

      <section className="filter-section preference-section">
        <div className="section-title-row">
          <h3>最在意什么</h3>
          <span className="section-count">最多 3 项</span>
        </div>
        <div className="preference-grid">
          {preferenceOptions.map((preference) => {
            const selected = filters.preferences.includes(preference);
            const maxed = filters.preferences.length >= 3 && !selected;
            return (
              <button
                type="button"
                key={preference}
                className={`preference-chip ${selected ? "active" : ""}`}
                aria-pressed={selected}
                disabled={maxed}
                onClick={() =>
                  set(
                    "preferences",
                    selected
                      ? filters.preferences.filter((item) => item !== preference)
                      : [...filters.preferences, preference],
                  )
                }
              >
                {preferenceLabels[preference]}
              </button>
            );
          })}
        </div>
        <p className="field-note">偏好等权；未选择时按编辑推荐排序。</p>
      </section>

      <button
        type="button"
        className="advanced-toggle"
        aria-expanded={advancedOpen}
        onClick={() => setAdvancedOpen((value) => !value)}
      >
        <SlidersHorizontal size={17} aria-hidden="true" />
        更多硬条件
        <ChevronDown
          className={advancedOpen ? "rotated" : ""}
          size={17}
          aria-hidden="true"
        />
      </button>

      {advancedOpen && (
        <div className="advanced-filters">
          <div className="advanced-group">
            <h3>星级</h3>
            <div className="choice-grid compact">
              {[4, 5].map((star) => (
                <button
                  type="button"
                  className={`choice-button ${
                    filters.stars.includes(star as StarRating) ? "active" : ""
                  }`}
                  aria-pressed={filters.stars.includes(star as StarRating)}
                  key={star}
                  onClick={() =>
                    set(
                      "stars",
                      toggleInArray(filters.stars, star as StarRating),
                    )
                  }
                >
                  {star} 星
                </button>
              ))}
            </div>
          </div>

          <div className="advanced-group">
            <h3>房型标签</h3>
            <div className="choice-grid compact">
              {roomOptions.map((room) => (
                <button
                  type="button"
                  className={`choice-button ${
                    filters.rooms.includes(room) ? "active" : ""
                  }`}
                  key={room}
                  aria-pressed={filters.rooms.includes(room)}
                  onClick={() => set("rooms", toggleInArray(filters.rooms, room))}
                >
                  {roomLabels[room]}
                </button>
              ))}
            </div>
          </div>

          <div className="advanced-group">
            <h3>餐制</h3>
            <div className="choice-grid compact">
              {mealOptions.map((meal) => (
                <button
                  type="button"
                  className={`choice-button ${
                    filters.mealPlans.includes(meal) ? "active" : ""
                  }`}
                  key={meal}
                  aria-pressed={filters.mealPlans.includes(meal)}
                  onClick={() =>
                    set("mealPlans", toggleInArray(filters.mealPlans, meal))
                  }
                >
                  {mealLabels[meal]}
                </button>
              ))}
            </div>
          </div>

          <label className="check-row">
            <input
              type="checkbox"
              checked={filters.familyOnly}
              onChange={(event) => set("familyOnly", event.target.checked)}
            />
            只看接受儿童的岛
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={filters.houseReefOnly}
              onChange={(event) => set("houseReefOnly", event.target.checked)}
            />
            只看明确有房礁的岛
          </label>
        </div>
      )}

      <button type="button" className="reset-button" onClick={onReset}>
        <RotateCcw size={15} aria-hidden="true" />
        清空全部条件
      </button>
    </aside>
  );
}
