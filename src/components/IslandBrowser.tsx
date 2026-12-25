import { Heart, Info } from "lucide-react";
import {
  type MatchResult,
  positioningLabels,
  transferLabels,
} from "../data/types";

interface IslandBrowserProps {
  results: MatchResult[];
  selectedId: string | null;
  favorites: string[];
  onSelect: (id: string) => void;
}

function budgetRange(range: { min: number; max: number }) {
  return `$${range.min.toLocaleString("en-US")} – $${range.max.toLocaleString(
    "en-US",
  )}`;
}

export function IslandBrowser({
  results,
  selectedId,
  favorites,
  onSelect,
}: IslandBrowserProps) {
  const matchTotal = results.filter((result) => result.isMatch).length;
  const excludedTotal = results.length - matchTotal;
  const showingRecovery = matchTotal === 0;

  return (
    <aside
      className="island-browser"
      aria-label={showingRecovery ? "已排除岛屿及原因" : "岛屿浏览列表"}
    >
      <header className="island-browser-header">
        <div className="browser-header-top">
          <div>
            <p className="browser-kicker">
              {showingRecovery ? "排除，但不隐藏" : "按当前条件排序"}
            </p>
            <h2>
              {showingRecovery ? "为什么被排除？" : "为你排序的候选岛"}
            </h2>
          </div>
          <div
            className="browser-counts"
            aria-label={`${matchTotal} 座匹配，${excludedTotal} 座已排除`}
          >
            <span className="browser-count is-match">
              <strong>{matchTotal}</strong> 匹配
            </span>
            <span className="browser-count is-excluded">
              <strong>{excludedTotal}</strong> 排除
            </span>
          </div>
        </div>
        <p className="browser-intro">
          {showingRecovery
            ? "当前条件没有交集。点击任意岛屿，查看具体冲突项和完整资料。"
            : "点击地图圆点或下方卡片，查看预算、交通与真实取舍。"}
        </p>
      </header>

      {showingRecovery && (
        <div className="browser-empty-note" role="note">
          <Info size={16} aria-hidden="true" />
          <span>
            所有岛屿仍按原排序保留，排除原因不被藏起，方便你判断该放宽哪一项。
          </span>
        </div>
      )}

      <div className="browser-list">
        {results.map((result, index) => {
          const island = result.island;
          const isSelected = island.id === selectedId;
          const isFavorite = favorites.includes(island.id);
          const tradeoff = result.tradeoffs[0] ?? island.tradeoffs[0];
          const scoreLabel = result.isMatch
            ? result.score === null
              ? "编辑推荐"
              : `${result.score}%`
            : "暂不匹配";

          return (
            <button
              type="button"
              key={island.id}
              className={[
                "browser-row",
                isSelected ? "selected" : "",
                isFavorite ? "favorite" : "",
                result.isMatch ? "browser-matched" : "browser-excluded",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onSelect(island.id)}
              aria-pressed={isSelected}
            >
              <span className="browser-row-head">
                <span className="browser-rank" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="browser-row-heading">
                  <span className="browser-row-title">
                    {island.nameZh} / {island.name}
                  </span>
                  <span className="browser-row-subtitle">
                    {island.atollZh} · {island.starRating} 星 ·{" "}
                    {positioningLabels[island.positioning]}
                  </span>
                </span>
                <span
                  className={`browser-score ${
                    result.isMatch ? "is-match" : "is-excluded"
                  }`}
                >
                  {scoreLabel}
                </span>
              </span>

              <span className="browser-row-facts">
                <span className="browser-budget">
                  旺季 {budgetRange(island.budget.peak)}
                </span>
                <span className="browser-transfer">
                  {transferLabels[island.transfer.mode]} ·{" "}
                  {island.transfer.minutes} 分钟
                </span>
                {isFavorite && (
                  <span className="browser-favorite">
                    <Heart
                      size={13}
                      fill="currentColor"
                      aria-hidden="true"
                    />
                    已收藏
                  </span>
                )}
              </span>

              {!result.isMatch && (
                <span className="browser-exclusion-reason">
                  <span>排除原因</span>
                  {result.excludedReasons.join("；")}
                </span>
              )}

              {result.isMatch && tradeoff && (
                <span className="browser-tradeoff">
                  <span>主要取舍</span>
                  {tradeoff}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
