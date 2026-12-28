import { expect, test, type Page } from "@playwright/test";

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

async function expectMapFitsViewport(page: Page) {
  const mapBounds = await page.locator(".maldives-map").evaluate((svg) => {
    const mapRect = svg.getBoundingClientRect();
    const matrix = (svg as SVGSVGElement).getScreenCTM();

    return {
      map: {
        left: mapRect.left,
        right: mapRect.right,
        top: mapRect.top,
        bottom: mapRect.bottom,
      },
      topLeft: matrix
        ? {
            x: matrix.e,
            y: matrix.f,
          }
        : null,
      bottomRight: matrix
        ? {
            x: matrix.a * 780 + matrix.e,
            y: matrix.d * 680 + matrix.f,
          }
        : null,
    };
  });

  expect(mapBounds.topLeft).not.toBeNull();
  expect(mapBounds.bottomRight).not.toBeNull();
  expect(mapBounds.topLeft?.x).toBeGreaterThanOrEqual(mapBounds.map.left - 1);
  expect(mapBounds.topLeft?.y).toBeGreaterThanOrEqual(mapBounds.map.top - 1);
  expect(mapBounds.bottomRight?.x).toBeLessThanOrEqual(
    mapBounds.map.right + 1,
  );
  expect(mapBounds.bottomRight?.y).toBeLessThanOrEqual(
    mapBounds.map.bottom + 1,
  );
}

async function expectReadableMapChart(page: Page) {
  const widthRatio = await page.evaluate(() => {
    const svg = document.querySelector(".maldives-map");
    const chart = document.querySelector(".map-chart");

    if (!svg || !chart) return 0;

    return (
      chart.getBoundingClientRect().width /
      svg.getBoundingClientRect().width
    );
  });

  expect(widthRatio).toBeGreaterThanOrEqual(0.32);
}

test("renders the reference reef chart structure", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const map = page.locator(".maldives-map");
  await expect(map).toHaveAttribute("viewBox", "0 0 780 680");
  await expect(map.locator(".map-atoll")).toHaveCount(19);
  await expect(map.locator(".map-atoll-label")).toHaveCount(14);
  await expect(map.locator(".map-leader-line")).toHaveCount(14);
  await expect(map.locator(".map-island-pin")).toHaveCount(36);
  for (const selector of [
    ".map-ocean-grid",
    ".map-bathymetry",
    ".map-atoll",
    ".map-atoll-label",
    ".map-leader-line",
    ".map-compass",
  ]) {
    await expect(map.locator(selector).first()).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(map.locator(selector).first()).toHaveAttribute(
      "pointer-events",
      "none",
    );
  }
  await map.locator(".map-island-pin").first().press("Enter");
  const radarPulse = map.locator(
    ".map-selected-radar .is-inner.map-radar-pulse",
  );
  await expect(radarPulse).toHaveCount(1);
  await expect(radarPulse).toHaveCSS("animation-duration", "2s");
  await expect(radarPulse).toHaveCSS("animation-timing-function", "ease-out");
  for (const selector of [".map-route", ".airport-marker"]) {
    await expect(map.locator(selector)).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(map.locator(selector)).toHaveAttribute(
      "pointer-events",
      "none",
    );
  }
  await expect(map.locator('.map-island-pin[tabindex="0"]')).toHaveCount(36);
  await expect(page.locator(".visually-hidden button")).toHaveCount(36);
});

test("map zoom preserves child geometry and resets exactly", async ({
  page,
}) => {
  await page.goto("/");
  const dimensions = await page.evaluate(() => {
    const stage = document.querySelector(".map-stage")?.getBoundingClientRect();
    const map = document.querySelector(".maldives-map")?.getBoundingClientRect();
    return stage && map
      ? {
          stageWidth: stage.width,
          stageHeight: stage.height,
          mapWidth: map.width,
          mapHeight: map.height,
        }
      : null;
  });
  expect(dimensions).not.toBeNull();
  expect(
    Math.abs(dimensions!.mapWidth - dimensions!.stageWidth),
  ).toBeLessThanOrEqual(1);
  expect(
    Math.abs(dimensions!.mapHeight - dimensions!.stageHeight),
  ).toBeLessThanOrEqual(1);

  const chart = page.locator(".map-chart");
  const pin = page.locator(
    ".map-island-pin[data-island-id='hideaway-beach']",
  );
  await pin.focus();
  await page.keyboard.press("Enter");

  const pinTransform = await pin.getAttribute("transform");
  const routePath = await page.locator(".map-route").getAttribute("d");
  const before = await chart.getAttribute("transform");
  await page.getByRole("button", { name: "放大海图" }).click();
  const zoomed = await chart.getAttribute("transform");

  expect(zoomed).not.toBe(before);
  await expect(pin).toHaveAttribute("transform", pinTransform!);
  await expect(page.locator(".map-route")).toHaveAttribute("d", routePath!);

  const stage = await page.locator(".map-stage").boundingBox();
  expect(stage).not.toBeNull();
  await page.mouse.move(
    stage!.x + stage!.width * 0.8,
    stage!.y + stage!.height * 0.8,
  );
  await page.mouse.down();
  await page.mouse.move(
    stage!.x + stage!.width * 0.8 - 140,
    stage!.y + stage!.height * 0.8 - 140,
    { steps: 4 },
  );
  await page.mouse.up();
  await expect(chart).toHaveAttribute(
    "transform",
    "translate(312 272) scale(1.2) translate(-390 -340)",
  );

  await page.getByRole("button", { name: "重置视角" }).click();
  await expect(chart).toHaveAttribute("transform", before!);
});

