import {
  GitCompareArrows,
  List,
  Map,
  SlidersHorizontal,
  Waves,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CompareTray } from "./components/CompareTray";
import { FilterPanel } from "./components/FilterPanel";
import { IslandDetail } from "./components/IslandDetail";
import { MapPanel } from "./components/MapPanel";
import { islands } from "./data/islands";
import {
  type FilterState,
  type MatchResult,
  transferLabels,
} from "./data/types";
import {
  applyFilters,
  createDefaultFilters,
  maxPeakBudget,
} from "./lib/filter";
import {
  sanitizeFilters,
  searchToState,
  stateToSearch,
} from "./lib/urlState";

const storageKey = "maldives-island-picker-state-v1";
const roundedMax = Math.ceil(maxPeakBudget(islands) / 500) * 500;
const defaultFilters = createDefaultFilters(roundedMax);

function sanitizeShortlist(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return [
    ...new Set(
      value.filter(
        (id): id is string =>
          typeof id === "string" &&
          islands.some((island) => island.id === id),
      ),
    ),
  ].slice(0, 5);
}

function getInitialState() {
  const fallback = {
    filters: defaultFilters,
    shortlist: [] as string[],
  };

  if (window.location.search) {
    const parsed = searchToState(window.location.search, defaultFilters);
    return {
      ...parsed,
      shortlist: sanitizeShortlist(parsed.shortlist),
    };
  }

  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return fallback;
    const parsed = JSON.parse(stored) as unknown;
    if (typeof parsed !== "object" || parsed === null) return fallback;
    const record = parsed as Record<string, unknown>;
    return {
      filters: sanitizeFilters(record.filters, defaultFilters),
      shortlist: sanitizeShortlist(record.shortlist),
    };
  } catch {
    return fallback;
  }
}

