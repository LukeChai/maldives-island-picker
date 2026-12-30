import {
  Heart,
  List,
  Map,
  SlidersHorizontal,
  Waves,
  X,
} from "lucide-react";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CompareTray } from "./components/CompareTray";
import { EmptyRecovery } from "./components/EmptyRecovery";
import { FavoritesDock } from "./components/FavoritesDock";
import { FilterPanel } from "./components/FilterPanel";
import { trapTabKey } from "./components/focusTrap";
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
import { getMapFilterChips } from "./lib/mapFilterChips";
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

const mobileLayoutQuery = "(max-width: 820px)";

function isMobileLayoutViewport() {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function") {
    return window.matchMedia(mobileLayoutQuery).matches;
  }
  return window.innerWidth <= 820;
}

function shouldStartWithRailClosed() {
  return isMobileLayoutViewport();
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
  const [isMobileLayout, setIsMobileLayout] = useState(
    isMobileLayoutViewport,
  );
  const interactionOriginRef = useRef<HTMLElement | SVGElement | null>(null);
  const filterTriggerRef = useRef<HTMLButtonElement>(null);
  const filterDrawerRef = useRef<HTMLDivElement>(null);
  const compareReturnFocusRef = useRef<HTMLElement | null>(null);
  const compareAutoCloseFocusRef = useRef(false);
  const detailRegionRef = useRef<HTMLElement>(null);
  const detailReturnFocusRef = useRef<HTMLElement | SVGElement | null>(null);
  const detailReturnFocusLabelRef = useRef<string | null>(null);
  const pendingMapFocusIdRef = useRef<string | null>(null);

  const results = useMemo(() => applyFilters(islands, filters), [filters]);
  const resultCount = results.filter((result) => result.isMatch).length;
  const selectedResult =
    results.find((result) => result.island.id === selectedId) ?? null;
  const favoriteIslands = favorites
    .map((id) => islands.find((island) => island.id === id))
    .filter((island): island is (typeof islands)[number] => Boolean(island));
  const matchScores = useMemo(
    () =>
      Object.fromEntries(
        results.map((result) => [result.island.id, result.score]),
      ),
    [results],
  );
  const recoverySuggestions = useMemo(
    () =>
      resultCount === 0 ? getRecoverySuggestions(islands, filters) : [],
    [filters, resultCount],
  );
  const mapFilterChips = useMemo(
    () => getMapFilterChips(filters, roundedMax),
    [filters, roundedMax],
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
      compareOpen || filtersOpen || rightRail === "detail",
    );
    return () => document.body.classList.remove("modal-open");
  }, [compareOpen, filtersOpen, rightRail]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;

    const mediaQuery = window.matchMedia(mobileLayoutQuery);
    const updateLayout = () => setIsMobileLayout(mediaQuery.matches);

    updateLayout();
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  useEffect(() => {
    if (!filtersOpen || !isMobileLayout) return;

    const drawer = filterDrawerRef.current;
    if (!drawer) return;
    const closeButton = drawer.querySelector<HTMLButtonElement>(
      ".mobile-drawer-heading button",
    );
    const frame = requestAnimationFrame(() => {
      (closeButton ?? drawer).focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [filtersOpen, isMobileLayout]);

  useEffect(() => {
    if (!filtersOpen || !isMobileLayout) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const drawer = filterDrawerRef.current;
      if (drawer) trapTabKey(event, drawer);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [filtersOpen, isMobileLayout]);

  useEffect(() => {
    if (rightRail !== "detail" || !isMobileLayout) return;

    const region = detailRegionRef.current;
    if (!region) return;
    const closeButton =
      region.querySelector<HTMLButtonElement>(".dossier-close");
    (closeButton ?? region).focus();
  }, [rightRail, isMobileLayout]);

  useEffect(() => {
    if (rightRail !== "detail" || !isMobileLayout) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const region = detailRegionRef.current;
      if (region) trapTabKey(event, region);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [rightRail, isMobileLayout]);

  useEffect(() => {
    if (favorites.length >= 2 || !compareOpen) return;

    compareAutoCloseFocusRef.current = true;
    setCompareOpen(false);
  }, [compareOpen, favorites.length]);

  useEffect(() => {
    if (compareOpen || !compareAutoCloseFocusRef.current) return;

    compareAutoCloseFocusRef.current = false;
    const dockToggle = document.querySelector<HTMLButtonElement>(
      ".favorite-dock__toggle",
    );
    (dockToggle ?? filterTriggerRef.current)?.focus();
  }, [compareOpen]);

  useEffect(() => {
    if (!filtersOpen && !compareOpen && rightRail !== "detail") return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      if (compareOpen) {
        setCompareOpen(false);
        compareReturnFocusRef.current?.focus();
        return;
      }

      if (filtersOpen) {
        closeFilters();
        return;
      }

      closeDetail();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [compareOpen, filtersOpen, rightRail]);

  useEffect(() => {
    if (rightRail === "detail") return;

    const pendingMapFocusId = pendingMapFocusIdRef.current;
    if (pendingMapFocusId) {
      pendingMapFocusIdRef.current = null;
      const selectedPin = Array.from(
        document.querySelectorAll<SVGGElement>(".map-island-pin"),
      ).find((pin) => pin.dataset.islandId === pendingMapFocusId);

      if (selectedPin) {
        detailReturnFocusRef.current = null;
        detailReturnFocusLabelRef.current = null;
        selectedPin.focus();
        return;
      }
    }

    if (!detailReturnFocusRef.current) return;

    const previous = detailReturnFocusRef.current;
    const label = detailReturnFocusLabelRef.current;
    detailReturnFocusRef.current = null;
    detailReturnFocusLabelRef.current = null;

    if (previous.isConnected) {
      previous.focus();
      return;
    }

    const replacement = label
      ? Array.from(
          document.querySelectorAll<HTMLElement | SVGElement>(
            "button, a, [tabindex]",
          ),
        ).find((element) => element.getAttribute("aria-label") === label)
      : null;
    replacement?.focus();
  }, [rightRail]);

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

  const rememberOrigin = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return;

    const origin = target.closest("button, a, [tabindex]");
    if (origin instanceof HTMLElement || origin instanceof SVGElement) {
      interactionOriginRef.current = origin;
    }
  };

  const rememberInteractionOrigin = (event: ReactMouseEvent<HTMLDivElement>) => {
    rememberOrigin(event.target);
  };

  const rememberKeyboardOrigin = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    rememberOrigin(event.target);
  };

  const selectIsland = (id: string) => {
    const origin =
      interactionOriginRef.current ??
      (document.activeElement as HTMLElement | SVGElement | null);
    detailReturnFocusRef.current = origin;
    detailReturnFocusLabelRef.current = origin?.getAttribute("aria-label") ?? null;
    setSelectedId(id);
    setRightRail("detail");
    setFiltersOpen(false);
  };

  const openFilters = () => {
    filterTriggerRef.current =
      (interactionOriginRef.current as HTMLButtonElement | null) ??
      (document.activeElement as HTMLButtonElement | null);
    setFiltersOpen(true);
  };

  const closeFilters = () => {
    setFiltersOpen(false);
    filterTriggerRef.current?.focus();
  };

  const closeDetail = () => {
    setSelectedId(null);
    setRightRail("list");
  };

  const showSelectedOnMap = () => {
    pendingMapFocusIdRef.current = selectedId;
    setMobileView("map");
    setRightRail("list");
  };

  const clearFavorites = () => {
    setFavorites([]);
    if (!compareOpen) return;

    compareAutoCloseFocusRef.current = true;
    setCompareOpen(false);
  };

  const openCompare = () => {
    if (favorites.length < 2) return;
    compareReturnFocusRef.current =
      (interactionOriginRef.current as HTMLElement | null) ??
      (document.activeElement as HTMLElement | null);
    setCompareOpen(true);
  };

  const closeCompare = () => {
    setCompareOpen(false);
    compareReturnFocusRef.current?.focus();
  };

  const removeMapFilter = (id: string) => {
    const chip = mapFilterChips.find((item) => item.id === id);
    if (chip) setFilters(chip.nextFilters);
  };

  const openRightRail = () => {
    setRightRail("list");
    setSelectedId(null);
  };

  return (
    <div
      className={`app-shell ${rightRail === "closed" ? "rail-closed" : ""}`}
      onClickCapture={rememberInteractionOrigin}
      onKeyDownCapture={rememberKeyboardOrigin}
    >
      <header className="app-header" data-region="header">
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

        <span className="header-candidate-note" aria-live="polite">
          <strong>{resultCount}</strong>
          候选
        </span>

        <div className="header-actions">
          <button
            type="button"
            className="header-action header-action-favorites"
            onClick={openCompare}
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
        <div
          className={`filter-drawer ${filtersOpen ? "open" : ""}`}
          ref={filterDrawerRef}
          role={filtersOpen && isMobileLayout ? "dialog" : undefined}
          aria-modal={filtersOpen && isMobileLayout ? true : undefined}
          aria-labelledby={
            filtersOpen && isMobileLayout ? "filter-drawer-title" : undefined
          }
          tabIndex={-1}
        >
          <div className="mobile-drawer-heading">
            <strong id="filter-drawer-title">筛选条件</strong>
            <button
              type="button"
              className="icon-button"
              onClick={closeFilters}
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
            onApply={() => {
              closeFilters();
            }}
          />
        </div>
        {filtersOpen && (
          <button
            type="button"
            className="drawer-scrim"
            aria-label="关闭筛选"
            onClick={closeFilters}
          />
        )}

        <section
          className="center-column map-workbench"
          data-region="map"
          aria-label="地图与岛屿列表"
        >
          <div className="mobile-view-bar" data-region="mobile-chrome">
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
              activeFilters={mapFilterChips}
              onRemoveFilter={removeMapFilter}
              onSelect={selectIsland}
              onOpenCompare={openCompare}
              onToggleFavorite={toggleFavorite}
            />
          </div>

          {mobileView === "list" && (
            <div className="view-pane mobile-browser-pane">
              <IslandBrowser
                results={results}
                selectedId={selectedId}
                favorites={favorites}
                onSelect={selectIsland}
                onToggleFavorite={toggleFavorite}
                favoritesFull={favorites.length >= 5}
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

        <div className="filter-dock" data-region="filter-dock">
          <button
            ref={filterTriggerRef}
            type="button"
            className="filter-dock-trigger"
            onClick={openFilters}
            aria-label="打开筛选"
          >
            <SlidersHorizontal size={17} aria-hidden="true" />
            <span>筛选条件</span>
            <strong>{activeFilterCount || "全部"}</strong>
            <small>{resultCount} 座候选</small>
          </button>
        </div>

        <aside
          className={`right-rail is-${rightRail}`}
          aria-live="polite"
        >
          {rightRail !== "closed" && (
            <>
              {rightRail === "detail" && selectedResult && (
                <section
                  className="detail-region"
                  data-region="detail"
                  aria-label="岛屿详情"
                  ref={detailRegionRef}
                  role={isMobileLayout ? "dialog" : undefined}
                  aria-modal={isMobileLayout ? true : undefined}
                  tabIndex={-1}
                >
                  <div className="right-rail-toolbar">
                    <span>岛屿档案</span>
                  </div>
                  <IslandDetail
                    result={selectedResult}
                    inFavorites={favorites.includes(selectedResult.island.id)}
                    favoritesFull={favorites.length >= 5}
                    onToggleFavorite={toggleFavorite}
                    onClose={closeDetail}
                    onShowOnMap={showSelectedOnMap}
                  />
                </section>
              )}
              <section
                className="results-region"
                data-region="results"
                aria-label="候选结果"
              >
                <div className="right-rail-toolbar">
                  <span>候选列表</span>
                </div>
                <IslandBrowser
                  results={results}
                  selectedId={selectedId}
                  favorites={favorites}
                  onSelect={selectIsland}
                  onToggleFavorite={toggleFavorite}
                  favoritesFull={favorites.length >= 5}
                />
              </section>
            </>
          )}
        </aside>
      </main>

      <div className="favorites-dock-seam" data-region="favorites-dock">
        <FavoritesDock
          favoriteIslands={favoriteIslands}
          onRemove={(id) => {
            setFavorites((current) => current.filter((item) => item !== id));
          }}
          onClear={clearFavorites}
          onOpenCompare={openCompare}
        />
        {compareOpen && (
          <CompareTray
            islands={favoriteIslands}
            matchScores={matchScores}
            open
            onOpen={openCompare}
            onClose={closeCompare}
            onRemove={(id) => {
              setFavorites((current) =>
                current.filter((item) => item !== id),
              );
            }}
            onClear={clearFavorites}
          />
        )}
      </div>
    </div>
  );
}
