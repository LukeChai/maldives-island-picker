import { ArrowRight, Compass, Heart, Star } from "lucide-react";
import { useMemo, useState } from "react";
import {
  transferLabels,
  type MatchResult,
} from "../data/types";
import type { MapFilterChip } from "../lib/mapFilterChips";
import {
  clampMapPan,
  clampMapZoom,
  DEFAULT_MAP_PAN,
  type MapPan,
} from "../lib/mapView";
import { MapCanvas } from "./map/MapCanvas";
import { MapChrome } from "./map/MapChrome";
import { MapFooter } from "./map/MapFooter";

interface MapPanelProps {
  results: MatchResult[];
  favorites: string[];
  selectedId: string | null;
  activeFilters: MapFilterChip[];
  onRemoveFilter: (id: string) => void;
  onSelect: (id: string) => void;
  onOpenCompare: () => void;
  onToggleFavorite?: (id: string) => void;
}

function mostCommonExcludedReasons(results: MatchResult[]) {
  const counts = new Map<string, number>();

  for (const result of results) {
    for (const reason of result.excludedReasons) {
      counts.set(reason, (counts.get(reason) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort(
      ([leftReason, leftCount], [rightReason, rightCount]) =>
        rightCount - leftCount ||
        leftReason.localeCompare(rightReason, "zh-CN"),
    )
    .slice(0, 2)
    .map(([reason]) => reason);
}

export function MapPanel({
  results,
  favorites,
  selectedId,
  activeFilters,
  onRemoveFilter,
  onSelect,
  onOpenCompare,
  onToggleFavorite,
}: MapPanelProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<MapPan>(DEFAULT_MAP_PAN);
  const [reasonId, setReasonId] = useState<string | null>(null);
  const reasonResult = results.find(
    (result) => result.island.id === reasonId,
  );
  const selectedResult = results.find(
    (result) => result.island.id === selectedId,
  );
  const matchCount = results.filter((result) => result.isMatch).length;
  const excludedCount = results.length - matchCount;
  const emptyReasons = useMemo(
    () => mostCommonExcludedReasons(results),
    [results],
  );
  const zoomIn = () => {
    const nextZoom = clampMapZoom(zoom + 0.2);
    setZoom(nextZoom);
    setPan((currentPan) => clampMapPan(currentPan, nextZoom));
  };
  const zoomOut = () => {
    const nextZoom = clampMapZoom(zoom - 0.2);
    setZoom(nextZoom);
    setPan((currentPan) => clampMapPan(currentPan, nextZoom));
  };
  const resetView = () => {
    setZoom(1);
    setPan(DEFAULT_MAP_PAN);
  };
  const selectIsland = (id: string) => {
    setReasonId(null);
    onSelect(id);
  };
  const selectedIsFavorite = selectedResult
    ? favorites.includes(selectedResult.island.id)
    : false;
  const selectedFavoriteDisabled =
    Boolean(selectedResult) &&
    favorites.length >= 5 &&
    !selectedIsFavorite;

  return (
    <section
      className={`map-panel ${matchCount === 0 ? "has-empty-results" : ""}`}
      aria-label="马尔代夫度假岛地图"
    >
      <MapChrome
        matchCount={matchCount}
        excludedCount={excludedCount}
        totalCount={results.length}
        activeFilters={activeFilters}
        zoom={zoom}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onZoomReset={resetView}
      />

      <div
        className="map-stage"
        tabIndex={0}
        aria-label={`海图探索区域，当前缩放 ${Math.round(
          zoom * 100,
        )}%`}
        onKeyDown={(event) => {
          if (zoom <= 1) return;

          const panStep = 20;
          const movement = {
            ArrowLeft: { x: -panStep, y: 0 },
            ArrowRight: { x: panStep, y: 0 },
            ArrowUp: { x: 0, y: -panStep },
            ArrowDown: { x: 0, y: panStep },
          }[event.key];
          if (!movement) return;

          event.preventDefault();
          setPan((currentPan) =>
            clampMapPan(
              {
                x: currentPan.x + movement.x,
                y: currentPan.y + movement.y,
              },
              zoom,
            ),
          );
        }}
      >
        {matchCount === 0 && (
          <div className="map-empty-reason" role="status">
            <span className="map-empty-reason-icon" aria-hidden="true">
              <Compass size={16} />
            </span>
            <div>
              <strong>没有岛屿同时满足全部条件</strong>
              <p>
                {emptyReasons.length > 0
                  ? `主要限制：${emptyReasons.join("、")}`
                  : "当前条件组合没有交集，所有岛屿仍保留在地图上。"}
              </p>
            </div>
          </div>
        )}

        <MapCanvas
          results={results}
          favorites={favorites}
          selectedId={selectedId}
          zoom={zoom}
          pan={pan}
          onPanChange={setPan}
          onSelect={selectIsland}
          onShowReason={setReasonId}
        />

        <aside className="map-legend" aria-label="地图标记图例">
          <span className="map-legend-item is-matched">
            <span className="map-legend-swatch is-matched" aria-hidden="true" />
            匹配
          </span>
          <span className="map-legend-item is-favorite">
            <span
              className="map-legend-swatch is-favorite"
              aria-hidden="true"
            />
            收藏
          </span>
          <span className="map-legend-item is-excluded">
            <span
              className="map-legend-swatch is-excluded"
              aria-hidden="true"
            />
            暂不匹配
          </span>
        </aside>

        {selectedResult && (
          <aside
            className="map-selection-overlay"
            aria-label="当前选中海岛卡片"
            onClick={(event) => {
              if (
                event.target instanceof Element &&
                event.target.closest(".map-selection-favorite")
              ) {
                event.stopPropagation();
              }
            }}
          >
            <div className="map-selection-heading">
              <span className="map-selection-icon" aria-hidden="true">
                <Compass size={15} />
              </span>
              <div className="map-selection-title">
                <span>
                  {selectedResult.isMatch
                    ? selectedResult.score === null
                      ? "符合筛选"
                      : `${selectedResult.score}% 匹配`
                    : "暂不匹配"}
                  <i aria-hidden="true"> · </i>
                  {selectedResult.island.atollZh}
                </span>
                <strong>
                  {selectedResult.island.nameZh} /{" "}
                  {selectedResult.island.name}
                </strong>
                <small aria-label={`${selectedResult.island.starRating} 星`}>
                  {Array.from(
                    { length: selectedResult.island.starRating },
                    (_, index) => (
                      <Star
                        key={index}
                        size={11}
                        fill="currentColor"
                        aria-hidden="true"
                      />
                    ),
                  )}
                </small>
              </div>

              <div className="map-selection-actions">
                {onToggleFavorite && (
                  <button
                    type="button"
                    className={`map-selection-favorite ${
                      selectedIsFavorite ? "is-favorite" : ""
                    }`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleFavorite(selectedResult.island.id);
                    }}
                    disabled={selectedFavoriteDisabled}
                    aria-label={
                      selectedFavoriteDisabled
                        ? "收藏已满，请先移除一座海岛"
                        : selectedIsFavorite
                          ? `取消收藏${selectedResult.island.nameZh}`
                          : `加入心仪收藏${selectedResult.island.nameZh}`
                    }
                    aria-pressed={selectedIsFavorite}
                    title={
                      selectedFavoriteDisabled
                        ? "收藏已满，请先移除一座海岛"
                        : selectedIsFavorite
                          ? `取消收藏${selectedResult.island.nameZh}`
                          : `加入心仪收藏${selectedResult.island.nameZh}`
                    }
                  >
                    <Heart
                      size={16}
                      fill={selectedIsFavorite ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  </button>
                )}

                <button
                  type="button"
                  className="map-selection-detail"
                  onClick={() => selectIsland(selectedResult.island.id)}
                  aria-label={`查看${selectedResult.island.nameZh}详情`}
                >
                  详情
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="map-selection-facts">
              <span>
                <small>旺季参考 · 2 名成人、5 天 4 晚</small>
                <strong>
                  ${selectedResult.island.budget.peak.min.toLocaleString(
                    "en-US",
                  )}{" "}
                  – $
                  {selectedResult.island.budget.peak.max.toLocaleString(
                    "en-US",
                  )}
                </strong>
              </span>
              <span>
                <small>上岛交通</small>
                <strong>
                  {transferLabels[selectedResult.island.transfer.mode]} ·{" "}
                  {selectedResult.island.transfer.minutes} 分钟
                </strong>
              </span>
            </div>

            {!selectedResult.isMatch && (
              <p className="map-selection-reason">
                {selectedResult.excludedReasons.join("；") ||
                  "未满足当前筛选条件"}
              </p>
            )}
          </aside>
        )}

        {reasonResult && !reasonResult.isMatch && !selectedResult && (
          <aside
            className="map-reason-tooltip"
            role="tooltip"
            aria-label={`${reasonResult.island.nameZh} 暂不匹配原因`}
          >
            <span>{reasonResult.island.nameZh}</span>
            <strong>暂不匹配</strong>
            <p>
              {reasonResult.excludedReasons.join("；") ||
                "未满足当前筛选条件"}
            </p>
          </aside>
        )}
      </div>

      <MapFooter
        matchCount={matchCount}
        excludedCount={excludedCount}
        favoriteCount={favorites.length}
        activeFilters={activeFilters}
        onRemoveFilter={onRemoveFilter}
        onOpenCompare={onOpenCompare}
      />

      <ul className="visually-hidden" aria-label="地图岛屿文字列表">
        {results.map(({ island, isMatch }) => (
          <li key={island.id}>
            <button
              type="button"
              onClick={() => selectIsland(island.id)}
              aria-pressed={selectedId === island.id}
            >
              {island.nameZh} {island.name}，
              {isMatch ? "符合筛选" : "已排除"}
              {favorites.includes(island.id) ? "，已收藏" : ""}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
