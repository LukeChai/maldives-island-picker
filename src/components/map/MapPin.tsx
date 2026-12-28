import type { ChartPoint } from "../../data/mapChart";
import type { MatchResult } from "../../data/types";
import { transferLabels } from "../../data/types";
import { transferGlyph } from "../../lib/mapView";

interface MapPinProps {
  result: MatchResult;
  point: ChartPoint;
  projectedPoint: ChartPoint;
  favorite: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
  onShowReason: (id: string | null) => void;
}

const teardropPath =
  "M0,-13 C-4.5,-13 -7.6,-9.6 -7.6,-5.2 C-7.6,-1.1 0,6 0,6 C0,6 7.6,-1.1 7.6,-5.2 C7.6,-9.6 4.5,-13 0,-13 Z";

function ExcludedMarker({
  glyph,
  size,
}: {
  glyph: ReturnType<typeof transferGlyph>;
  size: number;
}) {
  if (glyph === "diamond") {
    return (
      <path
        className="map-pin-shape is-excluded-shape"
        d={`M0 ${-size} L${size} 0 L0 ${size} L${-size} 0 Z`}
      />
    );
  }

  if (glyph === "triangle") {
    return (
      <path
        className="map-pin-shape is-excluded-shape"
        d={`M0 ${-size} L${size * 0.92} ${size * 0.72} L${
          -size * 0.92
        } ${size * 0.72} Z`}
      />
    );
  }

  return (
    <circle
      className="map-pin-shape is-excluded-shape"
      r={size}
    />
  );
}

export function MapPin({
  result,
  point,
  projectedPoint,
  favorite,
  selected,
  onSelect,
  onShowReason,
}: MapPinProps) {
  const { island } = result;
  const glyph = transferGlyph(island.transfer.mode);
  const markerSize = favorite ? 7.25 : 6.4;
  const offsetX = projectedPoint.x - point.x;
  const offsetY = projectedPoint.y - point.y;
  const offsetDistance = Math.hypot(offsetX, offsetY);
  const hasLeaderTick = offsetDistance > 10;
  const leaderScale = hasLeaderTick
    ? Math.min(10, offsetDistance) / offsetDistance
    : 0;
  const exclusionReason =
    result.excludedReasons.join("；") || "未满足当前筛选条件";
  const matchState = result.isMatch
    ? result.score === null
      ? "符合筛选，编辑推荐"
      : `符合筛选，匹配 ${result.score}%`
    : `已被筛选排除，排除原因：${exclusionReason}`;
  const transferLabel = transferLabels[island.transfer.mode];
  const ariaLabel = `${island.nameZh}，${island.name}，${matchState}，上岛交通：${transferLabel}${
    favorite ? "，已收藏" : ""
  }`;
  const stateClasses = [
    "map-island-pin",
    result.isMatch ? "is-matched" : "is-excluded",
    selected ? "is-selected" : "",
    favorite ? "is-favorite" : "",
    hasLeaderTick ? "has-leader-tick" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const calloutText =
    result.score === null ? "编辑推荐" : `匹配 ${result.score}%`;
  const calloutWidth = result.score === null ? 126 : 136;
  const calloutX =
    point.x + calloutWidth + 18 > 780 ? -calloutWidth - 13 : 13;
  const calloutY = point.y < 54 ? 17 : -48;

  const showReason = () => {
    if (!result.isMatch) onShowReason(island.id);
  };
  const clearReason = () => onShowReason(null);

  return (
    <g
      className={stateClasses}
      transform={`translate(${point.x} ${point.y})`}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-pressed={selected}
      data-island-id={island.id}
      data-chart-x={point.x}
      data-chart-y={point.y}
      onClick={() => onSelect(island.id)}
      onFocus={showReason}
      onBlur={clearReason}
      onMouseEnter={showReason}
      onMouseLeave={clearReason}
      onPointerEnter={showReason}
      onPointerLeave={clearReason}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(island.id);
        }
      }}
    >
      <title>
        {island.nameZh} / {island.name} · {transferLabel}
        {result.isMatch
          ? result.score === null
            ? " · 编辑推荐"
            : ` · 匹配 ${result.score}%`
          : ` · ${exclusionReason}`}
      </title>

      {hasLeaderTick && (
        <line
          className="map-pin-leader-tick"
          x1="0"
          y1="0"
          x2={offsetX * leaderScale}
          y2={offsetY * leaderScale}
        />
      )}

      {selected && (
        <g
          className="map-selected-radar map-radar-pulse"
          aria-hidden="true"
        >
          <circle className="is-outer" r="36" />
          <circle className="is-middle" r="24" />
          <circle className="is-inner" r="14" />
        </g>
      )}

      {favorite && (
        <>
          <circle
            className="map-favorite-ring"
            r={selected ? 12 : markerSize + 4.2}
          />
          <g className="map-favorite-capsule">
            <rect x="8" y="7" width="34" height="16" rx="8" />
            <text x="25" y="18.3" textAnchor="middle">
              收藏
            </text>
          </g>
        </>
      )}

      {result.isMatch || selected ? (
        <path className="map-pin-shape is-teardrop" d={teardropPath} />
      ) : (
        <ExcludedMarker glyph={glyph} size={markerSize} />
      )}

      {selected && (
        <g
          className="map-selected-callout"
          transform={`translate(${calloutX} ${calloutY})`}
          aria-hidden="true"
        >
          <rect width={calloutWidth} height="30" rx="15" />
          <text className="map-selected-callout-name" x="12" y="19">
            {island.nameZh}
          </text>
          <text
            className="map-selected-callout-score"
            x={calloutWidth - 12}
            y="19"
            textAnchor="end"
          >
            {calloutText}
          </text>
        </g>
      )}
    </g>
  );
}
