interface MapFooterProps {
  matchCount: number;
  excludedCount: number;
  favoriteCount: number;
  onOpenCompare: () => void;
}

export function MapFooter({
  matchCount,
  excludedCount,
  favoriteCount,
  onOpenCompare,
}: MapFooterProps) {
  return (
    <footer className="map-footer">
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
            </i>
            {" "}快艇
          </span>
          <span className="map-transfer-mode">
            <i className="is-seaplane" aria-hidden="true">
              ◆
            </i>
            {" "}水飞
          </span>
          <span className="map-transfer-mode">
            <i className="is-domestic" aria-hidden="true">
              ▲
            </i>
            {" "}内飞
          </span>
        </span>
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
    </footer>
  );
}
