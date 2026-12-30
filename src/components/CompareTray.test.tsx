import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { islands } from "../data/islands";
import type { Island } from "../data/types";
import { CompareTray } from "./CompareTray";

const mobileQuery = "(max-width: 820px)";

function setMobileViewport() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: query === mobileQuery,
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

function createMobileIslands(): Island[] {
  const first = structuredClone(islands[0]);
  const second = structuredClone(islands[0]);
  const third = structuredClone(islands[0]);

  first.id = "candidate-one";
  first.name = "Bandos Maldives";
  first.nameZh = "班度士";
  first.budget.peak = { min: 4800, max: 7600 };
  first.transfer.minutes = 15;
  first.tradeoffs = ["热门时段人多"];

  second.id = "candidate-two";
  second.name =
    "An Exceptionally Long Maldives Resort Name For Narrow Mobile Viewports";
  second.nameZh =
    "一座名称特别特别长并需要在狭窄移动端视口内自然换行的马尔代夫度假岛";
  second.budget.peak = { min: 5200, max: 8200 };
  second.transfer.minutes = 20;
  second.tradeoffs = ["房礁表现一般"];

  third.id = "candidate-three";
  third.name = "Third Candidate";
  third.nameZh = "第三座候选岛";
  third.budget.peak = { min: 6000, max: 9300 };
  third.transfer.minutes = 25;
  third.tradeoffs = ["公共区域风格偏传统"];

  return [first, second, third];
}

function renderMobileCompare(
  mobileIslands = createMobileIslands(),
  matchScores?: Record<string, number | null>,
) {
  setMobileViewport();
  const props = {
    islands: mobileIslands,
    matchScores,
    open: true,
    onOpen: vi.fn(),
    onClose: vi.fn(),
    onRemove: vi.fn(),
    onClear: vi.fn(),
  };

  render(<CompareTray {...props} />);
  return props;
}

describe("CompareTray mobile dimension cards", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("derives the candidate, dimension, identical, and difference counts", () => {
    const mobileIslands = renderMobileCompare().islands;
    const summary = screen.getByRole("region", {
      name: "候选岛屿摘要",
    });
    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByText("3 / 5")).toBeInTheDocument();
    for (const island of mobileIslands) {
      expect(within(summary).getByText(island.nameZh)).toBeInTheDocument();
    }
    expect(
      screen.getByText("3 座岛屿 · 7 项维度 · 4 项一致 · 3 项不同"),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("article")).toHaveLength(7);
    const budgetCard = screen.getByRole("article", {
      name: "旺季参考预算",
    });
    expect(within(budgetCard).getByText("$4,800–$7,600")).toBeVisible();
    expect(within(budgetCard).getByText("$5,200–$8,200")).toBeVisible();
    expect(within(budgetCard).getByText("$6,000–$9,300")).toBeVisible();
    expect(screen.getAllByText("三岛一致")).toHaveLength(4);
  });

  it("hides only identical cards when difference-only mode is enabled", () => {
    renderMobileCompare();
    const differenceSwitch = screen.getByRole("switch", {
      name: "仅看差异",
    });

    expect(differenceSwitch).toHaveAttribute("aria-checked", "false");
    expect(
      screen.getByRole("article", { name: "星级与环礁" }),
    ).toHaveAttribute("data-same", "true");

    fireEvent.click(differenceSwitch);

    expect(differenceSwitch).toHaveAttribute("aria-checked", "true");
    expect(
      screen.queryByRole("article", { name: "星级与环礁" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(
      screen.getByText("仅看 3 项差异（已隐藏 4 项一致）"),
    ).toBeInTheDocument();
  });

  it("shows scores only when the selected island has a numeric score", () => {
    const mobileIslands = createMobileIslands();
    renderMobileCompare(mobileIslands, {
      [mobileIslands[0].id]: 87,
      [mobileIslands[1].id]: null,
    });
    const summary = screen.getByRole("region", {
      name: "候选岛屿摘要",
    });

    expect(summary.textContent?.match(/\d+%/g)).toEqual(["87%"]);
  });

  it("removes a candidate from the mobile summary", () => {
    const mobileIslands = createMobileIslands();
    const props = renderMobileCompare(mobileIslands);
    const dialog = screen.getByRole("dialog");

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: `从收藏移除${mobileIslands[1].nameZh}`,
      }),
    );

    expect(props.onRemove).toHaveBeenCalledWith(mobileIslands[1].id);
  });

  it("keeps close in the header and clear in the mobile footer", () => {
    const props = renderMobileCompare();
    const dialog = screen.getByRole("dialog");
    const footer = dialog.querySelector(".compare-footer");
    const header = dialog.querySelector(".compare-heading");

    expect(footer).not.toBeNull();
    expect(header).not.toBeNull();
    const clearButton = within(footer as HTMLElement).getByRole("button", {
      name: "清空收藏",
    });
    const closeButton = within(header as HTMLElement).getByRole("button", {
      name: "关闭并排对比弹窗",
    });

    fireEvent.click(clearButton);
    fireEvent.click(closeButton);

    expect(props.onClear).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});
