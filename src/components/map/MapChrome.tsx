import { LocateFixed, Minus, Plus } from "lucide-react";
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
}: MapChromeProps) {
  return (
    <div className="map-chrome">
      <div className="map-topbar">
        <div className="map-mode-summary">
          <span className="map-mode-label">
            海图探索
            <span aria-hidden="true"> · </span>
            {totalCount} 座策展岛
          </span>

          <div className="map-summary-row">
            <div
              className={`map-decision-capsule ${
                matchCount === 0 ? "is-empty" : ""
              }`}
              aria-label={`${matchCount} 座岛符合当前条件，${excludedCount} 座暂不匹配，共收录 ${totalCount} 座`}
            >
              <span
                className="map-count"
                aria-live="polite"
                aria-atomic="true"
              >
                <strong>{matchCount}</strong>
                <span>座匹配</span>
              </span>
              <span className="map-decision-divider" aria-hidden="true" />
              <span className="map-excluded-count">
                {excludedCount} 座暂不匹配
              </span>
            </div>

            <span className="map-filter-state">
              {activeFilters.length > 0
                ? `${activeFilters.length} 项筛选生效`
                : "全部条件开放"}
            </span>
          </div>
        </div>

        <div
          className="map-toolbar is-horizontal is-vertical"
          aria-label="地图缩放控制"
        >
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
    </div>
  );
}
