import { ChevronDown, ChevronRight, ChevronUp, Heart, Info } from "lucide-react";
import { useEffect, useId, useState } from "react";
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
  onToggleFavorite: (id: string) => void;
  favoritesFull: boolean;
}

const mobileBrowserQuery = "(max-width: 820px)";

function isMobileBrowser() {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function") {
    return window.matchMedia(mobileBrowserQuery).matches;
  }
  return window.innerWidth <= 820;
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
  onToggleFavorite,
  favoritesFull,
}: IslandBrowserProps) {
  const [isMobile, setIsMobile] = useState(isMobileBrowser);
  const [excludedExpanded, setExcludedExpanded] = useState(false);
  const favoriteLimitId = useId();
  const listId = useId();
  const matchTotal = results.filter((result) => result.isMatch).length;
  const excludedTotal = results.length - matchTotal;
  const showingRecovery = matchTotal === 0;
  const visibleResults = results
    .map((result, index) => ({ result, index }))
    .filter(
      ({ result }) => !isMobile || excludedExpanded || result.isMatch,
    );

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;

    const mediaQuery = window.matchMedia(mobileBrowserQuery);
    const updateMobileState = () => setIsMobile(mediaQuery.matches);

    updateMobileState();
    mediaQuery.addEventListener("change", updateMobileState);
    return () => mediaQuery.removeEventListener("change", updateMobileState);
  }, []);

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
            ? "当前条件没有交集。展开排除项，查看每座岛的冲突原因。"
            : "点击卡片查看预算、交通与真实取舍，或直接收藏心仪岛屿。"}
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

      {favoritesFull && (
        <div
          id={favoriteLimitId}
          className="browser-favorite-notice"
          role="status"
        >
          <Heart size={14} aria-hidden="true" />
          <span>心仪收藏已满（5/5），取消一座后可继续收藏。</span>
        </div>
      )}

      <div className="browser-list" id={listId}>
        {visibleResults.map(({ result, index }) => {
          const island = result.island;
          const isSelected = island.id === selectedId;
          const isFavorite = favorites.includes(island.id);
          const favoriteDisabled = favoritesFull && !isFavorite;
          const tradeoff = result.tradeoffs[0] ?? island.tradeoffs[0];
          const scoreLabel = result.isMatch
            ? result.score === null
              ? "编辑推荐"
              : `${result.score}%`
            : "暂不匹配";

          return (
            <article
              key={island.id}
              className={[
                "browser-row",
                isSelected ? "selected" : "",
                isFavorite ? "favorite" : "",
                result.isMatch ? "browser-matched" : "browser-excluded",
              ]
                .filter(Boolean)
                .join(" ")}
              aria-label={`${island.nameZh}，${scoreLabel}${
                isFavorite ? "，已收藏" : ""
              }`}
            >
              <button
                type="button"
                className="browser-row-detail"
                onClick={() => onSelect(island.id)}
                aria-label={`查看 ${island.nameZh} 详情`}
                aria-current={isSelected ? "true" : undefined}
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
                        size={12}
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

                <span className="browser-detail-cue" aria-hidden="true">
                  查看详情
                  <ChevronRight size={14} />
                </span>
              </button>

              <button
                type="button"
                className={`browser-favorite-toggle ${
                  isFavorite ? "is-favorite" : ""
                }`}
                onClick={() => onToggleFavorite(island.id)}
                disabled={favoriteDisabled}
                aria-label={
                  isFavorite
                    ? `取消收藏 ${island.nameZh}`
                    : `收藏 ${island.nameZh}`
                }
                aria-pressed={isFavorite}
                aria-describedby={
                  favoriteDisabled ? favoriteLimitId : undefined
                }
                title={
                  favoriteDisabled
                    ? "心仪收藏已满，请先取消一座岛"
                    : isFavorite
                      ? `取消收藏 ${island.nameZh}`
                      : `收藏 ${island.nameZh}`
                }
              >
                <Heart
                  size={16}
                  fill={isFavorite ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
            </article>
          );
        })}

        {isMobile && excludedTotal > 0 && (
          <button
            type="button"
            className="browser-expand-excluded"
            onClick={() => setExcludedExpanded((expanded) => !expanded)}
            aria-expanded={excludedExpanded}
            aria-controls={listId}
          >
            {excludedExpanded
              ? `收起 ${excludedTotal} 座排除项`
              : `展开 ${excludedTotal} 座排除项`}
            {excludedExpanded ? (
              <ChevronUp size={16} aria-hidden="true" />
            ) : (
              <ChevronDown size={16} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </aside>
  );
}
