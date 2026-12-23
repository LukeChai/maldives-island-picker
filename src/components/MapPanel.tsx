import { type GeoPermissibleObjects, geoIdentity, geoPath } from "d3-geo";
import {
  Compass,
  LocateFixed,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import { useMemo, useState } from "react";
import atollData from "../assets/maldives-atolls.json";
import {
  type Island,
  type MatchResult,
  transferLabels,
} from "../data/types";

interface MapPanelProps {
  results: MatchResult[];
  shortlist: string[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const airport = { lng: 73.499, lat: 4.192 };
const mapWidth = 960;
const mapHeight = 560;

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

export function MapPanel({
  results,
  shortlist,
  selectedId,
  onSelect,
}: MapPanelProps) {
  const [zoom, setZoom] = useState(1);
  const [hovered, setHovered] = useState<string | null>(null);

  const { atollPath, project, selected } = useMemo(() => {
    const projection = geoIdentity().reflectY(true).fitExtent(
      [
        [40, 30],
        [mapWidth - 40, mapHeight - 36],
      ],
      atollData as unknown as GeoPermissibleObjects,
    );
    const path = geoPath(projection);
    return {
      atollPath: path(atollData as unknown as GeoPermissibleObjects) ?? "",
      project: (lng: number, lat: number) =>
        projection([lng, lat]) ?? [0, 0],
      selected: results.find((result) => result.island.id === selectedId),
    };
  }, [results, selectedId]);

  const matchCount = results.filter((result) => result.isMatch).length;
  const [airportX, airportY] = project(airport.lng, airport.lat);
  const selectedPoint = selected
    ? project(selected.island.coordinates.lng, selected.island.coordinates.lat)
    : null;
  const scaleTransform = `translate(${mapWidth / 2} ${mapHeight / 2}) scale(${zoom}) translate(${
    -mapWidth / 2
  } ${-mapHeight / 2})`;

  return (
    <section className="map-panel" aria-label="马尔代夫度假岛地图">
      <div className="map-heading">
        <div>
          <p className="map-kicker">
            <Compass size={15} aria-hidden="true" />
            环礁导航图
          </p>
          <h1>沿着环礁，缩小选择</h1>
        </div>
        <p className="map-count" aria-live="polite">
          <strong>{matchCount}</strong>
          <span>座岛符合当前条件</span>
        </p>
      </div>

      <div className="map-stage">
        <svg
          className="maldives-map"
          viewBox={`0 0 ${mapWidth} ${mapHeight}`}
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-labelledby="map-title map-description"
        >
          <title id="map-title">马尔代夫度假岛分布图</title>
          <desc id="map-description">
            展示已收录的 36 座度假岛、上岛交通方式以及从机场出发的路线。
          </desc>
          <defs>
            <pattern
              id="map-grid"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path d="M 28 0 L 0 0 0 28" className="map-grid-line" />
            </pattern>
            <filter id="pin-shadow" x="-100%" y="-100%" width="300%" height="300%">
              <feDropShadow
                dx="0"
                dy="2"
                stdDeviation="2"
                floodColor="#12333a"
                floodOpacity="0.18"
              />
            </filter>
          </defs>
          <rect width={mapWidth} height={mapHeight} fill="url(#map-grid)" />
          <g transform={scaleTransform}>
            <path className="atoll-shape" d={atollPath} />

            {atollLabels.map((label) => {
              const [x, y] = project(label.lng, label.lat);
              return (
                <g className="atoll-label" key={label.name}>
                  <circle cx={x} cy={y} r="3" />
                  <text x={x + 8} y={y + 3}>
                    {label.name}
                  </text>
                </g>
              );
            })}

            {selectedPoint && (
              <path
                className="flight-route"
                d={`M ${airportX} ${airportY} Q ${
                  (airportX + selectedPoint[0]) / 2 + 30
                } ${(airportY + selectedPoint[1]) / 2 - 26} ${
                  selectedPoint[0]
                } ${selectedPoint[1]}`}
              />
            )}

            <g
              className="airport-marker"
              transform={`translate(${airportX} ${airportY})`}
            >
              <circle r="9" />
              <path d="M -5 -1 H 5 M 0 -6 V 7 M -6 4 L 0 1 L 6 4" />
              <text x="14" y="4">
                Velana 机场
              </text>
            </g>

            {results.map((result) => {
              const island = result.island;
              const [x, y] = project(
                island.coordinates.lng,
                island.coordinates.lat,
              );
              const selectedNow = island.id === selectedId;
              const inShortlist = shortlist.includes(island.id);
              const isHovered = hovered === island.id;
              const status = !result.isMatch
                ? "excluded"
                : selectedNow
                  ? "selected"
                  : "matched";
              const tooltip =
                result.score === null
                  ? `${island.nameZh} · ${transferLabels[island.transfer.mode]}`
                  : `${island.nameZh} · 匹配 ${result.score}%`;

              return (
                <g
                  key={island.id}
                  className={`island-pin ${status} ${
                    inShortlist ? "shortlisted" : ""
                  }`}
                  transform={`translate(${x} ${y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${island.nameZh}，${island.name}，${
                    result.isMatch ? "符合筛选" : "已被筛选排除"
                  }`}
                  onClick={() => onSelect(island.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(island.id);
                    }
                  }}
                  onMouseEnter={() => setHovered(island.id)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(island.id)}
                  onBlur={() => setHovered(null)}
                >
                  {inShortlist && <circle className="shortlist-ring" r="13" />}
                  {island.transfer.mode === "speedboat" ? (
                    <circle
                      className="pin-shape"
                      r={selectedNow || isHovered ? 8 : 6}
                    />
                  ) : (
                    <path
                      className="pin-shape"
                      d={markerPath(
                        island.transfer.mode,
                        selectedNow || isHovered ? 8 : 6,
                      )}
                    />
                  )}
                  {(selectedNow || isHovered) && (
                    <g className="pin-label">
                      <rect x="13" y="-17" width={tooltip.length * 12 + 18} height="27" rx="4" />
                      <text x="23" y="1">
                        {tooltip}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        <div className="map-tools" aria-label="地图控制">
          <button
            type="button"
            className="icon-button"
            onClick={() => setZoom((value) => Math.min(2.4, value + 0.2))}
            aria-label="放大地图"
            title="放大地图"
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setZoom((value) => Math.max(1, value - 0.2))}
            aria-label="缩小地图"
            title="缩小地图"
          >
            <Minus size={18} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setZoom(1)}
            aria-label="重置地图缩放"
            title="重置地图缩放"
          >
            <RotateCcw size={17} />
          </button>
        </div>

        <div className="map-legend" aria-label="地图图例">
          <span>
            <i className="legend-symbol speedboat" /> 快艇
          </span>
          <span>
            <i className="legend-symbol seaplane" /> 水飞
          </span>
          <span>
            <i className="legend-symbol domestic" /> 内飞
          </span>
          <span className="legend-note">
            <LocateFixed size={14} aria-hidden="true" />
            点击点位查看
          </span>
        </div>
      </div>

      <ul className="visually-hidden" aria-label="地图岛屿文字列表">
        {results.map(({ island, isMatch }) => (
          <li key={island.id}>
            <button type="button" onClick={() => onSelect(island.id)}>
              {island.nameZh} {island.name}，{isMatch ? "符合筛选" : "已排除"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
