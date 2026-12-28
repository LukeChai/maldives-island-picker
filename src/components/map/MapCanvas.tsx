import { useId, useMemo } from "react";
import {
  atolls,
  bathymetricContours,
  chartFrame,
  compassRose,
  labels,
  leaderLines,
  oceanGridLines,
  reefIslets,
  transferRings,
} from "../../data/mapChart";
import type { MatchResult } from "../../data/types";
import {
  mapZoomTransform,
  projectIslandToChart,
} from "../../lib/mapView";
import { MapPin } from "./MapPin";

interface MapCanvasProps {
  results: MatchResult[];
  favorites: string[];
  selectedId: string | null;
  zoom: number;
  onSelect: (id: string) => void;
}

const oceanLabels = [
  {
    id: "indian-ocean",
    className: "is-serif",
    text: "INDIAN OCEAN",
    x: 148,
    y: 340,
    transform: "rotate(-90 148 340)",
  },
  {
    id: "laccadive-sea",
    className: "is-serif",
    text: "LACCADIVE SEA",
    x: 640,
    y: 340,
    transform: "rotate(90 640 340)",
  },
  {
    id: "chart-coordinate",
    className: "is-coordinate",
    text: "04°10' N — 73°30' E",
    x: 128,
    y: 654,
    transform: undefined,
  },
] as const;

