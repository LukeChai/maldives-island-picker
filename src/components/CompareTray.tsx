import { GitCompareArrows, Heart, X } from "lucide-react";
import {
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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

type MobileDimensionKey =
  | "star-atoll"
  | "budget"
  | "transfer"
  | "beach-snorkel"
  | "rooms-meals"
  | "kids"
  | "tradeoffs";

interface MobileDimensionDefinition {
  key: MobileDimensionKey;
  title: string;
  equals: (left: Island, right: Island) => boolean;
  renderValue: (island: Island) => ReactNode;
}

const mobileCompareQuery = "(max-width: 820px)";

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const formatBudgetRange = (range: BudgetRange) =>
  `$${range.min.toLocaleString("en-US")}–$${range.max.toLocaleString("en-US")}`;

const sameStrings = (left: readonly string[], right: readonly string[]) =>
  left.length === right.length &&
  left.every((value, index) => value === right[index]);

const mobileDimensionDefinitions: MobileDimensionDefinition[] = [
  {
    key: "star-atoll",
    title: "星级与环礁",
    equals: (left, right) =>
      left.starRating === right.starRating && left.atoll === right.atoll,
    renderValue: (island) => (
      <>
        <strong>
          {island.starRating} 星 · {island.atollZh}
        </strong>
        <small>{island.atoll}</small>
      </>
    ),
  },
  {
    key: "budget",
    title: "旺季参考预算",
    equals: (left, right) =>
      left.budget.peak.min === right.budget.peak.min &&
      left.budget.peak.max === right.budget.peak.max,
    renderValue: (island) => (
      <>
        <strong className="compare-mobile-budget">
          {formatBudgetRange(island.budget.peak)}
        </strong>
        <small>美元参考区间</small>
      </>
    ),
  },
  {
    key: "transfer",
    title: "上岛交通",
    equals: (left, right) =>
      left.transfer.mode === right.transfer.mode &&
      left.transfer.minutes === right.transfer.minutes &&
      left.budget.transferFee === right.budget.transferFee,
    renderValue: (island) => (
      <>
        <strong>{transferLabels[island.transfer.mode]}</strong>
        <span>{island.transfer.minutes} 分钟</span>
        <small>{transferFeeLabels[island.budget.transferFee]}</small>
      </>
    ),
  },
  {
    key: "beach-snorkel",
    title: "沙滩与浮潜",
    equals: (left, right) =>
      left.grades.beach === right.grades.beach &&
      left.grades.snorkel === right.grades.snorkel,
    renderValue: (island) => (
      <strong>
        沙滩 {island.grades.beach.toFixed(1)} · 浮潜{" "}
        {island.grades.snorkel.toFixed(1)}
      </strong>
    ),
  },
  {
    key: "rooms-meals",
    title: "房型与餐制",
    equals: (left, right) =>
      sameStrings(left.roomTags, right.roomTags) &&
      sameStrings(left.mealPlans, right.mealPlans) &&
      left.signatureRoom === right.signatureRoom,
    renderValue: (island) => (
      <>
        <strong>
          {island.roomTags.map((room) => roomLabels[room]).join("、")}
        </strong>
        <span>
          餐制：
          {island.mealPlans.map((meal) => mealLabels[meal]).join(" / ")}
        </span>
        <small>{island.signatureRoom}</small>
      </>
    ),
  },
  {
    key: "kids",
    title: "儿童政策",
    equals: (left, right) =>
      left.kidsPolicy === right.kidsPolicy &&
      left.grades.family === right.grades.family,
    renderValue: (island) => (
      <>
        <strong>
          {island.kidsPolicy === "adults-only" ? "仅限成人" : "接受儿童"}
        </strong>
        <small>亲子评分 {island.grades.family.toFixed(1)} / 5</small>
      </>
    ),
  },
  {
    key: "tradeoffs",
    title: "主要取舍",
    equals: (left, right) => sameStrings(left.tradeoffs, right.tradeoffs),
    renderValue: (island) => <span>{island.tradeoffs.join("；")}</span>,
  },
];

function isMobileCompareViewport() {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function") {
    return window.matchMedia(mobileCompareQuery).matches;
  }
  return window.innerWidth <= 820;
}