test("removes one map filter chip and keeps the map usable", async ({
  page,
}) => {
  await page.goto("/?transfer=seaplane,speedboat");
  const beforeCount = Number(
    await page.locator(".map-count strong").textContent(),
  );
  await page
    .getByRole("button", { name: "移除筛选：水上飞机" })
    .click();

  await expect(page).toHaveURL(/transfer=speedboat/);
  await expect(
    page.getByRole("button", { name: "移除筛选：快艇" }),
  ).toBeFocused();
  const afterCount = Number(
    await page.locator(".map-count strong").textContent(),
  );
  expect(afterCount).not.toBe(beforeCount);
  await expect(
    page.locator(".right-rail .browser-row.browser-matched"),
  ).toHaveCount(afterCount);
  await expect(page.locator(".map-island-pin.is-matched")).toHaveCount(
    afterCount,
  );
  await expect(page.locator(".map-island-pin")).toHaveCount(36);
});

test("keeps the 1024 desktop map chrome separated", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");

  const capsule = await page.locator(".map-decision-capsule").boundingBox();
  const toolbar = await page.locator(".map-toolbar").boundingBox();
  expect(capsule).not.toBeNull();
  expect(toolbar).not.toBeNull();
  const intersects =
    capsule!.x < toolbar!.x + toolbar!.width &&
    capsule!.x + capsule!.width > toolbar!.x &&
    capsule!.y < toolbar!.y + toolbar!.height &&
    capsule!.y + capsule!.height > toolbar!.y;
  expect(intersects).toBe(false);
  await expectNoHorizontalOverflow(page);

  await page.goto(
    "/?q=Ari&transfer=seaplane,speedboat&stars=5&meals=HB&rooms=overwater&family=1&reef=1&prefs=quiet",
  );
  const filterLayout = await page
    .locator(".map-active-filters")
    .evaluate((row) => ({
      clientWidth: row.clientWidth,
      scrollWidth: row.scrollWidth,
      flexWrap: getComputedStyle(row).flexWrap,
      chipTops: Array.from(
        row.querySelectorAll<HTMLElement>(".map-filter-chip"),
        (chip) => Math.round(chip.getBoundingClientRect().top),
      ),
    }));
  expect(filterLayout.chipTops.length).toBeGreaterThan(1);
  expect(filterLayout.flexWrap).toBe("nowrap");
  expect(filterLayout.scrollWidth).toBeGreaterThan(
    filterLayout.clientWidth,
  );
  expect(new Set(filterLayout.chipTops).size).toBe(1);

  const firstChip = page.locator(".map-filter-chip").first();
  await firstChip.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const focusRing = await page.locator(".map-active-filters").evaluate((row) => {
    const chip = row.querySelector<HTMLElement>(".map-filter-chip");
    if (!chip) return null;

    const rowRect = row.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    const style = getComputedStyle(chip);
    const inset =
      Number.parseFloat(style.outlineWidth) +
      Number.parseFloat(style.outlineOffset);

    return {
      outlineStyle: style.outlineStyle,
      ringTop: chipRect.top - inset,
      ringRight: chipRect.right + inset,
      ringBottom: chipRect.bottom + inset,
      ringLeft: chipRect.left - inset,
      rowTop: rowRect.top,
      rowRight: rowRect.right,
      rowBottom: rowRect.bottom,
      rowLeft: rowRect.left,
    };
  });
  expect(focusRing).not.toBeNull();
  expect(focusRing!.outlineStyle).not.toBe("none");
  expect(focusRing!.ringTop).toBeGreaterThanOrEqual(focusRing!.rowTop);
  expect(focusRing!.ringRight).toBeLessThanOrEqual(focusRing!.rowRight);
  expect(focusRing!.ringBottom).toBeLessThanOrEqual(focusRing!.rowBottom);
  expect(focusRing!.ringLeft).toBeGreaterThanOrEqual(focusRing!.rowLeft);
  await expectNoHorizontalOverflow(page);
});

