import { Compass } from "lucide-react";
import { useMemo, useState } from "react";
import type { MatchResult } from "../data/types";
import type { MapFilterChip } from "../lib/mapFilterChips";
import { clampMapZoom } from "../lib/mapView";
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
}: MapPanelProps) {
  const [zoom, setZoom] = useState(1);
  const [reasonId, setReasonId] = useState<string | null>(null);
  const reasonResult = results.find(
    (result) => result.island.id === reasonId,
  );
  const matchCount = results.filter((result) => result.isMatch).length;
  const excludedCount = results.length - matchCount;
  const emptyReasons = useMemo(
    () => mostCommonExcludedReasons(results),
    [results],
  );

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
        onZoomIn={() =>
          setZoom((value) => clampMapZoom(value + 0.2))
        }
        onZoomOut={() =>
          setZoom((value) => clampMapZoom(value - 0.2))
        }
        onZoomReset={() => setZoom(1)}
        onRemoveFilter={onRemoveFilter}
      />

      <div
        className="map-stage"
        tabIndex={-1}
        aria-label="海图探索区域"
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
          onSelect={onSelect}
          onShowReason={setReasonId}
        />

        {reasonResult && !reasonResult.isMatch && (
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
        onOpenCompare={onOpenCompare}
      />

      <ul className="visually-hidden" aria-label="地图岛屿文字列表">
        {results.map(({ island, isMatch }) => (
          <li key={island.id}>
            <button
              type="button"
              onClick={() => onSelect(island.id)}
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
