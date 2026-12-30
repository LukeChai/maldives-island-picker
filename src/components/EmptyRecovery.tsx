import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useId } from "react";
import type { FilterState } from "../data/types";
import type { RecoverySuggestion } from "../lib/filter";

interface EmptyRecoveryProps {
  suggestions: RecoverySuggestion[];
  onApply: (filters: FilterState) => void;
  onReset: () => void;
}

export function EmptyRecovery({
  suggestions,
  onApply,
  onReset,
}: EmptyRecoveryProps) {
  const headingId = useId();
  const reasonId = useId();
  const mapContextId = useId();
  const visibleSuggestions = suggestions.slice(0, 3);

  return (
    <section
      className="empty-recovery"
      aria-labelledby={headingId}
      aria-describedby={`${reasonId} ${mapContextId}`}
      aria-live="polite"
    >
      <div className="empty-recovery-panel">
        <div className="empty-recovery-status">
          <span className="empty-recovery-icon" aria-hidden="true">
            <SlidersHorizontal size={17} />
          </span>
          <span>筛选组合暂无结果</span>
        </div>

        <div className="empty-recovery-heading">
          <h2 id={headingId}>暂无同时满足全部条件的岛屿</h2>
          <p id={reasonId}>
            没有岛屿同时满足全部筛选条件。可以先放宽一项限制，再从地图或候选中继续比较。
          </p>
        </div>

        <p className="empty-recovery-map-context" id={mapContextId}>
          <span className="recovery-map-dot" aria-hidden="true" />
          全部策展海岛仍保留在海图上；灰点表示暂未匹配。
        </p>

        <div className="recovery-suggestions">
          <div className="recovery-suggestions-heading">
            <h3>从一项条件开始恢复</h3>
            {visibleSuggestions.length > 0 && (
              <span>{visibleSuggestions.length} 个建议</span>
            )}
          </div>

          {visibleSuggestions.length > 0 ? (
            <div className="recovery-suggestion-list">
              {visibleSuggestions.map((suggestion, index) => (
                <button
                  type="button"
                  className={
                    index === 0
                      ? "recovery-chip recovery-chip-primary"
                      : "recovery-chip"
                  }
                  key={suggestion.id}
                  onClick={() => onApply(suggestion.updatedFilters)}
                >
                  <span>{suggestion.label}</span>
                  <strong>{suggestion.addedMatches} 个新结果</strong>
                </button>
              ))}
            </div>
          ) : (
            <p className="empty-recovery-none">
              当前没有可单独放宽并新增结果的条件。
            </p>
          )}
        </div>

        <div className="empty-recovery-footer">
          <span>
            <strong>重置只清除筛选。</strong>
            心仪收藏与对比选择会保留。
          </span>
          <button type="button" className="recovery-reset" onClick={onReset}>
            <RotateCcw size={16} aria-hidden="true" />
            一键重置条件
          </button>
        </div>
      </div>
    </section>
  );
}
