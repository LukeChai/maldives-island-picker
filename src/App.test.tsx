import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { islands } from "./data/islands";

describe("island picker workbench", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the map and responds to a no-result search", () => {
    render(<App />);

    expect(
      screen.getByRole("img", { name: /马尔代夫度假岛分布图/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("沿着环礁，缩小选择")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("搜索岛屿、酒店、环礁"), {
      target: { value: "没有这座岛" },
    });

    expect(screen.getByText("没有完全符合的岛")).toBeInTheDocument();
    expect(screen.getByText("0 座岛")).toBeInTheDocument();
  });

  it("falls back to safe filters when saved filter state is malformed", () => {
    window.localStorage.setItem(
      "maldives-island-picker-state-v1",
      JSON.stringify({
        filters: {
          budget: "not-a-number",
          season: "monsoon",
          preferences: "beach",
        },
        shortlist: [],
      }),
    );

    expect(() => render(<App />)).not.toThrow();
    expect(
      screen.getByRole("img", { name: /马尔代夫度假岛分布图/ }),
    ).toBeInTheDocument();
  });

  it("deduplicates and caps restored candidates while dropping unknown ids", () => {
    const shortlist = [
      islands[0].id,
      islands[0].id,
      "removed-resort",
      ...islands.slice(1, 6).map((island) => island.id),
    ];
    window.localStorage.setItem(
      "maldives-island-picker-state-v1",
      JSON.stringify({ filters: {}, shortlist }),
    );

    render(<App />);

    expect(screen.getByText("候选 5/5")).toBeInTheDocument();
    expect(document.querySelectorAll(".tray-item")).toHaveLength(5);
  });

  it("keeps working when browser storage cannot be written", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage is unavailable");
    });

    expect(() => render(<App />)).not.toThrow();
    expect(
      screen.getByRole("img", { name: /马尔代夫度假岛分布图/ }),
    ).toBeInTheDocument();
  });
});
