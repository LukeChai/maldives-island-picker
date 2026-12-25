import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { islands } from "./data/islands";

describe("island picker editorial workbench", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the map and applies a real empty-state recovery", () => {
    render(<App />);

    expect(
      screen.getByRole("img", { name: /马尔代夫度假岛分布图/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "为你排序的候选岛" }),
    ).toBeInTheDocument();

    const search = screen.getByPlaceholderText("岛名、酒店或环礁");
    fireEvent.change(search, { target: { value: "没有这座岛" } });

    expect(
      screen.getByRole("heading", {
        name: "暂无同时满足全部条件的岛屿",
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /清除搜索词/ }));

    expect(search).toHaveValue("");
    expect(
      screen.getByRole("heading", { name: "为你排序的候选岛" }),
    ).toBeInTheDocument();
  });

  it("switches the right rail from the ranked list to a detail dossier", () => {
    const { container } = render(<App />);
    const firstRow = container.querySelector(".browser-row");
    expect(firstRow).not.toBeNull();

    fireEvent.click(firstRow!);

    expect(
      screen.getByRole("button", { name: "关闭岛屿详情" }),
    ).toBeInTheDocument();
    expect(container.querySelector(".island-browser")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "关闭岛屿详情" }));

    expect(
      screen.getByRole("heading", { name: "为你排序的候选岛" }),
    ).toBeInTheDocument();
    expect(container.querySelector(".dossier-panel")).not.toBeInTheDocument();
  });

  it("falls back to safe filters when saved v2 filter state is malformed", () => {
    window.localStorage.setItem(
      "maldives-island-picker-state-v2",
      JSON.stringify({
        filters: {
          budget: "not-a-number",
          season: "monsoon",
          preferences: "beach",
        },
        favorites: [],
      }),
    );

    expect(() => render(<App />)).not.toThrow();
    expect(
      screen.getByRole("img", { name: /马尔代夫度假岛分布图/ }),
    ).toBeInTheDocument();
  });

  it("ignores the retired v1 storage key", () => {
    window.localStorage.setItem(
      "maldives-island-picker-state-v1",
      JSON.stringify({
        filters: {},
        favorites: [islands[0].id, islands[1].id],
        shortlist: [islands[0].id, islands[1].id],
      }),
    );

    render(<App />);

    expect(screen.getByText("0/5")).toBeInTheDocument();
    expect(document.querySelectorAll(".tray-item")).toHaveLength(0);
  });

  it("deduplicates and caps restored v2 favorites while dropping unknown ids", () => {
    const favorites = [
      islands[0].id,
      islands[0].id,
      "removed-resort",
      ...islands.slice(1, 6).map((island) => island.id),
    ];
    window.localStorage.setItem(
      "maldives-island-picker-state-v2",
      JSON.stringify({ filters: {}, favorites }),
    );

    render(<App />);

    const favoritesTray =
      screen.getByText("心仪收藏").closest<HTMLElement>(".compare-tray");
    expect(favoritesTray).not.toBeNull();
    expect(within(favoritesTray!).getByText("5/5")).toBeInTheDocument();
    expect(document.querySelectorAll(".tray-item")).toHaveLength(5);
  });

  it("writes favorites to the URL and the v2 storage key", async () => {
    const { container } = render(<App />);
    const firstRow = container.querySelector(".browser-row");
    expect(firstRow).not.toBeNull();

    fireEvent.click(firstRow!);
    fireEvent.click(screen.getByRole("button", { name: "加入心仪收藏" }));

    await waitFor(() => {
      expect(window.location.search).toContain("favorites=");
      expect(
        JSON.parse(
          window.localStorage.getItem("maldives-island-picker-state-v2") ??
            "{}",
        ).favorites,
      ).toHaveLength(1);
    });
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