function ResultList({
  results,
  selectedId,
  shortlist,
  onSelect,
}: {
  results: MatchResult[];
  selectedId: string | null;
  shortlist: string[];
  onSelect: (id: string) => void;
}) {
  return (
    <section className="result-list" aria-label="筛选结果列表">
      <div className="result-list-heading">
        <div>
          <p className="section-label">筛选结果</p>
          <h1>按匹配度浏览</h1>
        </div>
        <span>{results.filter((result) => result.isMatch).length} 座岛</span>
      </div>
      <div className="result-list-items">
        {results.map((result) => {
          const island = result.island;
          return (
            <button
              type="button"
              key={island.id}
              className={`result-row ${
                island.id === selectedId ? "selected" : ""
              } ${result.isMatch ? "" : "excluded"}`}
              onClick={() => onSelect(island.id)}
            >
              <span className="result-index">
                {result.score === null ? "—" : result.score}
                {result.score === null ? null : <small>%</small>}
              </span>
              <span className="result-main">
                <strong>
                  {island.nameZh}
                  {shortlist.includes(island.id) && <i>候选</i>}
                </strong>
                <small>{island.name}</small>
                <span>
                  {island.atollZh} · {transferLabels[island.transfer.mode]}
                </span>
              </span>
              <span className="result-budget">
                <strong>
                  ${island.budget.peak.min.toLocaleString("en-US")}+
                </strong>
                <small>旺季 4 晚</small>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function App() {
  const initial = useMemo(getInitialState, []);
  const [filters, setFilters] = useState<FilterState>(initial.filters);
  const [shortlist, setShortlist] = useState<string[]>(initial.shortlist);
  const [selectedId, setSelectedId] = useState<string | null>(
    initial.shortlist[0] ?? null,
  );
  const [mobileView, setMobileView] = useState<"map" | "list">("map");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const results = useMemo(() => applyFilters(islands, filters), [filters]);
  const resultCount = results.filter((result) => result.isMatch).length;
  const selectedResult =
    results.find((result) => result.island.id === selectedId) ?? null;
  const shortlistIslands = shortlist
    .map((id) => islands.find((island) => island.id === id))
    .filter((island): island is (typeof islands)[number] => Boolean(island));

  useEffect(() => {
    const search = stateToSearch(filters, shortlist);
    const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
    window.history.replaceState(null, "", url);
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ filters, shortlist }),
      );
    } catch {
      // The URL remains the source of truth when storage is unavailable.
    }
  }, [filters, shortlist]);

  useEffect(() => {
    document.body.classList.toggle(
      "modal-open",
      compareOpen || filtersOpen,
    );
    return () => document.body.classList.remove("modal-open");
  }, [compareOpen, filtersOpen]);

  useEffect(() => {
    if (shortlist.length < 2 && compareOpen) setCompareOpen(false);
  }, [compareOpen, shortlist.length]);

  const toggleShortlist = (id: string) => {
    setShortlist((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }
      if (current.length >= 5) return current;
      return [...current, id];
    });
  };

  const selectIsland = (id: string) => {
    setSelectedId(id);
    setFiltersOpen(false);
  };

  return (
    <div className={`app-shell ${shortlist.length ? "has-candidates" : ""}`}>
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Waves size={22} />
          </span>
          <div>
            <p>Maldives</p>
            <h1>选岛工作台</h1>
          </div>
        </div>
        <p className="header-note">
          <span>36 座度假岛</span>
          <span>编辑策展 · 2026.12.23</span>
        </p>
        <div className="header-actions">
          <button
            type="button"
            className="mobile-action"
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal size={17} />
            筛选
          </button>
          <button
            type="button"
            className="mobile-action"
            onClick={() => {
              if (shortlist.length >= 2) setCompareOpen(true);
            }}
            disabled={shortlist.length < 2}
          >
            <GitCompareArrows size={17} />
            候选 {shortlist.length}
          </button>
        </div>
      </header>

      <main className="workspace">
        <div className={`filter-drawer ${filtersOpen ? "open" : ""}`}>
          <div className="mobile-drawer-heading">
            <strong>筛选条件</strong>
            <button
              type="button"
              className="icon-button"
              onClick={() => setFiltersOpen(false)}
              aria-label="关闭筛选"
            >
              <X size={18} />
            </button>
          </div>
          <FilterPanel
            filters={filters}
            maxBudget={roundedMax}
            resultCount={resultCount}
            onChange={setFilters}
            onReset={() => {
              setFilters(defaultFilters);
              setSelectedId(null);
            }}
          />
        </div>
        {filtersOpen && (
          <button
            type="button"
            className="drawer-scrim"
            aria-label="关闭筛选"
            onClick={() => setFiltersOpen(false)}
          />
        )}

        <div className="center-column">
          <div className="mobile-view-switch" aria-label="地图或列表视图">
            <button
              type="button"
              className={mobileView === "map" ? "active" : ""}
              onClick={() => setMobileView("map")}
            >
              <Map size={16} />
              地图
            </button>
            <button
              type="button"
              className={mobileView === "list" ? "active" : ""}
              onClick={() => setMobileView("list")}
            >
              <List size={16} />
              列表
            </button>
          </div>

          <div
            className={`view-pane ${
              mobileView === "map" ? "" : "mobile-hidden"
            }`}
          >
            <MapPanel
              results={results}
              shortlist={shortlist}
              selectedId={selectedId}
              onSelect={selectIsland}
            />
          </div>
          <div
            className={`view-pane ${
              mobileView === "list" ? "" : "mobile-hidden"
            }`}
          >
            <ResultList
              results={results}
              selectedId={selectedId}
              shortlist={shortlist}
              onSelect={selectIsland}
            />
          </div>

          {resultCount === 0 && (
            <div className="empty-result">
              <p className="section-label">没有完全符合的岛</p>
              <h2>放宽一个硬条件，再继续比较。</h2>
              <button
                type="button"
                className="compare-button"
                onClick={() => setFilters(defaultFilters)}
              >
                恢复默认条件
              </button>
            </div>
          )}
        </div>

        <div
          className={`detail-drawer ${selectedResult ? "open" : ""}`}
          aria-live="polite"
        >
          <IslandDetail
            result={selectedResult}
            inShortlist={
              selectedResult ? shortlist.includes(selectedResult.island.id) : false
            }
            shortlistFull={shortlist.length >= 5}
            onToggleShortlist={toggleShortlist}
            onClose={() => setSelectedId(null)}
          />
        </div>
      </main>

      <CompareTray
        islands={shortlistIslands}
        open={compareOpen}
        onOpen={() => setCompareOpen(true)}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => {
          setShortlist((current) => current.filter((item) => item !== id));
        }}
        onClear={() => {
          setShortlist([]);
          setCompareOpen(false);
        }}
      />
    </div>
  );
}
