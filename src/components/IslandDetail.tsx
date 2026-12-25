import {
  Check,
  ExternalLink,
  Heart,
  Info,
  ShieldCheck,
  Waves,
  X,
} from "lucide-react";
import {
  type Island,
  type MatchResult,
  mealLabels,
  positioningLabels,
  roomLabels,
  transferFeeLabels,
  transferLabels,
} from "../data/types";

interface IslandDetailProps {
  result: MatchResult;
  inFavorites: boolean;
  favoritesFull: boolean;
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
}

function BudgetLine({
  label,
  range,
}: {
  label: string;
  range: { min: number; max: number };
}) {
  return (
    <div className="dossier-budget-line">
      <span className="dossier-budget-label">{label}</span>
      <strong className="dossier-budget-value">
        ${range.min.toLocaleString("en-US")} – $
        {range.max.toLocaleString("en-US")}
      </strong>
    </div>
  );
}

function ScoreCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="dossier-score-card">
      <div className="dossier-score-heading">
        <span>{label}</span>
        <strong>{value.toFixed(1)}</strong>
      </div>
      <div className="dossier-score-track" aria-hidden="true">
        <span style={{ width: `${(value / 5) * 100}%` }} />
      </div>
    </div>
  );
}

export function IslandDetail({
  result,
  inFavorites,
  favoritesFull,
  onToggleFavorite,
  onClose,
}: IslandDetailProps) {
  const island: Island = result.island;
  const favoriteDisabled = favoritesFull && !inFavorites;
  const matchLabel = result.isMatch
    ? result.score === null
      ? "编辑推荐"
      : `${result.score}% 匹配`
    : "暂不匹配";
  const calloutReasons = result.isMatch
    ? result.reasons.length
      ? result.reasons
      : island.highlights
    : result.excludedReasons;
  const tradeoffSummary = result.tradeoffs.length
    ? result.tradeoffs
    : island.tradeoffs;

  return (
    <aside
      className={`dossier-panel ${
        result.isMatch ? "dossier-matched" : "dossier-excluded"
      }`}
      aria-label={`${island.nameZh}详情`}
    >
      <header className="dossier-header">
        <div className="dossier-heading">
          <div>
            <div className="dossier-status-row">
              <span
                className={`dossier-match-badge ${
                  result.isMatch ? "is-match" : "is-excluded"
                }`}
              >
                {matchLabel}
              </span>
              <span className="dossier-positioning">
                {island.starRating} 星 ·{" "}
                {positioningLabels[island.positioning]}
              </span>
            </div>
            <h2 className="dossier-title">
              {island.nameZh} / {island.name}
            </h2>
            <p className="dossier-location">
              {island.atollZh} · {island.atoll} · {island.region}
            </p>
          </div>
          <button
            type="button"
            className="dossier-close"
            onClick={onClose}
            aria-label="关闭岛屿详情"
            title="关闭详情"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="dossier-actions">
          <button
            type="button"
            className={`dossier-favorite-button ${
              inFavorites ? "is-favorite" : ""
            }`}
            onClick={() => onToggleFavorite(island.id)}
            disabled={favoriteDisabled}
            aria-pressed={inFavorites}
            title={
              favoriteDisabled
                ? "心仪收藏已满，请先移除一座岛"
                : inFavorites
                  ? "移出心仪收藏"
                  : "加入心仪收藏"
            }
          >
            <Heart
              size={17}
              fill={inFavorites ? "currentColor" : "none"}
              aria-hidden="true"
            />
            {inFavorites
              ? "移出心仪收藏"
              : favoriteDisabled
                ? "心仪收藏已满 (5/5)"
                : "加入心仪收藏"}
          </button>
          <a
            className="dossier-link-button"
            href={island.officialUrl}
            target="_blank"
            rel="noreferrer"
          >
            官网核价
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        </div>
      </header>

      <div className="dossier-content">
        <section
          className="dossier-feature-row"
          aria-label="预算与上岛交通"
        >
          <div className="dossier-feature">
            <div className="dossier-feature-label">
              <ShieldCheck size={15} aria-hidden="true" />
              5 天 4 晚参考
            </div>
            <div className="dossier-budget-lines">
              <BudgetLine label="淡季" range={island.budget.low} />
              <BudgetLine label="旺季" range={island.budget.peak} />
            </div>
            <p className="dossier-feature-note">
              2 名成人住宿 · {transferFeeLabels[island.budget.transferFee]} ·{" "}
              {island.verifiedAt} 核验
            </p>
          </div>

          <div className="dossier-feature">
            <div className="dossier-feature-label">
              <Waves size={15} aria-hidden="true" />
              上岛交通
            </div>
            <strong className="dossier-feature-value">
              {transferLabels[island.transfer.mode]} · 约{" "}
              {island.transfer.minutes} 分钟
            </strong>
            <p className="dossier-feature-note">{island.transfer.note}</p>
          </div>
        </section>

        <section
          className={`dossier-match-callout ${
            result.isMatch ? "is-match" : "is-excluded"
          }`}
        >
          <div className="dossier-callout-heading">
            <Info size={16} aria-hidden="true" />
            <h3>{result.isMatch ? "为什么适合你" : "为什么被排除"}</h3>
          </div>
          <ul className="dossier-reason-list">
            {calloutReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <div className="dossier-tradeoff">
            <strong>
              {result.isMatch ? "需要接受的主要取舍" : "仍需留意的取舍"}
            </strong>
            <p>{tradeoffSummary.join("；")}</p>
          </div>
        </section>

        <section className="dossier-section">
          <div className="dossier-section-heading">
            <h3>自然条件</h3>
            <span>5 分制编辑评分</span>
          </div>
          <div className="dossier-score-grid">
            <ScoreCard label="沙滩" value={island.grades.beach} />
            <ScoreCard label="浮潜" value={island.grades.snorkel} />
            <ScoreCard label="泻湖" value={island.grades.lagoon} />
            <ScoreCard label="安静" value={island.grades.quiet} />
          </div>
        </section>

        <section className="dossier-section">
          <div className="dossier-section-heading">
            <h3>房型与入住</h3>
          </div>
          <div className="dossier-tag-list">
            {island.roomTags.map((room) => (
              <span key={room}>{roomLabels[room]}</span>
            ))}
          </div>
          <dl className="dossier-spec-list">
            <div>
              <dt>代表房型</dt>
              <dd>{island.signatureRoom}</dd>
            </div>
            <div>
              <dt>可选餐制</dt>
              <dd>
                {island.mealPlans
                  .map((meal) => mealLabels[meal])
                  .join(" / ")}
              </dd>
            </div>
            <div>
              <dt>儿童政策</dt>
              <dd>
                {island.kidsPolicy === "adults-only"
                  ? "仅限成人"
                  : "接受儿童"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="dossier-section dossier-fit-section">
          <div className="dossier-section-heading">
            <h3>适合与取舍</h3>
          </div>
          <div className="dossier-fit-grid">
            <div>
              <h4 className="dossier-mini-label">
                <Check size={14} aria-hidden="true" />
                适合
              </h4>
              <ul className="dossier-fit-list">
                {island.bestFor.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="dossier-mini-label">需要接受</h4>
              <ul className="dossier-fit-list">
                {island.tradeoffs.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="dossier-not-for">
            <strong>可能不适合</strong>
            {island.notFor.join("；")}
          </p>
        </section>
      </div>
    </aside>
  );
}
