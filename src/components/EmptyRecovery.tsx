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
      <div className="empty-recovery-heading">
        <span className="empty-recovery-icon" aria-hidden="true">
          <SlidersHorizontal size={18} />
        </span>
        <div className="empty-recovery-heading-copy">
          <h2 id={headingId}>暂无同时满足全部条件的岛屿</h2>
          <p id={reasonId}>当前筛选组合没有可匹配岛屿。</p>
        </div>
      </div>

      <p className="empty-recovery-map-context" id={mapContextId}>
        <span className="recovery-map-dot" aria-hidden="true" />
        地图上的灰点保留原位，表示暂未通过筛选的岛屿。
      </p>

      {visibleSuggestions.length > 0 ? (
        <div className="recovery-suggestions" aria-label="可放宽的筛选条件">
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
              <strong>+{suggestion.addedMatches} 座</strong>
            </button>
          ))}
        </div>
      ) : (
        <p className="empty-recovery-none">
          当前没有可单独放宽并新增结果的条件。
        </p>
      )}

      <div className="empty-recovery-footer">
        <span>恢复后仍可继续调整其他条件。</span>
        <button type="button" className="recovery-reset" onClick={onReset}>
          <RotateCcw size={15} aria-hidden="true" />
          重置全部条件
        </button>
      </div>
    </section>
  );
}
