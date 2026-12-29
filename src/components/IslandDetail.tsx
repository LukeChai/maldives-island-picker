import {
  Check,
  ChevronDown,
  ExternalLink,
  Heart,
  Info,
  MapPin,
  ShieldCheck,
  Star,
  Waves,
  X,
} from "lucide-react";
import { useState } from "react";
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
  onShowOnMap: () => void;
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
        ${range.min.toLocaleString("en-US")} - $
        {range.max.toLocaleString("en-US")}
      </strong>
    </div>
  );
}

function ScoreProgress({
  label,
  value,
  isExtra,
}: {
  label: string;
  value: number;
  isExtra: boolean;
}) {
  return (
    <div
      className={`dossier-score-row ${
        value >= 4.5 ? "is-strong" : ""
      } ${isExtra ? "is-extra" : ""}`}
      aria-label={`${label} ${value.toFixed(1)} 分，满分 5 分`}
    >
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

function StarRating({ value }: { value: number }) {
  return (
    <span
      className="dossier-stars"
      role="img"
      aria-label={`${value} 星`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={12}
          fill={index < value ? "currentColor" : "none"}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function IslandDetail({
  result,
  inFavorites,
  favoritesFull,
  onToggleFavorite,
  onClose,
  onShowOnMap,
}: IslandDetailProps) {
  const [scoresExpanded, setScoresExpanded] = useState(false);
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
  const gradeRows = [
    { label: "浮潜", value: island.grades.snorkel },
    { label: "沙滩", value: island.grades.beach },
    { label: "静谧", value: island.grades.quiet },
    { label: "蜜月氛围", value: island.grades.honeymoon },
    { label: "泻湖", value: island.grades.lagoon },
    { label: "设计质感", value: island.grades.design },
    { label: "亲子友好", value: island.grades.family },
  ];
  const favoriteLabel = inFavorites
    ? "移出心仪收藏"
    : favoriteDisabled
      ? "心仪收藏已满，无法加入"
      : "加入心仪收藏";

  return (
    <aside
      className={`dossier-panel ${
        result.isMatch ? "dossier-matched" : "dossier-excluded"
      }`}
      aria-label={`${island.nameZh}详情`}
    >
      <header className="dossier-header">
        <div className="dossier-heading">
          <div className="dossier-heading-copy">
            <div className="dossier-status-row">
              <span
                className={`dossier-match-badge ${
                  result.isMatch ? "is-match" : "is-excluded"
                }`}
              >
                {matchLabel}
              </span>
              <span className="dossier-atoll">
                {island.atollZh}
                <span aria-hidden="true"> / </span>
                <span lang="en">{island.atoll}</span>
              </span>
            </div>
            <h2 className="dossier-title">
              <span className="dossier-title-zh" lang="zh-CN">
                {island.nameZh}
              </span>
              <span className="dossier-title-en" lang="en">
                {island.name}
              </span>
            </h2>
            <div className="dossier-title-meta">
              <StarRating value={island.starRating} />
              <span className="dossier-positioning">
                {positioningLabels[island.positioning]}
                <span aria-hidden="true"> / </span>
                {island.region}
              </span>
            </div>
          </div>

          <div className="dossier-header-actions">
            <button
              type="button"
              className={`dossier-icon-button dossier-favorite-toggle ${
                inFavorites ? "is-favorite" : ""
              }`}
              onClick={() => onToggleFavorite(island.id)}
              disabled={favoriteDisabled}
              aria-label={favoriteLabel}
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
                size={18}
                fill={inFavorites ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className="dossier-icon-button dossier-close"
              onClick={onClose}
              aria-label="关闭岛屿详情"
              title="关闭详情"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className="dossier-content">
        <section
          className={`dossier-fit-callout ${
            result.isMatch ? "is-match" : "is-excluded"
          }`}
          aria-label={result.isMatch ? "为什么适合你" : "为什么暂不匹配"}
        >
          <div className="dossier-callout-heading">
            <Info size={15} aria-hidden="true" />
            <h3>{result.isMatch ? "为什么适合你" : "为什么暂不匹配"}</h3>
          </div>
          <p>
            {calloutReasons.length
              ? calloutReasons.join("；")
              : result.isMatch
                ? island.highlights.join("；")
                : "当前筛选条件未满足。"}
          </p>
        </section>

        <section
          className="dossier-budget-transfer"
          aria-label="预算与上岛交通"
        >
          <div className="dossier-metric">
            <div className="dossier-metric-heading">
              <ShieldCheck size={15} aria-hidden="true" />
              <h3>参考预算</h3>
            </div>
            <p className="dossier-budget-basis">2 名成人、5 天 4 晚</p>
            <div className="dossier-budget-lines">
              <BudgetLine label="淡季参考" range={island.budget.low} />
              <BudgetLine label="旺季参考" range={island.budget.peak} />
            </div>
            <p className="dossier-fine-print">{island.verifiedAt} 核验</p>
          </div>

          <div className="dossier-metric">
            <div className="dossier-metric-heading">
              <Waves size={15} aria-hidden="true" />
              <h3>上岛交通</h3>
            </div>
            <p className="dossier-transfer-value">
              <strong>{transferLabels[island.transfer.mode]}</strong>
              <span>约 {island.transfer.minutes} 分钟</span>
            </p>
            <p className="dossier-metric-note">{island.transfer.note}</p>
            <p className="dossier-transfer-fee">
              {transferFeeLabels[island.budget.transferFee]}
            </p>
          </div>
        </section>

        <section className="dossier-section" aria-labelledby="dossier-grades">
          <div className="dossier-section-heading">
            <h3 id="dossier-grades">真实评分</h3>
            <span>5 分制编辑评分</span>
          </div>
          <div
            id="dossier-score-grid"
            className={`dossier-score-grid ${
              scoresExpanded ? "is-expanded" : ""
            }`}
          >
            {gradeRows.map((grade, index) => (
              <ScoreProgress
                key={grade.label}
                label={grade.label}
                value={grade.value}
                isExtra={index >= 3}
              />
            ))}
          </div>
          <button
            type="button"
            className="dossier-score-toggle"
            onClick={() => setScoresExpanded((expanded) => !expanded)}
            aria-expanded={scoresExpanded}
            aria-controls="dossier-score-grid"
          >
            {scoresExpanded ? "收起其余评分" : "展开其余 4 项评分"}
            <ChevronDown size={15} aria-hidden="true" />
          </button>
        </section>

        <section className="dossier-section" aria-labelledby="dossier-specs">
          <div className="dossier-section-heading">
            <h3 id="dossier-specs">住宿规格</h3>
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
              <dt>房型标签</dt>
              <dd>
                {island.roomTags
                  .map((room) => roomLabels[room])
                  .join(" / ")}
              </dd>
            </div>
            <div>
              <dt>房礁条件</dt>
              <dd>{island.houseReef ? "明确房礁" : "非明确房礁"}</dd>
            </div>
            <div>
              <dt>儿童入住</dt>
              <dd>
                {island.kidsPolicy === "adults-only"
                  ? "仅限成人"
                  : "接受儿童"}
              </dd>
            </div>
          </dl>
        </section>

        <section
          className="dossier-section dossier-fit-section"
          aria-labelledby="dossier-fit"
        >
          <div className="dossier-section-heading">
            <h3 id="dossier-fit">适合与取舍</h3>
          </div>
          <div className="dossier-fit-list">
            <div className="dossier-fit-row is-fit">
              <span className="dossier-fit-pill">
                <Check size={13} aria-hidden="true" />
                适合
              </span>
              <p>{island.bestFor.join("；")}</p>
            </div>
            <div className="dossier-fit-row">
              <span className="dossier-fit-pill">取舍</span>
              <p>{tradeoffSummary.join("；")}</p>
            </div>
            <div className="dossier-fit-row is-not-fit">
              <span className="dossier-fit-pill">可能不适合</span>
              <p>{island.notFor.join("；")}</p>
            </div>
          </div>
        </section>
      </div>

      <footer className="dossier-footer" aria-label="岛屿详情操作">
        <p className="dossier-footer-meta">
          <span>信息核验</span>
          <strong>{island.verifiedAt}</strong>
        </p>
        <div className="dossier-footer-actions">
          <button
            type="button"
            className="dossier-map-button"
            onClick={onShowOnMap}
          >
            <MapPin size={16} aria-hidden="true" />
            查看海图位置
          </button>
          <a
            className="dossier-link-button"
            href={island.officialUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`在官网查看${island.nameZh}（新标签页）`}
          >
            官网
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        </div>
      </footer>
    </aside>
  );
}
