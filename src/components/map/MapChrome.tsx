import { LocateFixed, Minus, Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { MapFilterChip } from "../../lib/mapFilterChips";

interface MapChromeProps {
  matchCount: number;
  excludedCount: number;
  totalCount: number;
  activeFilters: MapFilterChip[];
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onRemoveFilter: (id: string) => void;
}

export function MapChrome({
  matchCount,
  excludedCount,
  totalCount,
  activeFilters,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onRemoveFilter,
}: MapChromeProps) {
  const chromeRef = useRef<HTMLDivElement>(null);
  const chipButtons = useRef<Array<HTMLButtonElement | null>>([]);
  const pendingFocusIndex = useRef<number | null>(null);

  useEffect(() => {
    const focusIndex = pendingFocusIndex.current;
    if (focusIndex === null) return;

    pendingFocusIndex.current = null;
    const nextButton =
      chipButtons.current[focusIndex] ??
      chipButtons.current[Math.max(0, activeFilters.length - 1)];

    if (nextButton) {
      nextButton.focus();
      return;
    }

    chromeRef.current
      ?.closest(".map-panel")
      ?.querySelector<HTMLElement>(".map-stage")
      ?.focus();
  }, [activeFilters]);

  return (
    <div className="map-chrome" ref={chromeRef}>
      <div className="map-topbar">
        <div
          className={`map-decision-capsule ${
            matchCount === 0 ? "is-empty" : ""
          }`}
          aria-label={`${matchCount} 座岛符合当前条件，${excludedCount} 座暂不匹配，共收录 ${totalCount} 座`}
        >
          <span className="map-count" aria-live="polite" aria-atomic="true">
            <strong>{matchCount}</strong>
            <span>座岛符合当前条件</span>
          </span>
          <span className="map-decision-divider" aria-hidden="true" />
          <span className="map-excluded-count">
            {excludedCount} 座暂不匹配（灰点可查看原因）
          </span>
        </div>

        <div className="map-toolbar is-horizontal" aria-label="地图缩放控制">
          <button
            type="button"
            className="map-icon-button"
            onClick={onZoomIn}
            aria-label="放大海图"
            title="放大海图"
            disabled={zoom >= 1.8}
          >
            <Plus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="map-icon-button"
            onClick={onZoomOut}
            aria-label="缩小海图"
            title="缩小海图"
            disabled={zoom <= 1}
          >
            <Minus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="map-icon-button"
            onClick={onZoomReset}
            aria-label="重置视角"
            title="重置视角"
          >
            <LocateFixed size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className={`map-active-filters ${
          activeFilters.length === 0 ? "is-empty" : ""
        }`}
        aria-label="当前地图筛选"
      >
        {activeFilters.map((chip, index) => (
          <button
            type="button"
            className="map-filter-chip"
            key={chip.id}
            ref={(element) => {
              chipButtons.current[index] = element;
            }}
            onClick={() => {
              pendingFocusIndex.current = index;
              onRemoveFilter(chip.id);
            }}
            aria-label={`移除筛选：${chip.label}`}
          >
            <span>{chip.label}</span>
            <X size={13} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}
