import {
  Heart,
  List,
  Map,
  SlidersHorizontal,
  Waves,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CompareTray } from "./components/CompareTray";
import { EmptyRecovery } from "./components/EmptyRecovery";
import { FilterPanel } from "./components/FilterPanel";
import { IslandBrowser } from "./components/IslandBrowser";
import { IslandDetail } from "./components/IslandDetail";
import { MapPanel } from "./components/MapPanel";
import { islands } from "./data/islands";
import type { FilterState } from "./data/types";
import {
  applyFilters,
  createDefaultFilters,
  getRecoverySuggestions,
  maxPeakBudget,
} from "./lib/filter";
import {
  sanitizeFilters,
  searchToState,
  stateToSearch,
} from "./lib/urlState";

const storageKey = "maldives-island-picker-state-v2";
const roundedMax = Math.ceil(maxPeakBudget(islands) / 500) * 500;
const defaultFilters = createDefaultFilters(roundedMax);
const validIslandIds = new Set(islands.map((island) => island.id));

type RightRail = "list" | "detail" | "closed";
type MobileView = "map" | "list";

function shouldStartWithRailClosed() {
  return window.innerWidth <= 820;
}

function sanitizeFavorites(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return [
    ...new Set(
      value.filter(
        (id): id is string =>
          typeof id === "string" && validIslandIds.has(id),
      ),
    ),
  ].slice(0, 5);
}

function getInitialState() {
  const fallback = {
    filters: defaultFilters,
    favorites: [] as string[],
  };

  if (window.location.search) {
    const parsed = searchToState(window.location.search, defaultFilters);
    return {
      filters: parsed.filters,
      favorites: sanitizeFavorites(parsed.favorites),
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
      favorites: sanitizeFavorites(record.favorites),
    };
  } catch {
    return fallback;
  }
}