function candidateTone(index: number) {
  if (index === 0) return "gold";
  if (index === 1) return "cyan";
  return "coral";
}

function identicalPillLabel(islandCount: number) {
  switch (islandCount) {
    case 2:
      return "两岛一致";
    case 3:
      return "三岛一致";
    case 4:
      return "四岛一致";
    case 5:
      return "五岛一致";
    default:
      return `${islandCount} 岛一致`;
  }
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
  const [isMobile, setIsMobile] = useState(isMobileCompareViewport);
  const [differenceOnly, setDifferenceOnly] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const hasMatchScores = islands.some(
    (island) => typeof matchScores?.[island.id] === "number",
  );
  const mobileDimensions = useMemo(
    () =>
      mobileDimensionDefinitions.map((definition) => ({
        ...definition,
        same:
          islands.length > 1 &&
          islands.every((island) =>
            definition.equals(island, islands[0]),
          ),
      })),
    [islands],
  );
  const identicalDimensionCount = mobileDimensions.filter(
    (dimension) => dimension.same,
  ).length;
  const differentDimensionCount =
    mobileDimensions.length - identicalDimensionCount;
  const visibleMobileDimensions = differenceOnly
    ? mobileDimensions.filter((dimension) => !dimension.same)
    : mobileDimensions;

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;

    const mediaQuery = window.matchMedia(mobileCompareQuery);
    const updateMobileState = () => setIsMobile(mediaQuery.matches);

    updateMobileState();
    mediaQuery.addEventListener("change", updateMobileState);
    return () => mediaQuery.removeEventListener("change", updateMobileState);
  }, []);

  useEffect(() => {
    if (open) closeButtonRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const sheet = sheetRef.current;
      if (!sheet) return;

      const focusables = Array.from(
        sheet.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter((element) => element.getClientRects().length > 0);
      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      const outsideSheet = !sheet.contains(active);

      if (event.shiftKey) {
        if (outsideSheet || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (outsideSheet || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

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
            tabIndex={-1}
          />

          <section
            className="compare-sheet"
            ref={sheetRef}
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
                    {!isMobile && "已收藏 "}
                    {islands.length} / 5
                  </span>
                </div>
                <p
                  className="compare-description"
                  id="compare-sheet-description"
                >
                  {isMobile
                    ? "预算按旺季 2 名成人、5 天 4 晚参考区间估算；各维度按当前收藏实时整理。"
                    : "第一列已冻结；预算按旺季 2 名成人、5 天 4 晚参考区间估算。"}
                </p>
              </div>
              <button
                type="button"
                className="compare-close"
                ref={closeButtonRef}
                onClick={onClose}
                aria-label="关闭并排对比弹窗"
                title="关闭比较"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>

            {isMobile && (
              <section
                className="compare-mobile-summary"
                aria-label="候选岛屿摘要"
              >
                <ul className="compare-mobile-candidates">
                  {islands.map((island, index) => {
                    const score = matchScores?.[island.id];

                    return (
                      <li
                        className="compare-mobile-candidate"
                        data-primary={index === 0 ? "true" : undefined}
                        key={island.id}
                      >
                        <div className="compare-mobile-candidate-copy">
                          <strong>{island.nameZh}</strong>
                          <span>{island.name}</span>
                        </div>
                        {typeof score === "number" && (
                          <span className="compare-mobile-score">
                            <strong>{score}%</strong>
                            <small>匹配</small>
                          </span>
                        )}
                        <button
                          type="button"
                          className="compare-mobile-remove"
                          onClick={() => onRemove(island.id)}
                          aria-label={`从收藏移除${island.nameZh}`}
                          title={`从收藏移除${island.nameZh}`}
                        >
                          <X size={13} aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="compare-mobile-difference-row">
                  <p aria-live="polite">
                    {differenceOnly
                      ? `仅看 ${differentDimensionCount} 项差异（已隐藏 ${identicalDimensionCount} 项一致）`
                      : `${islands.length} 座岛屿 · ${mobileDimensions.length} 项维度 · ${identicalDimensionCount} 项一致 · ${differentDimensionCount} 项不同`}
                  </p>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={differenceOnly}
                    aria-label="仅看差异"
                    className="compare-mobile-diff-switch"
                    onClick={() => setDifferenceOnly((current) => !current)}
                  >
                    <span aria-hidden="true" />
                    仅看差异
                  </button>
                </div>
              </section>
            )}

            <div
              className="compare-scroll"
              role="region"
              aria-label={
                isMobile
                  ? "心仪岛屿纵向维度比较"
                  : "可横向和纵向滚动的心仪岛屿比较表"
              }
              tabIndex={0}
            >
              {isMobile ? (
                <div className="compare-mobile-dimensions">
                  {visibleMobileDimensions.map((dimension) => (
                    <article
                      className={[
                        "compare-mobile-card",
                        dimension.key === "tradeoffs"
                          ? "is-tradeoff"
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      data-same={dimension.same ? "true" : "false"}
                      aria-label={dimension.title}
                      key={dimension.key}
                    >
                      <header className="compare-mobile-card-heading">
                        <h3>{dimension.title}</h3>
                        {dimension.same && (
                          <span className="compare-mobile-same-pill">
                            {identicalPillLabel(islands.length)}
                          </span>
                        )}
                      </header>

                      <div className="compare-mobile-card-rows">
                        {islands.map((island, index) => (
                          <div
                            className="compare-mobile-candidate-row"
                            key={island.id}
                          >
                            <span
                              className="compare-mobile-ordinal"
                              data-tone={candidateTone(index)}
                            >
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <div className="compare-mobile-row-grid">
                              <span className="compare-mobile-candidate-name">
                                {island.nameZh}
                              </span>
                              <div className="compare-mobile-value">
                                {dimension.renderValue(island)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>
                  ))}

                  {differenceOnly &&
                    visibleMobileDimensions.length === 0 && (
                      <p className="compare-mobile-empty">
                        所有维度均一致，当前没有可显示的差异项。
                      </p>
                    )}
                </div>
              ) : (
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
                          const rawScore = matchScores?.[island.id];
                          const score =
                            typeof rawScore === "number" ? rawScore : null;

                          return (
                            <td
                              className="compare-match-cell"
                              key={island.id}
                            >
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
                        <td
                          className="compare-budget-cell"
                          key={island.id}
                        >
                          <strong>
                            {formatBudgetRange(island.budget.peak)}
                          </strong>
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
                            {
                              transferFeeLabels[
                                island.budget.transferFee
                              ]
                            }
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
                              <strong>
                                {island.grades.beach.toFixed(1)}
                              </strong>
                            </span>
                            <span className="compare-metric">
                              <small>浮潜</small>
                              <strong>
                                {island.grades.snorkel.toFixed(1)}
                              </strong>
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
                            亲子评分{" "}
                            {island.grades.family.toFixed(1)} / 5
                          </small>
                        </td>
                      ))}
                    </tr>

                    <tr className="compare-row compare-row-alt compare-row-tradeoffs">
                      <th scope="row">主要取舍</th>
                      {islands.map((island) => (
                        <td
                          className="compare-tradeoff-cell"
                          key={island.id}
                        >
                          {island.tradeoffs.join("；")}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              )}
            </div>

            <footer className="compare-footer">
              <div className="compare-footer-copy">
                {isMobile && (
                  <div
                    className="compare-mobile-legend"
                    aria-label="图例"
                  >
                    <span>
                      <i data-tone="ordinal" aria-hidden="true" />
                      收藏序标
                    </span>
                    <span>
                      <i aria-hidden="true" />
                      维度信息
                    </span>
                  </div>
                )}
                <p>
                  预算口径：旺季 2 名成人、5 天 4
                  晚。移除到少于 2 座岛屿时将自动关闭。
                </p>
              </div>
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