test("keeps northern and southern edge callouts inside the chart frame", async ({
  page,
}) => {
  await page.goto("/");
  const extremeIds = await page.locator(".map-island-pin").evaluateAll((pins) =>
    pins.reduce(
      (extremes, pin) => {
        const y = Number((pin as SVGGElement).dataset.chartY);
        const id = pin.getAttribute("data-island-id");
        return {
          north: y < extremes.north.y ? { id, y } : extremes.north,
          south: y > extremes.south.y ? { id, y } : extremes.south,
        };
      },
      {
        north: { id: null as string | null, y: Number.POSITIVE_INFINITY },
        south: { id: null as string | null, y: Number.NEGATIVE_INFINITY },
      },
    ),
  );

  const frame = await page.locator(".maldives-map").evaluate((svg) => {
    const matrix = (svg as SVGSVGElement).getScreenCTM();
    return matrix
      ? {
          x: matrix.e,
          y: matrix.f,
          width: matrix.a * 780,
          height: matrix.d * 680,
        }
      : null;
  });
  expect(frame).not.toBeNull();

  for (const extreme of [extremeIds.north, extremeIds.south]) {
    const pin = page.locator(
      `.map-island-pin[data-island-id="${extreme.id}"]`,
    );
    await pin.focus();
    await page.keyboard.press("Enter");

    const callout = await page.locator(".map-selected-callout").boundingBox();
    expect(callout).not.toBeNull();
    expect(callout!.x).toBeGreaterThanOrEqual(frame!.x);
    expect(callout!.y).toBeGreaterThanOrEqual(frame!.y);
    expect(callout!.x + callout!.width).toBeLessThanOrEqual(
      frame!.x + frame!.width,
    );
    expect(callout!.y + callout!.height).toBeLessThanOrEqual(
      frame!.y + frame!.height,
    );
  }
});

test("keeps mobile edge island annotations compact and controls usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(
    page.locator(".map-ocean-label.is-serif").first(),
  ).toBeHidden();
  await expect(
    page.locator(".map-transfer-range-label").first(),
  ).toBeHidden();

  const pin = page.locator(".map-island-pin").first();
  await pin.focus();
  await page.keyboard.press("Enter");

  await expect(
    page.locator(".map-selected-callout-name"),
  ).toHaveCSS("max-width", "92px");
  await expect(page.locator(".map-footer-hint")).toHaveText(
    "满 2 座即可并排对比",
  );
  await expect(page.locator(".map-footer-hint")).toBeVisible();
  await expect(page.locator(".map-island-pin")).toHaveCount(36);
  await expectNoHorizontalOverflow(page);
});

test("filters, favorites, compares, and restores from a shared state", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(
    page.getByRole("img", { name: /马尔代夫度假岛分布图/ }),
  ).toBeVisible();

  await page.getByPlaceholder("岛名、酒店或环礁").fill("Kaafu");
  const matchedRows = page.locator(".browser-row.browser-matched");
  await expect(matchedRows.first()).toBeVisible();

  await matchedRows
    .first()
    .getByRole("button", { name: /^查看 .+ 详情$/ })
    .click();
  await page.getByRole("button", { name: "加入心仪收藏" }).click();
  await page.getByRole("button", { name: "关闭岛屿详情" }).click();
  await matchedRows
    .nth(1)
    .getByRole("button", { name: /^查看 .+ 详情$/ })
    .click();
  await page.getByRole("button", { name: "加入心仪收藏" }).click();
  await page.getByRole("button", { name: "关闭岛屿详情" }).click();

  await expect(page.locator(".compare-tray")).toContainText("心仪收藏");
  await expect(page.locator(".compare-tray")).toContainText("2/5");
  await page.getByRole("button", { name: "并排比较" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".compare-overlay")).toHaveCSS(
    "backdrop-filter",
    "none",
  );
  await expect(page.getByRole("dialog")).toContainText(
    "第一列固定可见；预算为旺季 2 名成人、5 天 4 晚参考区间。",
  );
  await page.getByRole("button", { name: "关闭比较" }).click();

  await page.reload();
  await expect(page.locator(".compare-tray")).toContainText("2/5");
  await expect(page).toHaveURL(/favorites=/);
  await expectNoHorizontalOverflow(page);
  await expectMapFitsViewport(page);
  await expectReadableMapChart(page);
});

test("keeps the map and filter drawer usable at medium width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");

  await page.getByRole("button", { name: "打开筛选" }).click();
  await expect(
    page.getByRole("button", { name: "关闭筛选" }).first(),
  ).toBeVisible();
  await page.getByPlaceholder("岛名、酒店或环礁").fill("Kaafu");
  await page.getByRole("button", { name: "关闭筛选" }).first().click();

  await expect(
    page.getByRole("img", { name: /马尔代夫度假岛分布图/ }),
  ).toBeVisible();
  await expect(page.locator(".right-rail")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectMapFitsViewport(page);
});

