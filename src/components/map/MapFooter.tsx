import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { MapFilterChip } from "../../lib/mapFilterChips";

interface MapFooterProps {
  matchCount: number;
  excludedCount: number;
  favoriteCount: number;
  activeFilters: MapFilterChip[];
  onRemoveFilter: (id: string) => void;
  onOpenCompare: () => void;
}

export function MapFooter({
  matchCount,
  excludedCount,
  favoriteCount,
  activeFilters,
  onRemoveFilter,
  onOpenCompare,
}: MapFooterProps) {
  const footerRef = useRef<HTMLElement>(null);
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

    footerRef.current
      ?.closest(".map-panel")
      ?.querySelector<HTMLElement>(".map-stage")
      ?.focus();
  }, [activeFilters]);

  return (
    <footer className="map-footer" ref={footerRef}>
      <div className="map-footer-main">
        <div className="map-footer-filters">
          <span className="map-filter-summary">
            筛选 <strong>{activeFilters.length}</strong>
          </span>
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

        <div className="map-footer-shortlist">
          <span className="map-footer-favorites">
            心仪收藏 {favoriteCount} / 5
          </span>
          <span className="map-footer-hint">满 2 座即可并排对比</span>
          <button
            type="button"
            className="map-footer-compare"
            onClick={onOpenCompare}
            disabled={favoriteCount < 2}
          >
            并排对比
          </button>
        </div>
      </div>

      <div className="map-footer-legend" aria-label="地图标记图例">
        <span className="map-footer-count is-matched">
          <span
            className="map-footer-swatch is-matched"
            aria-hidden="true"
          />
          匹配 ({matchCount})
        </span>
        <span className="map-footer-count is-excluded">
          <span
            className="map-footer-swatch is-excluded"
            aria-hidden="true"
          />
          暂不匹配 ({excludedCount})
        </span>
        <span className="map-footer-divider" aria-hidden="true">
          |
        </span>
        <span className="map-transfer-legend">
          <span className="map-transfer-mode">
            <i className="is-speedboat" aria-hidden="true">
              ●
            </i>{" "}
            快艇
          </span>
          <span className="map-transfer-mode">
            <i className="is-seaplane" aria-hidden="true">
              ◆
            </i>{" "}
            水飞
          </span>
          <span className="map-transfer-mode">
            <i className="is-domestic" aria-hidden="true">
              ▲
            </i>{" "}
            内飞
          </span>
        </span>
      </div>
    </footer>
  );
}
