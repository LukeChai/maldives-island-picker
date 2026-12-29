import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { islands } from "../data/islands";
import type { MatchResult } from "../data/types";
import { IslandDetail } from "./IslandDetail";

const result: MatchResult = {
  island: islands[0],
  score: 88,
  reasons: ["短途快艇上岛"],
  tradeoffs: [],
  excludedReasons: [],
  isMatch: true,
};

function renderDetail(onShowOnMap = vi.fn()) {
  const view = render(
    <IslandDetail
      result={result}
      inFavorites={false}
      favoritesFull={false}
      onToggleFavorite={vi.fn()}
      onClose={vi.fn()}
      onShowOnMap={onShowOnMap}
    />,
  );

  return { ...view, onShowOnMap };
}

describe("IslandDetail", () => {
  it("keeps all seven grades available through the mobile score disclosure", () => {
    const { container } = renderDetail();
    const scoreGrid = container.querySelector("#dossier-score-grid");
    const scoreRows = Array.from(
      container.querySelectorAll<HTMLElement>(".dossier-score-row"),
    );

    expect(scoreGrid).not.toHaveClass("is-expanded");
    expect(scoreRows).toHaveLength(7);
    expect(scoreRows.slice(0, 3).every((row) => !row.classList.contains("is-extra"))).toBe(
      true,
    );
    expect(scoreRows.slice(3).every((row) => row.classList.contains("is-extra"))).toBe(
      true,
    );
    expect(screen.getByLabelText("浮潜 3.8 分，满分 5 分")).toBeInTheDocument();
    expect(screen.getByLabelText("沙滩 4.3 分，满分 5 分")).toBeInTheDocument();
    expect(screen.getByLabelText("静谧 3.8 分，满分 5 分")).toBeInTheDocument();
    expect(screen.getByLabelText("蜜月氛围 3.5 分，满分 5 分")).toBeInTheDocument();
    expect(screen.getByLabelText("泻湖 4.2 分，满分 5 分")).toBeInTheDocument();
    expect(screen.getByLabelText("设计质感 3.0 分，满分 5 分")).toBeInTheDocument();
    expect(screen.getByLabelText("亲子友好 4.0 分，满分 5 分")).toBeInTheDocument();

    const disclosure = screen.getByRole("button", {
      name: "展开其余 4 项评分",
    });
    expect(disclosure).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(disclosure);

    expect(disclosure).toHaveAttribute("aria-expanded", "true");
    expect(disclosure).toHaveAccessibleName("收起其余评分");
    expect(scoreGrid).toHaveClass("is-expanded");
  });

  it("uses the real official-site link and invokes the map action", () => {
    const { onShowOnMap } = renderDetail();
    const detail = screen.getByLabelText("班度士详情");
    const officialLink = within(detail).getByRole("link", {
      name: "在官网查看班度士（新标签页）",
    });

    expect(officialLink).toHaveAttribute("href", islands[0].officialUrl);
    expect(officialLink).toHaveAttribute("target", "_blank");
    expect(officialLink).toHaveAttribute("rel", "noreferrer");

    fireEvent.click(
      within(detail).getByRole("button", { name: "查看海图位置" }),
    );

    expect(onShowOnMap).toHaveBeenCalledTimes(1);
  });
});
