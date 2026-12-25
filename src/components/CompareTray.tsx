import { GitCompareArrows, Heart, X } from "lucide-react";
import {
  type Island,
  mealLabels,
  roomLabels,
  transferFeeLabels,
  transferLabels,
} from "../data/types";

interface CompareTrayProps {
  islands: Island[];
  matchScores?: Record<string, number | null>;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

export function CompareTray({
  islands,
  matchScores,
  open,
  onOpen,
  onClose,
  onRemove,
  onClear,
}: CompareTrayProps) {
  const hasMatchScores = islands.some(
    (island) => typeof matchScores?.[island.id] === "number",
  );

  if (!islands.length) {
    return (
      <div className="favorites-tray compare-tray is-empty empty">
        <div className="favorites-capsule favorites-capsule-empty">
          <div className="favorites-summary">
            <Heart size={16} aria-hidden="true" />
            <span className="favorites-label">
              心仪收藏 <strong>0/5</strong>
            </span>
          </div>
          <span className="favorites-empty-note">浏览岛屿，加入收藏</span>
          <button
            type="button"
            className="compare-button"
            onClick={onOpen}
            disabled
            title="至少收藏 2 座岛屿后即可比较"
          >
            并排比较
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="favorites-tray compare-tray">
        <div className="favorites-capsule">
          <div className="favorites-summary tray-title">
            <Heart size={16} aria-hidden="true" />
            <span className="favorites-label">心仪收藏</span>
            <strong className="favorites-count">{islands.length}/5</strong>
          </div>
          <div className="favorites-items tray-items">
            {islands.map((island) => (
              <span className="favorite-pill tray-item" key={island.id}>
                {island.nameZh}
                <button
                  type="button"
                  onClick={() => onRemove(island.id)}
                  aria-label={`从收藏移除${island.nameZh}`}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
          <div className="favorites-actions">
            {!open && (
              <button
                type="button"
                className="favorites-clear"
                onClick={onClear}
              >
                清空收藏
              </button>
            )}
            <button
              type="button"
              className="compare-button"
              onClick={onOpen}
              disabled={islands.length < 2}
              title={
                islands.length < 2 ? "至少收藏 2 座岛屿后即可比较" : undefined
              }
            >
              <GitCompareArrows size={16} aria-hidden="true" />
              并排比较
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div
          className="compare-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-sheet-title"
          aria-describedby="compare-sheet-description"
        >
          <section className="compare-sheet" aria-label="心仪岛屿并排对比">
            <div className="compare-heading">
              <div className="compare-heading-copy">
                <p className="section-label">心仪收藏</p>
                <div className="compare-title-row">
                  <h2 id="compare-sheet-title">心仪岛屿并排对比</h2>
                  <span className="compare-count">
                    已收藏 {islands.length}/5
                  </span>
                </div>
                <p
                  className="compare-description"
                  id="compare-sheet-description"
                >
                  第一列固定可见；预算为旺季 2 名成人、5 天 4 晚参考区间。
                </p>
              </div>
              <div className="compare-heading-actions">
                <button
                  type="button"
                  className="text-button compare-clear"
                  onClick={onClear}
                >
                  清空收藏
                </button>
                <button
                  type="button"
                  className="icon-button"
                  onClick={onClose}
                  aria-label="关闭比较"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div
              className="compare-scroll"
              role="region"
              aria-label="可横向滚动的心仪岛屿比较表"
              tabIndex={0}
            >
              <table className="compare-table">
                <thead>
                  <tr>
                    <th scope="col" className="compare-corner">
                      对比项
                    </th>
                    {islands.map((island) => (
                      <th
                        scope="col"
                        className="compare-island-heading"
                        key={island.id}
                      >
                        <div className="compare-island-heading-copy">
                          <span>{island.name}</span>
                          <strong>{island.nameZh}</strong>
                          <small>
                            {island.atollZh} · {island.starRating} 星
                          </small>
                        </div>
                        <button
                          type="button"
                          className="compare-island-remove"
                          onClick={() => onRemove(island.id)}
                          aria-label={`从收藏移除${island.nameZh}`}
                          title={`从收藏移除${island.nameZh}`}
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {hasMatchScores && (
                    <tr className="compare-row compare-row-match">
                      <th scope="row">匹配率</th>
                      {islands.map((island) => {
                        const score = matchScores?.[island.id] ?? null;

                        return (
                          <td className="compare-match-cell" key={island.id}>
                            {score === null ? (
                              <span
                                className="compare-match-empty"
                                aria-label="未计算匹配率"
                              >
                                —
                              </span>
                            ) : (
                              <div className="compare-match">
                                <strong>{score}%</strong>
                                <span
                                  className="compare-match-track"
                                  aria-hidden="true"
                                >
                                  <span
                                    style={{
                                      width: `${Math.max(
                                        0,
                                        Math.min(100, score),
                                      )}%`,
                                    }}
                                  />
                                </span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  )}
                  <tr className="compare-row compare-row-budget">
                    <th scope="row">参考预算 / 旺季</th>
                    {islands.map((island) => (
                      <td className="compare-budget-cell" key={island.id}>
                        <strong>
                          ${island.budget.peak.min.toLocaleString("en-US")}–
                          {island.budget.peak.max.toLocaleString("en-US")}
                        </strong>
                      </td>
                    ))}
                  </tr>
                  <tr className="compare-row compare-row-transfer">
                    <th scope="row">上岛交通</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        {transferLabels[island.transfer.mode]}
                        <small>{transferFeeLabels[island.budget.transferFee]}</small>
                      </td>
                    ))}
                  </tr>
                  <tr className="compare-row compare-row-stars">
                    <th scope="row">星级</th>
                    {islands.map((island) => (
                      <td key={island.id}>{island.starRating} 星</td>
                    ))}
                  </tr>
                  <tr className="compare-row compare-row-beach">
                    <th scope="row">沙滩</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        <span className="score-dot">
                          {island.grades.beach.toFixed(1)}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr className="compare-row compare-row-snorkel">
                    <th scope="row">浮潜</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        <span className="score-dot">
                          {island.grades.snorkel.toFixed(1)}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr className="compare-row compare-row-rooms">
                    <th scope="row">房型</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        {island.roomTags.map((room) => roomLabels[room]).join("、")}
                      </td>
                    ))}
                  </tr>
                  <tr className="compare-row compare-row-meals">
                    <th scope="row">餐制</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        {island.mealPlans.map((meal) => mealLabels[meal]).join(" / ")}
                      </td>
                    ))}
                  </tr>
                  <tr className="compare-row compare-row-kids">
                    <th scope="row">儿童</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        {island.kidsPolicy === "adults-only" ? "仅限成人" : "接受儿童"}
                      </td>
                    ))}
                  </tr>
                  <tr className="compare-row compare-row-tradeoffs">
                    <th scope="row">主要代价</th>
                    {islands.map((island) => (
                      <td className="compare-tradeoff-cell" key={island.id}>
                        {island.tradeoffs[0]}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
