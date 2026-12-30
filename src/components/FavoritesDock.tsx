import { ChevronDown, GitCompareArrows, Heart, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Island } from "../data/types";

export interface FavoritesDockProps {
  favoriteIslands: Island[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

function getDockState(count: number) {
  if (count === 0) return "empty";
  if (count === 1) return "single";
  if (count === 5) return "full";
  return "comparing";
}

function getStatusLabel(count: number) {
  if (count === 0) return "暂未收藏";
  if (count === 1) return "已选 1 座";
  if (count === 5) return "已满 5 座";
  return `已选 ${count} 座`;
}

function getComparisonHint(count: number) {
  if (count === 0) return "收藏 2 座海岛即可并排比较";
  if (count === 1) return "再加入 1 座即可并排比较";
  if (count === 5) return "收藏已满，可移除后替换候选";
  return `${count} 座海岛可并排比较`;
}

export function FavoritesDock({
  favoriteIslands,
  onRemove,
  onClear,
  onOpenCompare,
}: FavoritesDockProps) {
  const visibleIslands = favoriteIslands.slice(0, 5);
  const count = visibleIslands.length;
  const canCompare = count >= 2;
  const state = getDockState(count);
  const [expanded, setExpanded] = useState(() => count > 0);
  const previousCountRef = useRef(count);
  const dockRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const removeButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const panelId = useId();
  const hintId = useId();

  useEffect(() => {
    const previousCount = previousCountRef.current;
    previousCountRef.current = count;

    if (count === 0) {
      setExpanded(false);
    } else if (previousCount === 0) {
      setExpanded(true);
    }
  }, [count]);

  useEffect(() => {
    if (!expanded) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (dockRef.current?.contains(target)) return;
      setExpanded(false);
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [expanded]);

  const handleEscape = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || !expanded) return;

    event.preventDefault();
    event.stopPropagation();
    setExpanded(false);
    toggleRef.current?.focus();
  };

  const removeFavorite = (id: string) => {
    const currentIndex = visibleIslands.findIndex((island) => island.id === id);
    const nextId =
      visibleIslands[currentIndex + 1]?.id ??
      visibleIslands[currentIndex - 1]?.id ??
      null;

    onRemove(id);
    window.requestAnimationFrame(() => {
      if (nextId) {
        removeButtonRefs.current.get(nextId)?.focus();
      } else {
        toggleRef.current?.focus();
      }
    });
  };

  const clearFavorites = () => {
    setExpanded(false);
    onClear();
    window.requestAnimationFrame(() => {
      toggleRef.current?.focus();
    });
  };

  return (
    <section
      ref={dockRef}
      className="favorite-dock"
      data-state={state}
      data-expanded={expanded}
      aria-label="心仪收藏"
      onKeyDown={handleEscape}
    >
      <div className="favorite-dock__shell">
        <div className="favorite-dock__panel" id={panelId} hidden={!expanded}>
          <div className="favorite-dock__panel-heading">
            <div>
              <p className="favorite-dock__eyebrow">SHORTLIST / 心仪候选</p>
              <h2 className="favorite-dock__title">已选海岛</h2>
            </div>
            {count > 0 && (
              <button
                type="button"
                className="favorite-dock__clear"
                onClick={clearFavorites}
              >
                清空全部
              </button>
            )}
          </div>

          {count === 0 ? (
            <div className="favorite-dock__empty">
              <Heart size={20} aria-hidden="true" />
              <div>
                <strong>暂未收藏任何海岛</strong>
                <p>从海图或结果列表加入心仪海岛，最多保留 5 座。</p>
              </div>
            </div>
          ) : (
            <ul className="favorite-dock__items" aria-label="已收藏海岛">
              {visibleIslands.map((island) => (
                <li className="favorite-dock__item" key={island.id}>
                  <span className="favorite-dock__item-name">
                    {island.nameZh}
                  </span>
                  <button
                    ref={(node) => {
                      if (node) {
                        removeButtonRefs.current.set(island.id, node);
                      } else {
                        removeButtonRefs.current.delete(island.id);
                      }
                    }}
                    type="button"
                    className="favorite-dock__remove"
                    onClick={() => removeFavorite(island.id)}
                    aria-label={`从收藏移除${island.nameZh}`}
                    title={`从收藏移除${island.nameZh}`}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="favorite-dock__footer">
            <span id={hintId} className="favorite-dock__hint">
              {getComparisonHint(count)}
            </span>
            <button
              type="button"
              className="favorite-dock__compare"
              onClick={onOpenCompare}
              disabled={!canCompare}
              aria-describedby={hintId}
              title={
                canCompare ? undefined : "至少收藏 2 座海岛后才能并排比较"
              }
            >
              <GitCompareArrows size={16} aria-hidden="true" />
              并排比较
            </button>
          </div>
        </div>

        <button
          ref={toggleRef}
          type="button"
          className="favorite-dock__toggle"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          aria-controls={panelId}
          aria-label={`${expanded ? "收起" : "展开"}心仪收藏，当前 ${count} 座`}
        >
          <span className="favorite-dock__heart" aria-hidden="true">
            <Heart size={17} fill={count > 0 ? "currentColor" : "none"} />
          </span>
          <span className="favorite-dock__summary">
            <span className="favorite-dock__summary-line">
              <span className="favorite-dock__label">心仪收藏</span>
              <strong className="favorite-dock__count">{count} / 5</strong>
            </span>
            <span className="favorite-dock__status" aria-live="polite">
              {getStatusLabel(count)}
            </span>
          </span>
          <ChevronDown
            className="favorite-dock__chevron"
            size={18}
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
}
