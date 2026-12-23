import { ChevronUp, GitCompareArrows, X } from "lucide-react";
import {
  type Island,
  mealLabels,
  roomLabels,
  transferFeeLabels,
  transferLabels,
} from "../data/types";

interface CompareTrayProps {
  islands: Island[];
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

export function CompareTray({
  islands,
  open,
  onOpen,
  onClose,
  onRemove,
  onClear,
}: CompareTrayProps) {
  if (!islands.length) {
    return (
      <div className="compare-tray empty">
        <GitCompareArrows size={18} aria-hidden="true" />
        <span>选择岛屿后会出现在这里，最多同时比较 5 座。</span>
      </div>
    );
  }

  return (
    <>
      <div className="compare-tray">
        <div className="tray-title">
          <GitCompareArrows size={18} aria-hidden="true" />
          <strong>候选 {islands.length}/5</strong>
        </div>
        <div className="tray-items">
          {islands.map((island) => (
            <span className="tray-item" key={island.id}>
              {island.nameZh}
              <button
                type="button"
                onClick={() => onRemove(island.id)}
                aria-label={`从候选移除${island.nameZh}`}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
        <button
          type="button"
          className="compare-button"
          onClick={onOpen}
          disabled={islands.length < 2}
        >
          并排比较
          <ChevronUp size={16} />
        </button>
      </div>

      {open && (
        <div className="compare-overlay" role="dialog" aria-modal="true">
          <section className="compare-sheet" aria-label="候选岛比较">
            <div className="compare-heading">
              <div>
                <p className="section-label">候选岛比较</p>
                <h2>把差异放在同一张表里。</h2>
              </div>
              <div className="compare-heading-actions">
                <button type="button" className="text-button" onClick={onClear}>
                  清空候选
                </button>
                <button
                  type="button"
                  className="icon-button"
                  onClick={onClose}
                  aria-label="关闭比较"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="compare-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">比较项</th>
                    {islands.map((island) => (
                      <th scope="col" key={island.id}>
                        <span>{island.name}</span>
                        <strong>{island.nameZh}</strong>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">参考预算 / 旺季</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        <strong>
                          ${island.budget.peak.min.toLocaleString("en-US")}–
                          {island.budget.peak.max.toLocaleString("en-US")}
                        </strong>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">上岛交通</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        {transferLabels[island.transfer.mode]}
                        <small>{transferFeeLabels[island.budget.transferFee]}</small>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">星级</th>
                    {islands.map((island) => (
                      <td key={island.id}>{island.starRating} 星</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">沙滩</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        <span className="score-dot">
                          {island.grades.beach.toFixed(1)}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">浮潜</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        <span className="score-dot">
                          {island.grades.snorkel.toFixed(1)}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">房型</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        {island.roomTags.map((room) => roomLabels[room]).join("、")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">餐制</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        {island.mealPlans.map((meal) => mealLabels[meal]).join(" / ")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">儿童</th>
                    {islands.map((island) => (
                      <td key={island.id}>
                        {island.kidsPolicy === "adults-only" ? "仅限成人" : "接受儿童"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">主要代价</th>
                    {islands.map((island) => (
                      <td key={island.id}>{island.tradeoffs[0]}</td>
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
