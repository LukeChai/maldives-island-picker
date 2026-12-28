import { type GeoPermissibleObjects, geoIdentity, geoPath } from "d3-geo";
import { useId, useMemo } from "react";
import atollData from "../../assets/maldives-atolls.json";
import type { MatchResult } from "../../data/types";
import { clampMapZoom } from "../../lib/mapView";
import { MapPin } from "./MapPin";

interface MapCanvasProps {
  results: MatchResult[];
  favorites: string[];
  selectedId: string | null;
  zoom: number;
  onSelect: (id: string) => void;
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

export function MapCanvas({
  results,
  favorites,
  selectedId,
  zoom,
  onSelect,
}: MapCanvasProps) {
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
  const scaleTransform = `translate(${mapWidth / 2} ${
    mapHeight / 2
  }) scale(${clampMapZoom(zoom)}) translate(${-mapWidth / 2} ${
    -mapHeight / 2
  })`;

  return (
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
        <linearGradient id={waterGradientId} x1="0" y1="0" x2="1" y2="1">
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
          const [x, y] = project(
            result.island.coordinates.lng,
            result.island.coordinates.lat,
          );

          return (
            <MapPin
              key={result.island.id}
              result={result}
              x={x}
              y={y}
              favorite={favorites.includes(result.island.id)}
              selected={result.island.id === selectedId}
              pinShadowId={pinShadowId}
              onSelect={onSelect}
            />
          );
        })}
      </g>
    </svg>
  );
}
