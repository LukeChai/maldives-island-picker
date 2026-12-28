import {
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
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
import { transferLabels } from "../../data/types";
import {
  clampMapPan,
  mapZoomTransform,
  mapViewOverrides,
  projectIslandToChart,
  resolveMarkerPoints,
  type MapPan,
} from "../../lib/mapView";
import { MapPin } from "./MapPin";

interface MapCanvasProps {
  results: MatchResult[];
  favorites: string[];
  selectedId: string | null;
  zoom: number;
  pan: MapPan;
  onPanChange: (pan: MapPan) => void;
  onSelect: (id: string) => void;
  onShowReason: (id: string | null) => void;
}

interface DragState {
  pointerId: number;
  start: { x: number; y: number };
  startPan: MapPan;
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
  pan,
  onPanChange,
  onSelect,
  onShowReason,
}: MapCanvasProps) {
  const mapId = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const dragState = useRef<DragState | null>(null);
  const [dragging, setDragging] = useState(false);
  const titleId = `map-title-${mapId}`;
  const descriptionId = `map-description-${mapId}`;
  const atollHaloId = `atoll-halo-${mapId}`;
  const lagoonInnerId = `lagoon-inner-${mapId}`;
  const radarGlowId = `radar-glow-${mapId}`;
  const cyanGlowId = `cyan-glow-${mapId}`;
  const goldGlowId = `gold-glow-${mapId}`;

  const selected = results.find((result) => result.island.id === selectedId);
  const markerPoints = useMemo(
    () => resolveMarkerPoints(results, mapViewOverrides),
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

  const selectedPoint = selected ? markerPoints[selected.island.id] : null;
  const routeControl = selectedPoint
    ? {
        x: (chartFrame.airport.x + selectedPoint.x) / 2,
        y: (chartFrame.airport.y + selectedPoint.y) / 2 - 34,
      }
    : null;
  const routeMidpoint =
    selectedPoint && routeControl
      ? {
          x:
            chartFrame.airport.x * 0.25 +
            routeControl.x * 0.5 +
            selectedPoint.x * 0.25,
          y:
            chartFrame.airport.y * 0.25 +
            routeControl.y * 0.5 +
            selectedPoint.y * 0.25,
        }
      : null;
  const transferPillWidth = 112;
  const transferPillHeight = 24;
  const transferPillPoint = routeMidpoint
    ? {
        x: Math.min(
          chartFrame.width - transferPillWidth - 8,
          Math.max(8, routeMidpoint.x - transferPillWidth / 2),
        ),
        y: Math.min(
          chartFrame.height - transferPillHeight - 8,
          Math.max(8, routeMidpoint.y - transferPillHeight / 2),
        ),
      }
    : null;
  const scaleTransform = mapZoomTransform(zoom, pan);
  const canPan = zoom > 1;

  const chartPointFromPointer = (
    event: ReactPointerEvent<SVGSVGElement>,
  ) => {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return null;

    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(matrix.inverse());
  };

  const finishPan = (
    event: ReactPointerEvent<SVGSVGElement>,
  ) => {
    if (dragState.current?.pointerId !== event.pointerId) return;

    dragState.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div className="map-canvas-frame">
      <svg
        ref={svgRef}
        className={`maldives-map ${canPan ? "is-pannable" : ""} ${
          dragging ? "is-dragging" : ""
        }`}
        viewBox={`0 0 ${chartFrame.width} ${chartFrame.height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-labelledby={`${titleId} ${descriptionId}`}
        onPointerDown={(event) => {
          if (!canPan || event.button !== 0) return;
          if (
            event.target instanceof Element &&
            event.target.closest(".map-island-pin")
          ) {
            return;
          }

          const point = chartPointFromPointer(event);
          if (!point) return;

          dragState.current = {
            pointerId: event.pointerId,
            start: { x: point.x, y: point.y },
            startPan: pan,
          };
          setDragging(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const drag = dragState.current;
          if (!drag || drag.pointerId !== event.pointerId) return;

          const point = chartPointFromPointer(event);
          if (!point) return;

          onPanChange(
            clampMapPan(
              {
                x: drag.startPan.x + point.x - drag.start.x,
                y: drag.startPan.y + point.y - drag.start.y,
              },
              zoom,
            ),
          );
        }}
        onPointerUp={finishPan}
        onPointerCancel={finishPan}
        onLostPointerCapture={() => {
          dragState.current = null;
          setDragging(false);
        }}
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
                    y={label.text.y + 17}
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

          {selected &&
            selectedPoint &&
            routeControl &&
            transferPillPoint && (
              <g
                className="map-route-layer"
                aria-hidden="true"
                pointerEvents="none"
              >
                <path
                  className="map-route"
                  aria-hidden="true"
                  pointerEvents="none"
                  d={`M ${chartFrame.airport.x},${chartFrame.airport.y} Q ${routeControl.x},${routeControl.y} ${selectedPoint.x},${selectedPoint.y}`}
                />
                <g
                  className="map-transfer-pill"
                  transform={`translate(${transferPillPoint.x} ${transferPillPoint.y})`}
                >
                  <rect
                    width={transferPillWidth}
                    height={transferPillHeight}
                    rx={transferPillHeight / 2}
                  />
                  <text
                    x={transferPillWidth / 2}
                    y="15.5"
                    textAnchor="middle"
                  >
                    {transferLabels[selected.island.transfer.mode]}{" "}
                    {selected.island.transfer.minutes} 分钟
                  </text>
                </g>
              </g>
            )}

          <g
            className="airport-marker"
            transform={`translate(${chartFrame.airport.x} ${chartFrame.airport.y})`}
            aria-hidden="true"
            pointerEvents="none"
          >
            <circle className="airport-marker-ring" r="9.5" />
            <path
              className="airport-marker-plane"
              d="M0,-7.2 L1.6,-2.4 L7,0.8 L7,2.7 L1.4,1.2 L1.4,5.5 L3.1,6.9 L3.1,8.2 L0,7.2 L-3.1,8.2 L-3.1,6.9 L-1.4,5.5 L-1.4,1.2 L-7,2.7 L-7,0.8 L-1.6,-2.4 Z"
            />
            <g className="airport-marker-capsule" transform="translate(15 -11)">
              <rect width="69" height="22" rx="11" />
              <text x="34.5" y="14.4" textAnchor="middle">
                MLE 机场
              </text>
            </g>
          </g>

          {orderedResults.map((result) => {
            const projectedPoint = projectIslandToChart(
              result.island.coordinates.lng,
              result.island.coordinates.lat,
            );
            const point =
              markerPoints[result.island.id] ?? projectedPoint;

            return (
              <MapPin
                key={result.island.id}
                result={result}
                point={point}
                projectedPoint={projectedPoint}
                favorite={favorites.includes(result.island.id)}
                selected={result.island.id === selectedId}
                onSelect={onSelect}
                onShowReason={onShowReason}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
}
