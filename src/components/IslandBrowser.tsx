import { ChevronDown, Heart, Info, Star } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { type MatchResult, transferLabels } from "../data/types";

interface IslandBrowserProps {
  results: MatchResult[];
  selectedId: string | null;
  favorites: string[];
  onSelect: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  favoritesFull: boolean;
}

interface IslandCardProps {
  result: MatchResult;
  index: number;
  selectedId: string | null;
  favorites: string[];
  onSelect: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  favoritesFull: boolean;
  favoriteLimitId: string;
}

const mobileBrowserQuery = "(max-width: 820px)";
const starPositions = [0, 1, 2, 3, 4] as const;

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

function IslandCard({
  result,
  index,
  selectedId,
  favorites,
  onSelect,
  onToggleFavorite,
  favoritesFull,
  favoriteLimitId,
}: IslandCardProps) {
  const { island } = result;
  const isSelected = island.id === selectedId;
  const isFavorite = favorites.includes(island.id);
  const favoriteDisabled = favoritesFull && !isFavorite;
  const tradeoff = result.tradeoffs[0] ?? island.tradeoffs[0];
  const scoreLabel =
    result.score === null ? "编辑推荐" : `${result.score}%`;
  const cardLabel = result.isMatch
    ? `${island.nameZh}，${scoreLabel}`
    : `${island.nameZh}，暂不匹配`;

  return (
    <article
      className={[
        "browser-row",
        result.isMatch ? "browser-matched" : "browser-excluded",
        isSelected ? "selected" : "",
        isFavorite ? "favorite" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={`${cardLabel}${isFavorite ? "，已收藏" : ""}`}
    >
      <div className="browser-card-header">
        <div className="browser-card-identity">
          <div className="browser-title-row">
            <h3 className="browser-card-title">
              <button
                type="button"
                className="browser-row-detail"
                onClick={() => onSelect(island.id)}
                aria-label={`查看 ${island.nameZh} 详情`}
                aria-current={isSelected ? "true" : undefined}
              >
                <span className="browser-row-title">
                  {island.nameZh} / {island.name}
                </span>
              </button>
            </h3>
            {result.isMatch && (
              <span className="browser-score is-match">{scoreLabel}</span>
            )}
          </div>

          <div className="browser-card-meta">
            <span
              className="browser-stars"
              aria-label={`${island.starRating} 星酒店`}
            >
              <span className="browser-star-icons" aria-hidden="true">
                {starPositions.map((position) => (
                  <Star
                    key={position}
                    className={
                      position < island.starRating
                        ? "browser-star is-filled"
                        : "browser-star"
                    }
                    size={13}
                    fill={
                      position < island.starRating ? "currentColor" : "none"
                    }
                  />
                ))}
              </span>
              <span className="browser-star-label">
                {island.starRating} 星
              </span>
            </span>
            <span className="browser-location">
              {island.atollZh} · {transferLabels[island.transfer.mode]}{" "}
              {island.transfer.minutes} 分钟
            </span>
          </div>
        </div>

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
      </div>

      {result.isMatch ? (
        <>
          <div className="browser-price-highlight">
            <div
              className="browser-budget"
              aria-label="旺季预算，2 名成人、5 天 4 晚"
            >
              <span className="browser-budget-basis">
                旺季 · 2 名成人、5 天 4 晚
              </span>
              <strong className="browser-budget-price">
                {budgetRange(island.budget.peak)}
              </strong>
            </div>
            <span className="browser-highlight">
              {island.highlights[0]}
            </span>
          </div>

          {tradeoff && (
            <p className="browser-tradeoff">
              <span>取舍：</span>
              {tradeoff}
            </p>
          )}
        </>
      ) : (
        <div className="browser-exclusion-reason">
          <span>排除：</span>
          <span className="browser-exclusion-copy">
            {result.excludedReasons.join("；")}
          </span>
          <span className="browser-exclusion-atoll">{island.atollZh}</span>
        </div>
      )}

      <span className="browser-card-index" aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>
    </article>
  );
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
  const indexedResults = results.map((result, index) => ({ result, index }));
  const matchedResults = indexedResults.filter(
    ({ result }) => result.isMatch,
  );
  const excludedResults = indexedResults.filter(
    ({ result }) => !result.isMatch,
  );
  const matchTotal = matchedResults.length;
  const excludedTotal = excludedResults.length;
  const showingRecovery = matchTotal === 0;
  const excludedSummary = `暂不匹配岛屿 (${excludedTotal} 座 · 点击查原因)`;
  const excludedToggle = excludedExpanded ? "收起" : "展开";

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;

    const mediaQuery = window.matchMedia(mobileBrowserQuery);
    const updateMobileState = () => setIsMobile(mediaQuery.matches);

    updateMobileState();
    mediaQuery.addEventListener("change", updateMobileState);
    return () => mediaQuery.removeEventListener("change", updateMobileState);
  }, []);

  const renderCard = ({
    result,
    index,
  }: {
    result: MatchResult;
    index: number;
  }) => (
    <IslandCard
      key={result.island.id}
      result={result}
      index={index}
      selectedId={selectedId}
      favorites={favorites}
      onSelect={onSelect}
      onToggleFavorite={onToggleFavorite}
      favoritesFull={favoritesFull}
      favoriteLimitId={favoriteLimitId}
    />
  );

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
            : "打开岛屿标题查看真实预算、交通与取舍，或单独收藏心仪岛屿。"}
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

      <div className="browser-list">
        {matchedResults.map(renderCard)}

        {excludedTotal > 0 &&
          (isMobile ? (
            <details
              className="browser-excluded-section"
              open={excludedExpanded}
            >
              <summary
                className="browser-excluded-summary"
                role="button"
                aria-label={`${excludedSummary}，${excludedToggle} ${excludedTotal} 座排除项`}
                aria-expanded={excludedExpanded}
                onClick={(event) => {
                  event.preventDefault();
                  setExcludedExpanded((expanded) => !expanded);
                }}
              >
                <span className="browser-excluded-summary-copy">
                  <strong>暂不匹配岛屿</strong>
                  <span>{excludedTotal} 座 · 点击查原因</span>
                </span>
                <ChevronDown
                  className="browser-excluded-chevron"
                  size={18}
                  aria-hidden="true"
                />
              </summary>
              {excludedExpanded && (
                <div className="browser-excluded-list">
                  {excludedResults.map(renderCard)}
                </div>
              )}
            </details>
          ) : (
            <section
              className="browser-excluded-section is-open"
              aria-label={excludedSummary}
            >
              <div className="browser-excluded-summary">
                <span className="browser-excluded-summary-copy">
                  <strong>暂不匹配岛屿</strong>
                  <span>{excludedTotal} 座 · 完整扫描</span>
                </span>
              </div>
              <div className="browser-excluded-list">
                {excludedResults.map(renderCard)}
              </div>
            </section>
          ))}
      </div>
    </aside>
  );
}
