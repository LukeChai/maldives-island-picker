import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { islands } from "../data/islands";
import type { MatchResult } from "../data/types";
import { IslandBrowser } from "./IslandBrowser";

function setMobileViewport() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

describe("IslandBrowser", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps the mobile excluded disclosure collapsed until opened", () => {
    setMobileViewport();
    const results: MatchResult[] = [
      {
        island: islands[0],
        score: 88,
        reasons: [],
        tradeoffs: [],
        excludedReasons: [],
        isMatch: true,
      },
      {
        island: islands[1],
        score: null,
        reasons: [],
        tradeoffs: [],
        excludedReasons: ["预算超过当前上限"],
        isMatch: false,
      },
    ];

    render(
      <IslandBrowser
        results={results}
        selectedId={null}
        favorites={[]}
        onSelect={vi.fn()}
        onToggleFavorite={vi.fn()}
        favoritesFull={false}
      />,
    );

    expect(
      screen.getByRole("button", { name: "查看 班度士 详情" }),
    ).toBeVisible();
    expect(screen.queryByText("诺蒂卡岛 / Villa Nautica")).toBeNull();

    const disclosure = screen
      .getByText(/暂不匹配岛屿/)
      .closest("details");
    expect(disclosure).not.toHaveAttribute("open");

    fireEvent.click(screen.getByLabelText(/展开 1 座排除项/));

    expect(disclosure).toHaveAttribute("open");
    expect(screen.getByText("诺蒂卡岛 / Villa Nautica")).toBeVisible();
    expect(screen.getByText(/预算超过当前上限/)).toBeVisible();
  });
});
