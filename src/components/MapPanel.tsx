import { type GeoPermissibleObjects, geoIdentity, geoPath } from "d3-geo";
import {
  Compass,
  Heart,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { useId, useMemo, useState } from "react";
import atollData from "../assets/maldives-atolls.json";
import {
  type Island,
  type MatchResult,
  transferLabels,
} from "../data/types";
import type { MapFilterChip } from "../lib/mapFilterChips";

interface MapPanelProps {
  results: MatchResult[];
  favorites: string[];
  selectedId: string | null;
  activeFilters: MapFilterChip[];
  onRemoveFilter: (id: string) => void;
  onSelect: (id: string) => void;
  onOpenCompare: () => void;
}

const airport = { lng: 73.499, lat: 4.192 };
const mapWidth = 960;
const mapHeight = 580;
const horizontalChartStretch = 3.6;

const atollLabels = [
  { name: "Haa Alif", lng: 73.16, lat: 6.88 },
  { name: "Raa / Noonu", lng: 73.08, lat: 5.72 },
  { name: "Baa", lng: 72.97, lat: 5.03 },
  { name: "Kaafu", lng: 73.49, lat: 4.47 },
  { name: "Ari", lng: 72.83, lat: 3.77 },
  { name: "Dhaalu", lng: 72.9, lat: 2.9 },
  { name: "Laamu", lng: 73.51, lat: 1.83 },
];

function markerPath(mode: Island["transfer"]["mode"], size: number) {
  if (mode === "seaplane") {
    return `M 0 ${-size} L ${size} 0 L 0 ${size} L ${-size} 0 Z`;
  }
  if (mode === "domestic-flight-plus-speedboat") {
    return `M ${-size * 0.8} ${-size * 0.8} H ${size * 0.8} V ${
      size * 0.8
    } H ${-size * 0.8} Z`;
  }
  return "";
}

function pinPriority(
  result: MatchResult,
  selectedId: string | null,
  favorites: string[],
) {
  if (result.island.id === selectedId) {
    return 4;
  }
  if (favorites.includes(result.island.id)) {
    return 3;
  }
  return result.isMatch ? 2 : 1;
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
  const mapId = useId().replace(/:/g, "");
  const titleId = `map-title-${mapId}`;
  const descriptionId = `map-description-${mapId}`;
  const gridId = `map-grid-${mapId}`;
  const waterGradientId = `map-water-gradient-${mapId}`;
  const waterGlowId = `map-water-glow-${mapId}`;
  const pinShadowId = `map-pin-shadow-${mapId}`;

  const { atollPath, project, chartStretchTransform } = useMemo(() => {
    const projection = geoIdentity().reflectY(true).fitExtent(
      [
        [56, 44],
        [mapWidth - 56, mapHeight - 50],
      ],
      atollData as unknown as GeoPermissibleObjects,
    );
    const path = geoPath(projection);
    const stretchX = (x: number) =>
      mapWidth / 2 + (x - mapWidth / 2) * horizontalChartStretch;
    return {
      atollPath: path(atollData as unknown as GeoPermissibleObjects) ?? "",
      project: (lng: number, lat: number) => {
        const point = projection([lng, lat]) ?? [0, 0];
        return [stretchX(point[0]), point[1]];
      },
      chartStretchTransform: `translate(${mapWidth / 2} 0) scale(${horizontalChartStretch} 1) translate(${-mapWidth / 2} 0)`,
    };
  }, []);

  const selected = results.find((result) => result.island.id === selectedId);
  const matchCount = results.filter((result) => result.isMatch).length;
  const excludedCount = results.length - matchCount;
  const favoriteCount = results.filter((result) =>
    favorites.includes(result.island.id),
  ).length;
  const emptyReasons = useMemo(
    () => mostCommonExcludedReasons(results),
    [results],
  );
  const orderedResults = useMemo(
    () =>
      [...results].sort(
        (left, right) =>
          pinPriority(left, selectedId, favorites) -
          pinPriority(right, selectedId, favorites),
      ),
    [favorites, results, selectedId],
  );

  const [airportX, airportY] = project(airport.lng, airport.lat);
  const selectedPoint = selected
    ? project(selected.island.coordinates.lng, selected.island.coordinates.lat)
    : null;
  const scaleTransform = `translate(${mapWidth / 2} ${mapHeight / 2}) scale(${zoom}) translate(${
    -mapWidth / 2
  } ${-mapHeight / 2})`;

  return (
    <section
      className={`map-panel ${matchCount === 0 ? "has-empty-results" : ""}`}
      aria-label="马尔代夫度假岛地图"
    >
      <div className="map-decision-bar map-results-overlay">
        <div
          className={`map-decision-capsule ${
            matchCount === 0 ? "is-empty" : ""
          }`}
        >
          <span className="map-decision-mark" aria-hidden="true">
            <Compass size={16} />
          </span>
          <span className="map-decision-copy">
            <span className="map-count" aria-live="polite" aria-atomic="true">
              <strong>{matchCount}</strong> 座岛符合当前条件
            </span>
            <span className="map-decision-muted">
              {excludedCount} 座暂不匹配 · 共收录 {results.length} 座
            </span>
          </span>
        </div>

        <span className="map-favorites-capsule">
          <Heart size={14} aria-hidden="true" />
          已收藏 <strong>{favoriteCount}</strong> / 5
        </span>
      </div>

      {activeFilters.length > 0 && (
        <div className="map-active-filters" aria-label="当前地图筛选">
          {activeFilters.map((chip) => (
            <button
              type="button"
              className="map-filter-chip"
              key={chip.id}
              onClick={() => onRemoveFilter(chip.id)}
            >
              <span>{chip.label}</span>
              <X size={13} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      <div className="map-stage">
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

        <div className="map-toolbar" aria-label="地图缩放控制">
          <button
            type="button"
            className="map-icon-button"
            onClick={() => setZoom((value) => Math.min(2.4, value + 0.2))}
            aria-label="放大地图"
            title="放大地图"
          >
            <Plus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="map-icon-button"
            onClick={() => setZoom((value) => Math.max(1, value - 0.2))}
            aria-label="缩小地图"
            title="缩小地图"
            disabled={zoom === 1}
          >
            <Minus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="map-icon-button"
            onClick={() => setZoom(1)}
            aria-label="重置地图视角"
            title="重置地图视角"
          >
            <RotateCcw size={17} aria-hidden="true" />
          </button>
        </div>

        <svg
          className="maldives-map"
          viewBox={`0 0 ${mapWidth} ${mapHeight}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-labelledby={`${titleId} ${descriptionId}`}
        >
          <title id={titleId}>马尔代夫度假岛分布图</title>
          <desc id={descriptionId}>
            展示已收录的 {results.length}{" "}
            座度假岛、匹配状态、收藏状态以及从维拉纳机场出发的路线。
          </desc>
          <defs>
            <linearGradient
              id={waterGradientId}
              x1="0"
              y1="0"
              x2="1"
              y2="1"
            >
              <stop offset="0%" stopColor="#06182b" />
              <stop offset="52%" stopColor="#08233c" />
              <stop offset="100%" stopColor="#04101f" />
            </linearGradient>
            <radialGradient id={waterGlowId} cx="52%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.1" />
              <stop offset="48%" stopColor="#22d3ee" stopOpacity="0.035" />
              <stop offset="100%" stopColor="#030d1a" stopOpacity="0" />
            </radialGradient>
            <pattern
              id={gridId}
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path className="map-grid-line" d="M 40 0 L 0 0 0 40" />
            </pattern>
            <filter
              id={pinShadowId}
              x="-100%"
              y="-100%"
              width="300%"
              height="300%"
            >
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="2.5"
                floodColor="#13343B"
                floodOpacity="0.16"
              />
            </filter>
          </defs>

          <rect
            className="map-water"
            width={mapWidth}
            height={mapHeight}
            fill={`url(#${waterGradientId})`}
          />
          <rect
            className="map-water-glow"
            width={mapWidth}
            height={mapHeight}
            fill={`url(#${waterGlowId})`}
          />
          <rect
            className="map-water-grid"
            width={mapWidth}
            height={mapHeight}
            fill={`url(#${gridId})`}
          />

          <g className="map-chart" transform={scaleTransform}>
            <path
              className="atoll-shape"
              d={atollPath}
              transform={chartStretchTransform}
            />

            {atollLabels.map((label) => {
              const [x, y] = project(label.lng, label.lat);
              return (
                <g className="map-atoll-label" key={label.name}>
                  <circle cx={x} cy={y} r="2.5" />
                  <text x={x + 8} y={y + 3}>
                    {label.name}
                  </text>
                </g>
              );
            })}

            {selectedPoint && (
              <path
                className="map-route"
                d={`M ${airportX} ${airportY} Q ${
                  (airportX + selectedPoint[0]) / 2 + 34
                } ${(airportY + selectedPoint[1]) / 2 - 30} ${
                  selectedPoint[0]
                } ${selectedPoint[1]}`}
              />
            )}

            <g
              className="airport-marker"
              transform={`translate(${airportX} ${airportY})`}
            >
              <circle className="airport-marker-ring" r="10" />
              <path
                className="airport-marker-plane"
                d="M -5 -1 H 5 M 0 -6 V 7 M -6 4 L 0 1 L 6 4"
              />
              <text x="15" y="4">
                Velana 机场
              </text>
            </g>

            {orderedResults.map((result) => {
              const island = result.island;
              const [x, y] = project(
                island.coordinates.lng,
                island.coordinates.lat,
              );
              const selectedNow = island.id === selectedId;
              const isFavorite = favorites.includes(island.id);
              const markerSize = selectedNow
                ? 9
                : isFavorite
                  ? 7.5
                  : result.isMatch
                    ? 6.5
                    : 5.5;
              const tooltip =
                result.score === null
                  ? `${island.nameZh} / ${island.name} · ${transferLabels[island.transfer.mode]}`
                  : `${island.nameZh} / ${island.name} · 匹配 ${result.score}%`;
              const stateClasses = [
                "map-island-pin",
                result.isMatch ? "is-matched" : "is-excluded",
                selectedNow ? "is-selected" : "",
                isFavorite ? "is-favorite" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <g
                  key={island.id}
                  className={stateClasses}
                  transform={`translate(${x} ${y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${island.nameZh}，${island.name}，${
                    result.isMatch ? "符合筛选" : "已被筛选排除"
                  }${isFavorite ? "，已收藏" : ""}`}
                  aria-pressed={selectedNow}
                  onClick={() => onSelect(island.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(island.id);
                    }
                  }}
                >
                  <title>{tooltip}</title>
                  {isFavorite && (
                    <circle
                      className="map-favorite-ring"
                      r={markerSize + 5}
                    />
                  )}
                  {selectedNow && (
                    <>
                      <circle
                        className="map-selected-halo"
                        r={markerSize + 7}
                      />
                      <circle
                        className="map-selected-core"
                        r={markerSize + 3}
                      />
                    </>
                  )}
                  {island.transfer.mode === "speedboat" ? (
                    <circle
                      className="map-pin-shape"
                      r={markerSize}
                      filter={`url(#${pinShadowId})`}
                    />
                  ) : (
                    <path
                      className="map-pin-shape"
                      d={markerPath(island.transfer.mode, markerSize)}
                      filter={`url(#${pinShadowId})`}
                    />
                  )}
                  {isFavorite && !selectedNow && (
                    <g
                      className="map-favorite-capsule"
                      transform={`translate(10 ${markerSize + 3})`}
                    >
                      <rect width="35" height="16" rx="8" />
                      <text x="17.5" y="11.2" textAnchor="middle">
                        收藏
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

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
                <strong>{transferLabels[selected.island.transfer.mode]}</strong>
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
            <i className="map-legend-swatch is-matched" aria-hidden="true" />
            匹配
          </span>
          <span className="map-legend-item">
            <i className="map-legend-swatch is-favorite" aria-hidden="true" />
            收藏
          </span>
          <span className="map-legend-item">
            <i className="map-legend-swatch is-selected" aria-hidden="true" />
            选中
          </span>
          <span className="map-legend-item">
            <i className="map-legend-swatch is-excluded" aria-hidden="true" />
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
              {island.nameZh} {island.name}，{isMatch ? "符合筛选" : "已排除"}
              {favorites.includes(island.id) ? "，已收藏" : ""}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
