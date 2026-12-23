import {
  Check,
  ExternalLink,
  Plus,
  ShieldCheck,
  Trash2,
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
  result: MatchResult | null;
  inShortlist: boolean;
  shortlistFull: boolean;
  onToggleShortlist: (id: string) => void;
  onClose: () => void;
}

function Grade({ label, value }: { label: string; value: number }) {
  return (
    <div className="grade-row">
      <span>{label}</span>
      <div className="grade-track" aria-hidden="true">
        <i style={{ width: `${(value / 5) * 100}%` }} />
      </div>
      <strong>{value.toFixed(1)}</strong>
    </div>
  );
}

function BudgetLine({
  label,
  range,
}: {
  label: string;
  range: { min: number; max: number };
}) {
  return (
    <div>
      <span>{label}</span>
      <strong>
        ${range.min.toLocaleString("en-US")}–$
        {range.max.toLocaleString("en-US")}
      </strong>
    </div>
  );
}

export function IslandDetail({
  result,
  inShortlist,
  shortlistFull,
  onToggleShortlist,
  onClose,
}: IslandDetailProps) {
  if (!result) {
    return (
      <aside className="detail-panel detail-empty">
        <p className="section-label">岛屿详情</p>
        <h2>从地图或筛选结果中选择一座岛。</h2>
        <p>这里会显示预算、交通、房型、自然条件和选择代价。</p>
      </aside>
    );
  }

  const island: Island = result.island;
  const addDisabled = shortlistFull && !inShortlist;

  return (
    <aside className="detail-panel" aria-label={`${island.nameZh}详情`}>
      <div className="detail-topbar">
        <span className="atoll-pill">
          {island.atollZh} · {island.region}
        </span>
        <button
          type="button"
          className="text-button"
          onClick={onClose}
          aria-label="关闭岛屿详情"
        >
          收起
        </button>
      </div>

      <div className="detail-title">
        <p>{island.name}</p>
        <h2>{island.nameZh}</h2>
        <div className="detail-meta">
          <span>{island.starRating} 星</span>
          <span>{positioningLabels[island.positioning]}</span>
          <span>{result.score === null ? "编辑推荐" : `${result.score}% 匹配`}</span>
        </div>
      </div>

      <div className={`match-summary ${result.isMatch ? "" : "excluded"}`}>
        <div>
          <p className="section-label">
            {result.isMatch ? "为什么值得看" : "为什么被排除"}
          </p>
          {result.isMatch ? (
            <ul>
              {result.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          ) : (
            <ul>
              {result.excludedReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          className={`shortlist-button ${inShortlist ? "remove" : ""}`}
          onClick={() => onToggleShortlist(island.id)}
          disabled={addDisabled}
          title={
            addDisabled ? "候选已满，请先移除一座岛" : "加入或移出候选清单"
          }
        >
          {inShortlist ? <Trash2 size={17} /> : <Plus size={17} />}
          {inShortlist ? "移出候选" : "加入候选"}
        </button>
      </div>

      <section className="detail-section">
        <div className="section-title-row">
          <h3>5 天 4 晚参考预算</h3>
          <span className="verified-label">
            <ShieldCheck size={14} />
            {island.verifiedAt}
          </span>
        </div>
        <div className="budget-lines">
          <BudgetLine label="淡季" range={island.budget.low} />
          <BudgetLine label="旺季" range={island.budget.peak} />
        </div>
        <p className="field-note">
          2 名成人住宿参考，{transferFeeLabels[island.budget.transferFee]}。
        </p>
      </section>

      <section className="detail-section">
        <h3>上岛交通</h3>
        <div className="transfer-feature">
          <strong>{transferLabels[island.transfer.mode]}</strong>
          <span>约 {island.transfer.minutes} 分钟</span>
        </div>
        <p>{island.transfer.note}</p>
      </section>

      <section className="detail-section">
        <h3>自然条件</h3>
        <div className="grade-list">
          <Grade label="沙滩" value={island.grades.beach} />
          <Grade label="浮潜" value={island.grades.snorkel} />
          <Grade label="泻湖" value={island.grades.lagoon} />
          <Grade label="安静" value={island.grades.quiet} />
        </div>
      </section>

      <section className="detail-section">
        <h3>房型与餐制</h3>
        <div className="tag-list">
          {island.roomTags.map((room) => (
            <span key={room}>{roomLabels[room]}</span>
          ))}
        </div>
        <p className="signature-room">{island.signatureRoom}</p>
        <p>
          {island.mealPlans.map((meal) => mealLabels[meal]).join(" / ")} ·{" "}
          {island.kidsPolicy === "adults-only" ? "仅限成人" : "接受儿童"}
        </p>
      </section>

      <section className="detail-section">
        <h3>适合与取舍</h3>
        <div className="fit-columns">
          <div>
            <p className="mini-label">适合</p>
            <ul className="check-list">
              {island.bestFor.map((item) => (
                <li key={item}>
                  <Check size={14} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mini-label">需要接受</p>
            <ul>
              {island.tradeoffs.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="not-for-line">
          <strong>可能不适合：</strong>
          {island.notFor.join("；")}
        </p>
      </section>

      <a
        className="official-link"
        href={island.officialUrl}
        target="_blank"
        rel="noreferrer"
      >
        去酒店官网核价
        <ExternalLink size={16} />
      </a>
    </aside>
  );
}
