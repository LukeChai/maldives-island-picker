import {
  Compass,
  Heart,
  LocateFixed,
  MapPin,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  type MatchResult,
  transferLabels,
} from "../data/types";
import type { MapFilterChip } from "../lib/mapFilterChips";
import { clampMapZoom } from "../lib/mapView";
import { MapCanvas } from "./map/MapCanvas";
import { MapChrome } from "./map/MapChrome";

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
}: MapPanelProps) {
  const [zoom, setZoom] = useState(1);
  const selected = results.find((result) => result.island.id === selectedId);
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
        />

        {selected && (
          <aside
            className="map-selection-overlay"
            aria-label={`${selected.island.nameZh} 当前选岛信息`}
            aria-live="polite"
          >
            <div className="map-selection-heading">
              <span className="map-selection-icon" aria-hidden="true">
                <MapPin size={16} />
              </span>
              <div className="map-selection-title">
                <span>当前选岛</span>
                <strong>{selected.island.nameZh}</strong>
                <small>
                  {selected.island.name} · {selected.island.atollZh}
                </small>
              </div>
              {favorites.includes(selected.island.id) && (
                <span className="map-selection-favorite">
                  <Heart size={12} aria-hidden="true" />
                  已收藏
                </span>
              )}
            </div>
            <div className="map-selection-facts">
              <span>
                <small>筛选状态</small>
                <strong>
                  {selected.isMatch
                    ? selected.score === null
                      ? "编辑推荐"
                      : `匹配 ${selected.score}%`
                    : "当前未匹配"}
                </strong>
              </span>
              <span>
                <small>上岛交通</small>
                <strong>
                  {transferLabels[selected.island.transfer.mode]}
                </strong>
              </span>
            </div>
            {!selected.isMatch && selected.excludedReasons[0] && (
              <p className="map-selection-reason">
                主要限制：{selected.excludedReasons[0]}
              </p>
            )}
          </aside>
        )}

        <div className="map-legend" aria-label="地图图例">
          <span className="map-legend-item">
            <i
              className="map-legend-swatch is-matched"
              aria-hidden="true"
            />
            匹配
          </span>
          <span className="map-legend-item">
            <i
              className="map-legend-swatch is-favorite"
              aria-hidden="true"
            />
            收藏
          </span>
          <span className="map-legend-item">
            <i
              className="map-legend-swatch is-selected"
              aria-hidden="true"
            />
            选中
          </span>
          <span className="map-legend-item">
            <i
              className="map-legend-swatch is-excluded"
              aria-hidden="true"
            />
            排除
          </span>
          <span className="map-legend-hint">
            <LocateFixed size={13} aria-hidden="true" />
            点选岛屿查看路线
          </span>
        </div>
      </div>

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