test("uses segmented map and list views plus a detail sheet on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(page.getByRole("tab", { name: "海图探索" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("tab", { name: "岛屿列表" }).click();
  await expect(page.locator(".mobile-browser-pane")).toBeVisible();

  const firstMatchedRow = page
    .locator(".mobile-browser-pane .browser-row.browser-matched")
    .first();
  await expect(firstMatchedRow).toBeVisible();
  await firstMatchedRow
    .getByRole("button", { name: /^查看 .+ 详情$/ })
    .click();
  await expect(
    page.getByRole("button", { name: "关闭岛屿详情" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "加入心仪收藏" }).click();
  await page.getByRole("button", { name: "关闭岛屿详情" }).click();

  await page.getByRole("tab", { name: "海图探索" }).click();
  await expect(page.locator(".map-view-pane")).toBeVisible();
  await expect(page.locator(".map-footer-hint")).toBeVisible();
  await expect(page.locator(".compare-tray")).toContainText("1/5");
  await expectNoHorizontalOverflow(page);
  await expectMapFitsViewport(page);
});

test("keeps excluded islands collapsed on mobile and visible on desktop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?q=Kaafu");

  const desktopExcluded = page.locator(
    ".right-rail .browser-row.browser-excluded",
  );
  await expect(desktopExcluded.first()).toBeVisible();
  expect(await desktopExcluded.count()).toBeGreaterThan(0);
  await expect(
    page.getByRole("button", { name: /展开 \d+ 座排除项/ }),
  ).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?q=Kaafu");
  await page.getByRole("tab", { name: "岛屿列表" }).click();

  const excludedTotal = Number(
    await page
      .locator(".mobile-browser-pane .browser-count.is-excluded strong")
      .textContent(),
  );
  expect(excludedTotal).toBeGreaterThan(0);

  const mobileExcluded = page.locator(
    ".mobile-browser-pane .browser-row.browser-excluded",
  );
  await expect(mobileExcluded).toHaveCount(0);

  await page
    .getByRole("button", {
      name: `展开 ${excludedTotal} 座排除项`,
    })
    .click();
  await expect(mobileExcluded).toHaveCount(excludedTotal);
  await expect(mobileExcluded.first()).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("keeps every map pin and the empty recovery card unobstructed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?q=zzzzzz");

  const map = page.locator(".maldives-map");
  const recovery = page.locator(".center-column > .empty-recovery");
  await expect(map.locator(".map-island-pin")).toHaveCount(36);
  await expect(recovery).toBeVisible();

  const placement = await page.evaluate(() => {
    const center = document
      .querySelector(".center-column")
      ?.getBoundingClientRect();
    const card = document
      .querySelector(".center-column > .empty-recovery")
      ?.getBoundingClientRect();
    return center && card
      ? {
          centerX: center.left + center.width / 2,
          recoveryCenterX: card.left + card.width / 2,
          bottomGap: center.bottom - card.bottom,
        }
      : null;
  });

  expect(placement).not.toBeNull();
  expect(Math.abs((placement?.centerX ?? 0) - (placement?.recoveryCenterX ?? 0))).toBeLessThanOrEqual(1);
  expect(placement?.bottomGap ?? 0).toBeGreaterThanOrEqual(54);
  expect(placement?.bottomGap ?? 0).toBeLessThanOrEqual(58);

  await map.locator(".map-island-pin").first().click();
  await expect(page.locator(".map-route")).toHaveCount(1);
  await expect(page.locator(".right-rail.is-detail")).toBeVisible();
  await expect(page.locator(".map-selection-overlay")).not.toBeVisible();
  await expect(recovery).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("freezes the selected radar under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".map-island-pin").first().click();
  const radarPulse = page.locator(
    ".map-selected-radar .is-inner.map-radar-pulse",
  );
  await expect(radarPulse).toHaveCount(1);
  await expect(radarPulse).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(radarPulse).toHaveCSS("opacity", "0.65");
});

test("keeps the scored comparison matrix horizontally scrollable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?prefs=snorkel&favorites=bandos,villa-nautica");
  await page.getByRole("button", { name: "并排比较" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("row", { name: /匹配率/ }),
  ).toBeVisible();

  const dimensions = await page.locator(".compare-scroll").evaluate((node) => ({
    clientWidth: node.clientWidth,
    scrollWidth: node.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeGreaterThan(dimensions.clientWidth);
  await expect(page.locator(".compare-table th").first()).toHaveCSS(
    "position",
    "sticky",
  );
  await expectNoHorizontalOverflow(page);
});
