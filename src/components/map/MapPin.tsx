import type { MatchResult } from "../../data/types";
import { transferLabels } from "../../data/types";

interface MapPinProps {
  result: MatchResult;
  x: number;
  y: number;
  favorite: boolean;
  selected: boolean;
  pinShadowId: string;
  onSelect: (id: string) => void;
}

function markerPath(
  mode: MatchResult["island"]["transfer"]["mode"],
  size: number,
) {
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

export function MapPin({
  result,
  x,
  y,
  favorite,
  selected,
  pinShadowId,
  onSelect,
}: MapPinProps) {
  const { island } = result;
  const markerSize = selected ? 9 : favorite ? 7.5 : result.isMatch ? 6.5 : 5.5;
  const tooltip =
    result.score === null
      ? `${island.nameZh} / ${island.name} · ${transferLabels[island.transfer.mode]}`
      : `${island.nameZh} / ${island.name} · 匹配 ${result.score}%`;
  const stateClasses = [
    "map-island-pin",
    result.isMatch ? "is-matched" : "is-excluded",
    selected ? "is-selected" : "",
    favorite ? "is-favorite" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <g
      className={stateClasses}
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex={0}
      aria-label={`${island.nameZh}，${island.name}，${
        result.isMatch ? "符合筛选" : "已被筛选排除"
      }${favorite ? "，已收藏" : ""}`}
      aria-pressed={selected}
      onClick={() => onSelect(island.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(island.id);
        }
      }}
    >
      <title>{tooltip}</title>
      {favorite && (
        <circle className="map-favorite-ring" r={markerSize + 5} />
      )}
      {selected && (
        <>
          <circle className="map-selected-halo" r={markerSize + 7} />
          <circle className="map-selected-core" r={markerSize + 3} />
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
      {favorite && !selected && (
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
}