const reefIsletRadii = [
  1.5, 1.2, 1.4, 1.3, 1.6, 1.2, 1.5, 1.4, 1.3, 1.2, 1.6, 1.4, 1.5,
  1.3, 1.2, 1.6, 1.3, 1.5, 1.4, 1.5, 1.3, 1.3, 1.4, 1.2, 1.5, 1.3,
  1.2, 1.4, 1.3, 1.5, 1.3, 1.2, 1.5, 1.4, 1.2, 1.3,
] as const;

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
  const atollHaloId = `atoll-halo-${mapId}`;
  const lagoonInnerId = `lagoon-inner-${mapId}`;
  const radarGlowId = `radar-glow-${mapId}`;
  const cyanGlowId = `cyan-glow-${mapId}`;
  const goldGlowId = `gold-glow-${mapId}`;
  const goldTeardropId = `gold-teardrop-${mapId}`;
  const pinShadowId = `pin-shadow-${mapId}`;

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

  const selectedPoint = selected
    ? projectIslandToChart(
        selected.island.coordinates.lng,
        selected.island.coordinates.lat,
      )
    : null;
  const scaleTransform = mapZoomTransform(zoom);

  return (
    <div className="map-canvas-frame">
      <svg
        className="maldives-map"
        viewBox={`0 0 ${chartFrame.width} ${chartFrame.height}`}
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
          <radialGradient id={atollHaloId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#0e7490" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#04101f" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={lagoonInnerId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#041426" />
            <stop offset="55%" stopColor="#072840" />
            <stop offset="84%" stopColor="#0d5b73" />
            <stop offset="100%" stopColor="#22d3ee" />
          </radialGradient>
          <radialGradient id={radarGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e8c07a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#e8c07a" stopOpacity="0" />
          </radialGradient>
          <filter
            id={cyanGlowId}
            x="-45%"
            y="-45%"
            width="190%"
            height="190%"
          >
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter
            id={goldGlowId}
            x="-60%"
            y="-60%"
            width="220%"
            height="220%"
          >
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <g id={goldTeardropId}>
            <path
              d="M0,-14 C-4.8,-14 -8.2,-10.3 -8.2,-5.6 C-8.2,-1.2 0,6.5 0,6.5 C0,6.5 8.2,-1.2 8.2,-5.6 C8.2,-10.3 4.8,-14 0,-14 Z"
              fill="#e8c07a"
              stroke="#fff4d6"
              strokeWidth="1"
            />
            <circle cx="0" cy="-5.8" r="2.6" fill="#061628" />
          </g>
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

        <g className="map-chart" transform={scaleTransform}>
          <g
            className="map-ocean-grid"
            aria-hidden="true"
            pointerEvents="none"
          >
            {oceanGridLines.map((line, index) => (
              <line key={index} {...line} />
            ))}
          </g>

          <g
            className="map-bathymetry"
            aria-hidden="true"
            pointerEvents="none"
          >
            {bathymetricContours.map((path) => (
              <path key={path} d={path} />
            ))}
          </g>

          <g
            className="map-ocean-labels"
            aria-hidden="true"
            pointerEvents="none"
          >
            {oceanLabels.map((label) => (
              <text
                key={label.id}
                className={`map-ocean-label ${label.className}`}
                x={label.x}
                y={label.y}
                transform={label.transform}
                textAnchor="middle"
              >
                {label.text}
              </text>
            ))}
          </g>

          <g
            className="map-transfer-rings"
            aria-hidden="true"
            pointerEvents="none"
          >
            {transferRings.map((ring) => (
              <circle
                key={ring.radius}
                className="map-transfer-ring"
                cx={chartFrame.airport.x}
                cy={chartFrame.airport.y}
                r={ring.radius}
              />
            ))}
            {transferRings.map((ring) => (
              <text
                key={ring.label}
                className="map-transfer-range-label"
                x={ring.labelPoint.x}
                y={ring.labelPoint.y}
              >
                {ring.label}
              </text>
            ))}
          </g>

          <g
            className="map-atolls"
            aria-hidden="true"
            pointerEvents="none"
          >
            {atolls.map((atoll) => (
              <g
                key={atoll.id}
                className={`map-atoll ${
                  atoll.glow ? "is-glowing" : ""
                }`}
                transform={`translate(${atoll.center.x} ${atoll.center.y})`}
                aria-hidden="true"
                pointerEvents="none"
              >
                <ellipse
                  className="map-atoll-halo"
                  rx={atoll.halo.rx}
                  ry={atoll.halo.ry}
                  fill={`url(#${atollHaloId})`}
                />
                <path
                  className="map-atoll-reef"
                  d={atoll.reefPath}
                  fill={`url(#${lagoonInnerId})`}
                  filter={
                    atoll.glow ? `url(#${cyanGlowId})` : undefined
                  }
                />
                {atoll.rimPath && (
                  <path
                    className="map-atoll-rim"
                    d={atoll.rimPath}
                  />
                )}
              </g>
            ))}
          </g>

          <g
            className="map-reef-islets"
            aria-hidden="true"
            pointerEvents="none"
          >
            {reefIslets.map((islet, index) => (
              <circle
                key={`${islet.x}-${islet.y}`}
                className="map-reef-islet"
                cx={islet.x}
                cy={islet.y}
                r={
                  reefIsletRadii[index % reefIsletRadii.length] ?? 1.4
                }
              />
            ))}
          </g>

          <g
            className="map-leader-lines"
            aria-hidden="true"
            pointerEvents="none"
          >
            {leaderLines.map((line) => (
              <g
                key={line.id}
                className="map-leader-line"
                aria-hidden="true"
                pointerEvents="none"
              >
                <path
                  d={`M ${line.from.x} ${line.from.y} L ${line.to.x} ${line.to.y}`}
                />
                <circle cx={line.from.x} cy={line.from.y} r="1.8" />
              </g>
            ))}
          </g>

          <g
            className="map-atoll-labels"
            aria-hidden="true"
            pointerEvents="none"
          >
            {labels.map((label) => {
              const textAnchor =
                label.side === "left" ? "end" : "start";

              return (
                <g
                  key={label.id}
                  className="map-atoll-label"
                  aria-hidden="true"
                  pointerEvents="none"
                >
                  <text
                    className="map-atoll-label-primary"
                    x={label.text.x}
                    y={label.text.y}
                    textAnchor={textAnchor}
                  >
                    {label.nameZh}
                  </text>
                  <text
                    className="map-atoll-label-secondary"
                    x={label.text.x}
                    y={label.text.y + 13}
                    textAnchor={textAnchor}
                  >
                    {label.nameEn} · {label.note}
                  </text>
                </g>
              );
            })}
          </g>

          <g
            className="map-compass"
            transform={`translate(${compassRose.center.x} ${compassRose.center.y})`}
            aria-hidden="true"
            pointerEvents="none"
          >
            <circle className="map-compass-face" r={compassRose.radius} />
            <path className="map-compass-star" d={compassRose.starPath} />
            <text
              className="map-compass-north"
              x="0"
              y={compassRose.north.y - compassRose.center.y}
              textAnchor="middle"
            >
              N
            </text>
          </g>

          {selectedPoint && (
            <path
              className="map-route"
              aria-hidden="true"
              pointerEvents="none"
              d={`M ${chartFrame.airport.x} ${chartFrame.airport.y} Q ${
                (chartFrame.airport.x + selectedPoint.x) / 2 + 34
              } ${(chartFrame.airport.y + selectedPoint.y) / 2 - 30} ${
                selectedPoint.x
              } ${selectedPoint.y}`}
            />
          )}

          <g
            className="airport-marker"
            transform={`translate(${chartFrame.airport.x} ${chartFrame.airport.y})`}
            aria-hidden="true"
            pointerEvents="none"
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
            const point = projectIslandToChart(
              result.island.coordinates.lng,
              result.island.coordinates.lat,
            );

            return (
              <MapPin
                key={result.island.id}
                result={result}
                x={point.x}
                y={point.y}
                favorite={favorites.includes(result.island.id)}
                selected={result.island.id === selectedId}
                pinShadowId={pinShadowId}
                onSelect={onSelect}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
}
