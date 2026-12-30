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

  it("removes only the selected map transfer chip and updates the URL", async () => {
    window.history.replaceState(
      null,
      "",
      "/?q=Ari&transfer=seaplane,speedboat&stars=5&meals=HB&rooms=overwater&family=1&reef=1&prefs=quiet",
    );

    const { container } = render(<App />);

    await waitFor(() => {
      expect(new URLSearchParams(window.location.search).get("transfer")).toBe(
        "seaplane,speedboat",
      );
    });
    const previousSearch = new URLSearchParams(window.location.search);
    const mapFilters = container.querySelector<HTMLElement>(
      ".map-active-filters",
    );

    expect(mapFilters).not.toBeNull();
    fireEvent.click(
      within(mapFilters as HTMLElement).getByRole("button", {
        name: "移除筛选：水上飞机",
      }),
    );

    await waitFor(() => {
      const nextSearch = new URLSearchParams(window.location.search);
      expect(nextSearch.get("transfer")).toBe("speedboat");
      expect([...nextSearch.keys()].sort()).toEqual(
        [...previousSearch.keys()].sort(),
      );

      for (const [key, value] of previousSearch) {
        if (key !== "transfer") {
          expect(nextSearch.get(key)).toBe(value);
        }
      }
    });
  });

  it("renders the stitch map chrome in one horizontal control row", () => {
    const { container } = render(<App />);
    const chrome = container.querySelector(".map-topbar");

    expect(chrome).toContainElement(
      container.querySelector(".map-decision-capsule"),
    );
    expect(container.querySelector(".map-toolbar")).toHaveClass(
      "is-horizontal",
    );
    expect(container.querySelector(".map-active-filters")).toBeInTheDocument();
  });

  it("keeps all 36 map pins visible and exposes excluded reasons", () => {
    window.history.replaceState(null, "", "/?budget=12000");
    const { container } = render(<App />);
    const pins = container.querySelectorAll<SVGGElement>(".map-island-pin");
    expect(pins).toHaveLength(36);
    expect(
      Array.from(pins).every((pin) => pin.getAttribute("tabindex") === "0"),
    ).toBe(true);
    expect(
      Array.from(pins).every(
        (pin) =>
          pin.hasAttribute("data-island-id") &&
          pin.hasAttribute("data-chart-x") &&
          pin.hasAttribute("data-chart-y"),
      ),
    ).toBe(true);

    const excluded = container.querySelector<SVGGElement>(
      ".map-island-pin.is-excluded",
    );
    expect(excluded).not.toBeNull();
    fireEvent.focus(excluded!);
    expect(
      container.querySelector(".map-reason-tooltip"),
    ).toBeInTheDocument();
    fireEvent.blur(excluded!);
    expect(
      container.querySelector(".map-reason-tooltip"),
    ).not.toBeInTheDocument();
  });

  it("keeps all 36 focusable map pins in an empty-result state", () => {
    window.history.replaceState(null, "", "/?q=zzzzzz");
    const { container } = render(<App />);
    const pins = container.querySelectorAll<SVGGElement>(".map-island-pin");

    expect(pins).toHaveLength(36);
    expect(
      Array.from(pins).every((pin) => pin.getAttribute("tabindex") === "0"),
    ).toBe(true);
  });

  it("draws the selected route and radar callout", () => {
    const { container } = render(<App />);
    const pin = container.querySelector<SVGGElement>(".map-island-pin");
    fireEvent.click(pin!);
    expect(container.querySelector(".map-route")).toBeInTheDocument();
    expect(
      container.querySelector(".map-selected-radar"),
    ).toBeInTheDocument();
    expect(
      container.querySelector(".map-selected-radar .is-inner"),
    ).toHaveClass("map-radar-pulse");
    expect(container.querySelector(".map-selected-radar .is-outer")).not
      .toHaveClass("map-radar-pulse");
    expect(container.querySelector(".map-selected-radar .is-middle")).not
      .toHaveClass("map-radar-pulse");
    expect(
      container.querySelector(".map-selected-callout"),
    ).toBeInTheDocument();
  });

  it("shows live map footer counts and gates compare on two favorites", () => {
    const firstRender = render(<App />);
    const firstFooter = firstRender.container.querySelector(".map-footer");

    expect(firstFooter).not.toBeNull();
    expect(firstFooter).toHaveTextContent("匹配 (36)");
    expect(firstFooter).toHaveTextContent("暂不匹配 (0)");
    expect(firstFooter).toHaveTextContent("● 快艇");
    expect(firstFooter).toHaveTextContent("◆ 水飞");
    expect(firstFooter).toHaveTextContent("▲ 内飞");
    expect(firstFooter).toHaveTextContent("心仪收藏 0 / 5");
    expect(
      within(firstFooter as HTMLElement).getByRole("button", {
        name: "并排对比",
      }),
    ).toBeDisabled();

    firstRender.unmount();
    window.history.replaceState(
      null,
      "",
      "/?favorites=bandos,villa-nautica",
    );
    const secondRender = render(<App />);
    const secondFooter =
      secondRender.container.querySelector(".map-footer");

    expect(secondFooter).toHaveTextContent("心仪收藏 2 / 5");
    expect(
      within(secondFooter as HTMLElement).getByRole("button", {
        name: "并排对比",
      }),
    ).toBeEnabled();
  });

  it("moves focus to the next chip after removing a map filter", async () => {
    window.history.replaceState(
      null,
      "",
      "/?transfer=seaplane,speedboat",
    );
    render(<App />);

    const buttons = screen.getAllByRole("button", {
      name: /^移除筛选：/,
    });
    fireEvent.click(buttons[0]);

    await waitFor(() => {
      expect(window.location.search).toContain("transfer=speedboat");
      expect(window.location.search).not.toContain("seaplane");
      expect(buttons[1]).toHaveFocus();
    });
  });

  it("focuses the map stage after removing the last map filter", async () => {
    window.history.replaceState(null, "", "/?transfer=seaplane");
    const { container } = render(<App />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "移除筛选：水上飞机",
      }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /^移除筛选：/ }),
      ).not.toBeInTheDocument();
      expect(container.querySelector(".map-stage")).toHaveFocus();
    });
  });

  it("keeps ranked results visible beside the detail dossier", () => {
    const { container } = render(<App />);
    const resultsRegion = container.querySelector('[data-region="results"]');
    const firstRow = resultsRegion?.querySelector(".browser-row");
    expect(resultsRegion).not.toBeNull();
    expect(firstRow).not.toBeNull();

    fireEvent.click(
      within(firstRow as HTMLElement).getByRole("button", {
        name: /^查看 .+ 详情$/,
      }),
    );

    expect(
      screen.getByRole("button", { name: "关闭岛屿详情" }),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-region="detail"] .dossier-panel'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-region="results"] .island-browser'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "关闭岛屿详情" }));

    expect(
      screen.getByRole("heading", { name: "为你排序的候选岛" }),
    ).toBeInTheDocument();
    expect(container.querySelector(".dossier-panel")).not.toBeInTheDocument();
    expect(
      container.querySelector('[data-region="results"] .island-browser'),
    ).toBeInTheDocument();
  });

  it("toggles a favorite from the browser without opening the dossier", () => {
    const { container } = render(<App />);
    const firstRow = container.querySelector(".browser-row");
    expect(firstRow).not.toBeNull();

    fireEvent.click(
      within(firstRow as HTMLElement).getByRole("button", {
        name: /^收藏 .+/,
      }),
    );

    expect(container.querySelector(".dossier-panel")).not.toBeInTheDocument();
    expect(
      within(firstRow as HTMLElement).getByRole("button", {
        name: /^取消收藏 .+/,
      }),
    ).toBeInTheDocument();
  });

  it("shows a selected map island without inventing a match score", () => {
    const { container } = render(<App />);
    const pin = container.querySelector<SVGGElement>(".map-island-pin");

    expect(pin).not.toBeNull();
    fireEvent.click(pin!);

    const selectedCard = container.querySelector(".map-selection-overlay");
    expect(selectedCard).toHaveTextContent("符合筛选");
    expect(selectedCard).not.toHaveTextContent(/% 匹配/);
  });

  it("toggles a favorite from the selected map card without changing the selection", () => {
    const { container } = render(<App />);
    const pin = container.querySelector<SVGGElement>(".map-island-pin");
    const islandId = pin?.getAttribute("data-island-id");

    expect(islandId).toBeTruthy();
    fireEvent.click(pin!);

    const selectedName = container
      .querySelector(".map-selection-title strong")
      ?.textContent?.trim();
    const favoriteButton = container.querySelector<HTMLButtonElement>(
      ".map-selection-favorite",
    );

    expect(favoriteButton).not.toBeNull();
    fireEvent.click(favoriteButton!);

    expect(favoriteButton).toHaveAttribute("aria-pressed", "true");
    expect(
      container.querySelector(`.map-island-pin.is-selected`),
    ).toHaveAttribute("data-island-id", islandId);
    expect(
      container.querySelector(".map-selection-title strong"),
    ).toHaveTextContent(selectedName ?? "");
    const selectedCard = container.querySelector(".map-selection-overlay");
    expect(selectedCard).not.toBeNull();
    expect(
      within(selectedCard as HTMLElement).getByRole("button", {
        name: /^取消收藏/,
      }),
    ).toBeInTheDocument();
  });

  it("closes the filter drawer with Escape and returns focus to its trigger", () => {
    const { container } = render(<App />);
    const trigger = screen.getByRole("button", { name: "打开筛选" });

    fireEvent.click(trigger);
    expect(container.querySelector(".filter-drawer.open")).not.toBeNull();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(container.querySelector(".filter-drawer.open")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("closes the detail sheet with Escape and returns focus to its trigger", async () => {
    const { container } = render(<App />);
    const firstRow = container.querySelector(".browser-row");
    expect(firstRow).not.toBeNull();
    const detailTrigger = within(firstRow as HTMLElement).getByRole("button", {
      name: /^查看 .+ 详情$/,
    });

    fireEvent.click(detailTrigger);
    expect(
      screen.getByRole("button", { name: "关闭岛屿详情" }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => {
      expect(container.querySelector(".dossier-panel")).not.toBeInTheDocument();
      const returnedFirstRow = container.querySelector(".browser-row");
      expect(
        within(returnedFirstRow as HTMLElement).getByRole("button", {
          name: /^查看 .+ 详情$/,
        }),
      ).toHaveFocus();
    });
  });

  it("returns focus to a map pin after keyboard selection and Escape", async () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "打开筛选" }));
    fireEvent.keyDown(document, { key: "Escape" });

    const mapPin = container.querySelector(".map-island-pin");
    expect(mapPin).not.toBeNull();
    (mapPin as SVGElement).focus();
    fireEvent.keyDown(mapPin as Element, { key: "Enter" });

    expect(
      screen.getByRole("button", { name: "关闭岛屿详情" }),
    ).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => {
      expect(container.querySelector(".dossier-panel")).not.toBeInTheDocument();
      expect(mapPin).toHaveFocus();
    });
  });

  it("focuses the selected map pin after showing a mobile list detail on the map", async () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("tab", { name: "岛屿列表" }));

    const mobileBrowser = container.querySelector(".mobile-browser-pane");
    expect(mobileBrowser).not.toBeNull();
    fireEvent.click(
      within(mobileBrowser as HTMLElement).getAllByRole("button", {
        name: /^查看 .+ 详情$/,
      })[0],
    );

    const selectedPin = container.querySelector<SVGGElement>(
      ".map-island-pin.is-selected",
    );
    const selectedIslandId = selectedPin?.dataset.islandId;
    expect(selectedIslandId).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "查看海图位置" }),
    );

    await waitFor(() => {
      expect(container.querySelector(".dossier-panel")).not.toBeInTheDocument();
      expect(
        screen.getByRole("tab", { name: "海图探索" }),
      ).toHaveAttribute("aria-selected", "true");

      const selectedPins = container.querySelectorAll<SVGGElement>(
        ".map-island-pin.is-selected",
      );
      expect(selectedPins).toHaveLength(1);
      expect(selectedPins[0]).toHaveAttribute(
        "data-island-id",
        selectedIslandId,
      );
      expect(selectedPins[0]).toHaveFocus();
    });
  });

  it("does not expose a sharing control", () => {
    render(<App />);

    expect(
      screen.queryByRole("button", { name: /分享/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/分享当前方案/)).not.toBeInTheDocument();
  });

  it("hides comparison match rates when no preference score exists", () => {
    window.localStorage.setItem(
      "maldives-island-picker-state-v2",
      JSON.stringify({
        filters: {},
        favorites: islands.slice(0, 2).map((island) => island.id),
      }),
    );

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "并排比较" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByText("匹配率")).not.toBeInTheDocument();
  });

  it("shows comparison match rates when preference scores exist", () => {
    const favoriteIds = islands.slice(0, 2).map((island) => island.id);
    window.history.replaceState(
      null,
      "",
      `/?prefs=snorkel&favorites=${favoriteIds.join(",")}`,
    );

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "并排比较" }));

    expect(
      within(screen.getByRole("dialog")).getByRole("row", {
        name: /匹配率/,
      }),
    ).toBeInTheDocument();
  });

  it("names the comparison dialog and restores focus after Escape", async () => {
    const favoriteIds = islands.slice(0, 2).map((island) => island.id);
    window.history.replaceState(
      null,
      "",
      `/?favorites=${favoriteIds.join(",")}`,
    );

    render(<App />);
    const compareTrigger = screen.getByRole("button", {
      name: "并排比较",
    });
    fireEvent.click(compareTrigger);

    const dialog = screen.getByRole("dialog", {
      name: "心仪岛屿并排对比",
    });
    const closeButton = within(dialog).getByRole("button", {
      name: "关闭并排对比弹窗",
    });
    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", {
          name: "心仪岛屿并排对比",
        }),
      ).not.toBeInTheDocument();
      expect(compareTrigger).toHaveFocus();
    });
  });

  it("returns focus to the visible dock toggle after clearing favorites from comparison", async () => {
    const favoriteIds = islands.slice(0, 2).map((island) => island.id);
    window.history.replaceState(
      null,
      "",
      `/?favorites=${favoriteIds.join(",")}`,
    );

    render(<App />);
    const filterTrigger = screen.getByRole("button", { name: "打开筛选" });
    const dockToggle = screen.getByRole("button", {
      name: "收起心仪收藏，当前 2 座",
    });
    fireEvent.click(screen.getByRole("button", { name: "并排比较" }));

    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "清空收藏",
      }),
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(dockToggle).toHaveAttribute("aria-expanded", "false");
      expect(dockToggle).toHaveAccessibleName("展开心仪收藏，当前 0 座");
      expect(dockToggle).toHaveFocus();
      expect(filterTrigger).not.toHaveFocus();
    });
  });

  it("returns focus to the visible dock toggle when comparison drops below two islands", async () => {
    const favoriteIds = islands.slice(0, 2).map((island) => island.id);
    window.history.replaceState(
      null,
      "",
      `/?favorites=${favoriteIds.join(",")}`,
    );

    render(<App />);
    const filterTrigger = screen.getByRole("button", { name: "打开筛选" });
    const dockToggle = screen.getByRole("button", {
      name: "收起心仪收藏，当前 2 座",
    });
    fireEvent.click(screen.getByRole("button", { name: "并排比较" }));

    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: `从收藏移除${islands[0].nameZh}`,
      }),
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(dockToggle).toHaveAttribute("aria-expanded", "true");
      expect(dockToggle).toHaveAccessibleName("收起心仪收藏，当前 1 座");
      expect(dockToggle).toHaveFocus();
      expect(filterTrigger).not.toHaveFocus();
    });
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

    expect(screen.getByText("0 / 5")).toBeInTheDocument();
    expect(document.querySelectorAll(".favorite-dock__item")).toHaveLength(0);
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

    const favoritesDock =
      screen.getByText("心仪收藏").closest<HTMLElement>(".favorite-dock");
    expect(favoritesDock).not.toBeNull();
    expect(within(favoritesDock!).getByText("5 / 5")).toBeInTheDocument();
    expect(
      within(favoritesDock!).getAllByRole("button", {
        name: /^从收藏移除/,
      }),
    ).toHaveLength(5);
    expect(
      within(favoritesDock!)
        .getAllByRole("listitem")
        .map((item) => item.textContent?.trim()),
    ).toEqual(islands.slice(0, 5).map((island) => island.nameZh));
  });

  it("writes favorites to the URL and the v2 storage key", async () => {
    const { container } = render(<App />);
    const firstRow = container.querySelector(".browser-row");
    expect(firstRow).not.toBeNull();

    fireEvent.click(
      within(firstRow as HTMLElement).getByRole("button", {
        name: /^查看 .+ 详情$/,
      }),
    );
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
