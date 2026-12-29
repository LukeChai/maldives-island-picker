import { GitCompareArrows, Heart, X } from "lucide-react";
import {
  type BudgetRange,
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

const formatBudgetRange = (range: BudgetRange) =>
  `$${range.min.toLocaleString("en-US")}–${range.max.toLocaleString("en-US")}`;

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
        <div className="compare-overlay">
          <button
            type="button"
            className="compare-backdrop"
            onClick={onClose}
            aria-label="返回海图继续选岛"
          />

          <section
            className="compare-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-sheet-title"
            aria-describedby="compare-sheet-description"
          >
            <header className="compare-heading">
              <div className="compare-heading-copy">
                <div className="compare-title-row">
                  <h2 id="compare-sheet-title">心仪岛屿并排对比</h2>
                  <span className="compare-count">
                    已收藏 {islands.length} / 5
                  </span>
                </div>
                <p
                  className="compare-description"
                  id="compare-sheet-description"
                >
                  第一列已冻结；预算按旺季 2 名成人、5 天 4
                  晚参考区间估算。
                </p>
              </div>
              <button
                type="button"
                className="compare-close"
                onClick={onClose}
                aria-label="关闭并排对比弹窗"
                title="关闭比较"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>

            <div
              className="compare-scroll"
              role="region"
              aria-label="可横向和纵向滚动的心仪岛屿比较表"
              tabIndex={0}
            >
              <table className="compare-table">
                <thead>
                  <tr>
                    <th scope="col" className="compare-corner">
                      对比维度
                    </th>
                    {islands.map((island) => {
                      const score = matchScores?.[island.id];

                      return (
                        <th
                          scope="col"
                          className="compare-island-heading"
                          key={island.id}
                        >
                          {typeof score === "number" && (
                            <span className="compare-score">
                              <strong>{score}%</strong>
                              <span>匹配</span>
                            </span>
                          )}
                          <div className="compare-island-heading-copy">
                            <span>{island.name}</span>
                            <strong>{island.nameZh}</strong>
                            <small>
                              {island.starRating} 星 · {island.atollZh}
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
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {hasMatchScores && (
                    <tr className="compare-row compare-row-match compare-mobile-only">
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
                    <th scope="row">旺季参考预算</th>
                    {islands.map((island) => (
                      <td className="compare-budget-cell" key={island.id}>
                        <strong>{formatBudgetRange(island.budget.peak)}</strong>
                        <small>美元参考区间</small>
                      </td>
                    ))}
                  </tr>

                  <tr className="compare-row compare-row-alt compare-row-transfer">
                    <th scope="row">上岛交通</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        <strong>
                          {transferLabels[island.transfer.mode]}
                        </strong>
                        <span>{island.transfer.minutes} 分钟</span>
                        <small>
                          {transferFeeLabels[island.budget.transferFee]}
                        </small>
                      </td>
                    ))}
                  </tr>

                  <tr className="compare-row compare-row-beach-snorkel">
                    <th scope="row">沙滩 / 浮潜</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        <div className="compare-metric-list">
                          <span className="compare-metric">
                            <small>沙滩</small>
                            <strong>{island.grades.beach.toFixed(1)}</strong>
                          </span>
                          <span className="compare-metric">
                            <small>浮潜</small>
                            <strong>{island.grades.snorkel.toFixed(1)}</strong>
                          </span>
                        </div>
                      </td>
                    ))}
                  </tr>

                  <tr className="compare-row compare-row-alt compare-row-rooms-meals">
                    <th scope="row">房型与餐制</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        <strong>
                          {island.roomTags
                            .map((room) => roomLabels[room])
                            .join("、")}
                        </strong>
                        <span>
                          餐制：
                          {island.mealPlans
                            .map((meal) => mealLabels[meal])
                            .join(" / ")}
                        </span>
                        <small>{island.signatureRoom}</small>
                      </td>
                    ))}
                  </tr>

                  <tr className="compare-row compare-row-kids">
                    <th scope="row">儿童政策</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        <strong>
                          {island.kidsPolicy === "adults-only"
                            ? "仅限成人"
                            : "接受儿童"}
                        </strong>
                        <small>
                          亲子评分 {island.grades.family.toFixed(1)} / 5
                        </small>
                      </td>
                    ))}
                  </tr>

                  <tr className="compare-row compare-row-alt compare-row-tradeoffs">
                    <th scope="row">主要取舍</th>
                    {islands.map((island) => (
                      <td className="compare-tradeoff-cell" key={island.id}>
                        {island.tradeoffs.join("；")}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <footer className="compare-footer">
              <p>
                预算口径：旺季 2 名成人、5 天 4
                晚。移除到少于 2 座岛屿时将自动关闭。
              </p>
              <button
                type="button"
                className="compare-clear"
                onClick={onClear}
              >
                清空收藏
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