function countActiveFilters(filters: FilterState) {
  return [
    filters.query.trim().length > 0,
    filters.budget < roundedMax,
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

export function App() {
  const initial = useMemo(getInitialState, []);
  const [filters, setFilters] = useState<FilterState>(initial.filters);
  const [favorites, setFavorites] = useState<string[]>(initial.favorites);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rightRail, setRightRail] = useState<RightRail>(() =>
    shouldStartWithRailClosed() ? "closed" : "list",
  );
  const [mobileView, setMobileView] = useState<MobileView>("map");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const results = useMemo(() => applyFilters(islands, filters), [filters]);
  const resultCount = results.filter((result) => result.isMatch).length;
  const selectedResult =
    results.find((result) => result.island.id === selectedId) ?? null;
  const favoriteIslands = favorites
    .map((id) => islands.find((island) => island.id === id))
    .filter((island): island is (typeof islands)[number] => Boolean(island));
  const recoverySuggestions = useMemo(
    () =>
      resultCount === 0 ? getRecoverySuggestions(islands, filters) : [],
    [filters, resultCount],
  );
  const activeFilterCount = countActiveFilters(filters);

  useEffect(() => {
    const search = stateToSearch(filters, favorites);
    const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
    window.history.replaceState(null, "", url);
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ filters, favorites }),
      );
    } catch {
      // The URL remains usable when storage is blocked or full.
    }
  }, [favorites, filters]);

  useEffect(() => {
    document.body.classList.toggle(
      "modal-open",
      compareOpen || filtersOpen,
    );
    return () => document.body.classList.remove("modal-open");
  }, [compareOpen, filtersOpen]);

  useEffect(() => {
    if (favorites.length < 2 && compareOpen) setCompareOpen(false);
  }, [compareOpen, favorites.length]);

  const resetFilters = () => {
    setFilters(defaultFilters);
    setSelectedId(null);
    setRightRail("list");
  };

  const toggleFavorite = (id: string) => {
    setFavorites((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }
      if (current.length >= 5) return current;
      return [...current, id];
    });
  };

  const selectIsland = (id: string) => {
    setSelectedId(id);
    setRightRail("detail");
    setFiltersOpen(false);
  };

  const openRightRail = () => {
    setRightRail("list");
    setSelectedId(null);
  };

  return (
    <div className={`app-shell ${rightRail === "closed" ? "rail-closed" : ""}`}>
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Waves size={20} />
          </span>
          <div className="brand-copy">
            <h1>马代选岛志</h1>
            <span>Atoll Edit</span>
          </div>
        </div>

        <p className="header-note">
          <span>36 座策展海岛</span>
          <span>2026.12 核验</span>
        </p>

        <div className="header-actions">
          <button
            type="button"
            className="header-action"
            onClick={() => setFiltersOpen(true)}
            aria-label="打开筛选"
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span>
              筛选
              {activeFilterCount ? ` (${activeFilterCount})` : ""}
            </span>
          </button>
          <button
            type="button"
            className="header-action header-action-favorites"
            onClick={() => {
              if (favorites.length >= 2) setCompareOpen(true);
            }}
            disabled={favorites.length < 2}
          >
            <Heart
              size={16}
              fill={favorites.length ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>心仪 {favorites.length}/5</span>
          </button>
          <button
            type="button"
            className="header-action header-rail-toggle"
            onClick={() => {
              if (rightRail === "closed") openRightRail();
              else setRightRail("closed");
            }}
            aria-label={rightRail === "closed" ? "打开岛屿栏" : "收起岛屿栏"}
          >
            {rightRail === "closed" ? (
              <List size={16} aria-hidden="true" />
            ) : (
              <X size={16} aria-hidden="true" />
            )}
            <span>{rightRail === "closed" ? "打开列表" : "收起"}</span>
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
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <FilterPanel
            filters={filters}
            maxBudget={roundedMax}
            resultCount={resultCount}
            activeCount={activeFilterCount}
            onChange={setFilters}
            onReset={resetFilters}
            onApply={() => setFiltersOpen(false)}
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

        <section className="center-column" aria-label="地图与岛屿列表">
          <div className="mobile-view-bar">
            <div
              className="mobile-view-switch"
              role="tablist"
              aria-label="地图或列表视图"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileView === "map"}
                className={mobileView === "map" ? "active" : ""}
                onClick={() => {
                  setMobileView("map");
                  setRightRail("closed");
                }}
              >
                <Map size={15} aria-hidden="true" />
                海图探索
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileView === "list"}
                className={mobileView === "list" ? "active" : ""}
                onClick={() => {
                  setMobileView("list");
                  setRightRail("closed");
                }}
              >
                <List size={15} aria-hidden="true" />
                岛屿列表
              </button>
            </div>
          </div>

          <div
            className={`view-pane map-view-pane ${
              mobileView === "map" ? "" : "mobile-hidden"
            }`}
          >
            <MapPanel
              results={results}
              favorites={favorites}
              selectedId={selectedId}
              onSelect={selectIsland}
            />
          </div>

          {mobileView === "list" && (
            <div className="view-pane mobile-browser-pane">
              <IslandBrowser
                results={results}
                selectedId={selectedId}
                favorites={favorites}
                onSelect={selectIsland}
              />
            </div>
          )}

          {resultCount === 0 && (
            <EmptyRecovery
              suggestions={recoverySuggestions}
              onApply={(nextFilters) => {
                setFilters(nextFilters);
                setSelectedId(null);
                setRightRail("list");
              }}
              onReset={resetFilters}
            />
          )}
        </section>

        <aside
          className={`right-rail is-${rightRail}`}
          aria-live="polite"
        >
          {rightRail !== "closed" && (
            <>
              <div className="right-rail-toolbar">
                <span>{rightRail === "detail" ? "岛屿档案" : "候选列表"}</span>
                <button
                  type="button"
                  className="right-rail-close"
                  onClick={() => setRightRail("closed")}
                  aria-label="收起岛屿栏"
                  title="收起岛屿栏"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              {rightRail === "detail" && selectedResult ? (
                <IslandDetail
                  result={selectedResult}
                  inFavorites={favorites.includes(selectedResult.island.id)}
                  favoritesFull={favorites.length >= 5}
                  onToggleFavorite={toggleFavorite}
                  onClose={() => {
                    setSelectedId(null);
                    setRightRail("list");
                  }}
                />
              ) : (
                <IslandBrowser
                  results={results}
                  selectedId={selectedId}
                  favorites={favorites}
                  onSelect={selectIsland}
                />
              )}
            </>
          )}
        </aside>
      </main>

      <CompareTray
        islands={favoriteIslands}
        open={compareOpen}
        onOpen={() => {
          if (favorites.length >= 2) setCompareOpen(true);
        }}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => {
          setFavorites((current) => current.filter((item) => item !== id));
        }}
        onClear={() => {
          setFavorites([]);
          setCompareOpen(false);
        }}
      />
    </div>
  );
}
