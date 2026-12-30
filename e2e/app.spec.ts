import { expect, test, type Locator, type Page } from "@playwright/test";

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

async function expectNoHorizontalOverflowWithin(locator: Locator) {
  const overflow = await locator.evaluate(
    (element) => element.scrollWidth - element.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

async function expectReducedTransitions(
  page: Page,
  selectors: string[],
) {
  const movingTransitions = await page.evaluate((targets) => {
    const toSeconds = (duration: string) =>
      duration.trim().endsWith("ms")
        ? Number.parseFloat(duration) / 1000
        : Number.parseFloat(duration);

    return targets.flatMap((selector) =>
      Array.from(document.querySelectorAll<HTMLElement>(selector)).flatMap(
        (element) => {
          const style = getComputedStyle(element);
          const durations = style.transitionDuration
            .split(",")
            .map(toSeconds);
          return durations.some((duration) => duration > 0.01)
            ? [`${selector}: ${style.transitionDuration}`]
            : [];
        },
      ),
    );
  }, selectors);

  expect(movingTransitions).toEqual([]);
}

async function findBlankMapPoint(page: Page) {
  return page.locator(".map-stage").evaluate((stage) => {
    const bounds = stage.getBoundingClientRect();
    const candidates: Array<{
      x: number;
      y: number;
      distance: number;
    }> = [];

    for (let xRatio = 0.15; xRatio <= 0.85; xRatio += 0.05) {
      for (let yRatio = 0.15; yRatio <= 0.85; yRatio += 0.05) {
        const x = bounds.left + bounds.width * xRatio;
        const y = bounds.top + bounds.height * yRatio;
        const target = document.elementFromPoint(x, y);
        if (
          target?.closest(".maldives-map") &&
          !target.closest(".map-island-pin")
        ) {
          candidates.push({
            x,
            y,
            distance: Math.hypot(
              x - (bounds.left + bounds.width / 2),
              y - (bounds.top + bounds.height / 2),
            ),
          });
        }
      }
    }

    candidates.sort((left, right) => left.distance - right.distance);
    return candidates[0] ?? null;
  });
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
  await expect(page.locator(".mobile-view-bar")).toBeHidden();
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

  const blankPoint = await findBlankMapPoint(page);
  expect(blankPoint).not.toBeNull();
  await page.mouse.move(blankPoint!.x, blankPoint!.y);
  await page.mouse.down();
  await page.mouse.move(
    blankPoint!.x - 120,
    blankPoint!.y - 100,
    { steps: 4 },
  );
  await page.mouse.up();
  await expect(chart).not.toHaveAttribute("transform", zoomed!);
  const panned = await chart.getAttribute("transform");
  expect(panned).toMatch(
    /^translate\(-?\d+(?:\.\d+)? -?\d+(?:\.\d+)?\) scale\(1\.2\) translate\(-390 -340\)$/,
  );
  await expect(pin).toHaveAttribute("transform", pinTransform!);
  await expect(page.locator(".map-route")).toHaveAttribute("d", routePath!);

  await page.keyboard.press("Escape");
  await expect(page.locator(".right-rail.is-detail")).toBeHidden();
  await page.getByRole("button", { name: "收起岛屿栏" }).click();
  await expect(page.locator(".right-rail")).toBeHidden();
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

  await page.getByRole("button", { name: "打开筛选" }).click();
  await page.getByPlaceholder("岛名、酒店或环礁").fill("Kaafu");
  await page.getByRole("button", { name: "关闭筛选" }).first().click();
  await expect(
    page.getByRole("button", { name: "打开筛选" }),
  ).toBeFocused();

  const matchedRows = page.locator(
    ".right-rail .browser-row.browser-matched",
  );
  await expect(matchedRows.first()).toBeVisible();

  await matchedRows
    .first()
    .getByRole("button", { name: /^查看 .+ 详情$/ })
    .click();
  await page
    .getByRole("button", { name: "加入心仪收藏", exact: true })
    .click();
  await page.getByRole("button", { name: "关闭岛屿详情" }).click();
  await matchedRows
    .nth(1)
    .getByRole("button", { name: /^查看 .+ 详情$/ })
    .click();
  await page
    .getByRole("button", { name: "加入心仪收藏", exact: true })
    .click();
  await page.getByRole("button", { name: "关闭岛屿详情" }).click();

  await expect(page.locator(".favorite-dock")).toContainText("心仪收藏");
  await expect(page.locator(".favorite-dock")).toContainText("2 / 5");
  const dockToggle = page.locator(".favorite-dock__toggle");
  if ((await dockToggle.getAttribute("aria-expanded")) === "false") {
    await page
      .getByRole("button", { name: "展开心仪收藏，当前 2 座" })
      .click();
  }
  await page.getByRole("button", { name: "并排比较" }).click();
  const dialog = page.getByRole("dialog", {
    name: "心仪岛屿并排对比",
  });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".compare-table")).toBeVisible();
  await expect(dialog.locator(".compare-table th").first()).toHaveCSS(
    "position",
    "sticky",
  );
  await expect(dialog.locator(".compare-mobile-card")).toHaveCount(0);
  await expect(page.locator(".compare-overlay")).toHaveCSS(
    "backdrop-filter",
    "none",
  );
  await expect(dialog).toContainText(
    "第一列已冻结；预算按旺季 2 名成人、5 天 4 晚参考区间估算。",
  );
  await page
    .getByRole("button", { name: "关闭并排对比弹窗" })
    .click();

  await page.reload();
  await expect(page.locator(".favorite-dock")).toContainText("2 / 5");
  await expect(page).toHaveURL(/favorites=/);
  await expectNoHorizontalOverflow(page);
  await expectMapFitsViewport(page);
  await expectReadableMapChart(page);
});

test("keeps the map and filter drawer usable at tablet width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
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
  await expect(page.locator(".mobile-view-switch")).toBeVisible();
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
  await expect(page.locator(".favorite-dock")).toContainText("1 / 5");
  await expect(
    page.getByRole("button", {
      name: "展开心仪收藏，当前 1 座",
    }),
  ).toBeVisible();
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
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(
    "/?prefs=snorkel&favorites=standard-huruvalhi,oblu-xperience-ailafushi",
  );

  await page
    .getByRole("button", { name: "收起心仪收藏，当前 2 座" })
    .click();
  await page.getByRole("button", { name: "打开筛选" }).click();
  await expectReducedTransitions(page, [
    ".filter-drawer",
    ".mobile-view-switch button",
    ".filter-chip",
    ".map-icon-button",
    ".icon-button",
  ]);
  await page.getByRole("button", { name: "关闭筛选" }).first().click();

  await page
    .getByRole("button", { name: "展开心仪收藏，当前 2 座" })
    .click();
  await page.getByRole("button", { name: "并排比较" }).click();
  await expectReducedTransitions(page, [
    ".compare-close",
    ".compare-mobile-diff-switch > span",
  ]);
  await page
    .getByRole("button", { name: "关闭并排对比弹窗" })
    .click();

  await page.locator(".map-island-pin").first().click();
  const radarPulse = page.locator(
    ".map-selected-radar .is-inner.map-radar-pulse",
  );
  await expect(radarPulse).toHaveCount(1);
  await expect(radarPulse).toHaveCSS("animation-name", "none");
  await expect(radarPulse).toHaveCSS("opacity", "0.65");
});

test("lays out mobile comparison as vertical cards and restores focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?prefs=snorkel&favorites=bandos,villa-nautica");
  const compareTrigger = page.getByRole("button", {
    name: "并排比较",
  });
  await compareTrigger.click();

  const dialog = page.getByRole("dialog", {
    name: "心仪岛屿并排对比",
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(
    "预算按旺季 2 名成人、5 天 4 晚参考区间估算；各维度按当前收藏实时整理。",
  );
  await expect(dialog.locator(".compare-table")).toHaveCount(0);
  await expect(dialog.locator(".compare-mobile-card").first()).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectNoHorizontalOverflowWithin(page.locator(".compare-scroll"));

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(compareTrigger).toBeFocused();

  await compareTrigger.click();
  const reopenedDialog = page.getByRole("dialog", {
    name: "心仪岛屿并排对比",
  });
  const differenceSwitch = reopenedDialog.getByRole("switch", {
    name: "仅看差异",
  });
  await expect(differenceSwitch).toHaveAttribute("aria-checked", "false");
  await differenceSwitch.click();
  await expect(differenceSwitch).toHaveAttribute("aria-checked", "true");
  await expect(reopenedDialog).toBeVisible();
});

test("traps keyboard focus inside the compare dialog", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?prefs=snorkel&favorites=bandos,villa-nautica");
  const compareTrigger = page.getByRole("button", { name: "并排比较" });
  await compareTrigger.click();

  const dialog = page.getByRole("dialog", {
    name: "心仪岛屿并排对比",
  });
  await expect(dialog).toBeVisible();
  const closeButton = dialog.getByRole("button", {
    name: "关闭并排对比弹窗",
  });
  const clearButton = dialog.getByRole("button", { name: "清空收藏" });
  await expect(closeButton).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(clearButton).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(closeButton).toBeFocused();

  const focusInsideDialog = () =>
    dialog.evaluate((element) => element.contains(document.activeElement));
  const focusableCount = await dialog
    .locator(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    .count();
  expect(focusableCount).toBeGreaterThan(1);

  for (let step = 0; step < focusableCount + 1; step += 1) {
    await page.keyboard.press("Tab");
    expect(await focusInsideDialog()).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(compareTrigger).toBeFocused();
});

test("moves focus into the mobile filter drawer and contains it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const filterTrigger = page.getByRole("button", { name: "打开筛选" });
  await filterTrigger.click();

  const drawer = page.getByRole("dialog", { name: "筛选条件" });
  await expect(drawer).toBeVisible();
  const closeButton = drawer.getByRole("button", { name: "关闭筛选" });
  await expect(closeButton).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  expect(
    await drawer.evaluate((element) =>
      element.contains(document.activeElement),
    ),
  ).toBe(true);

  await page.keyboard.press("Tab");
  await expect(closeButton).toBeFocused();

  const focusableCount = await drawer
    .locator(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    .count();
  expect(focusableCount).toBeGreaterThan(1);
  for (let step = 0; step < focusableCount + 1; step += 1) {
    await page.keyboard.press("Tab");
    expect(
      await drawer.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(filterTrigger).toBeFocused();
});

test("moves focus into the mobile detail sheet and restores it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("tab", { name: "岛屿列表" }).click();

  const detailTrigger = page
    .locator(".mobile-browser-pane .browser-row.browser-matched")
    .first()
    .getByRole("button", { name: /^查看 .+ 详情$/ });
  await detailTrigger.click();

  const detail = page.getByRole("dialog", { name: "岛屿详情" });
  await expect(detail).toBeVisible();
  const closeButton = detail.getByRole("button", {
    name: "关闭岛屿详情",
  });
  await expect(closeButton).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  expect(
    await detail.evaluate((element) =>
      element.contains(document.activeElement),
    ),
  ).toBe(true);

  await page.keyboard.press("Tab");
  await expect(closeButton).toBeFocused();

  const focusableCount = await detail
    .locator(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    .count();
  expect(focusableCount).toBeGreaterThan(1);
  for (let step = 0; step < focusableCount + 1; step += 1) {
    await page.keyboard.press("Tab");
    expect(
      await detail.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(detail).toBeHidden();
  await expect(detailTrigger).toBeFocused();
});

test("keeps mobile overlays usable at 320x568", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/?favorites=bandos,villa-nautica");

  const collapseFavorites = page.getByRole("button", {
    name: /收起心仪收藏/,
  });
  if (await collapseFavorites.isVisible()) {
    await collapseFavorites.click();
  }
  await page.getByRole("button", { name: "打开筛选" }).click();
  const drawer = page.getByRole("dialog", { name: "筛选条件" });
  await expect(drawer).toBeVisible();
  await expect
    .poll(async () => (await drawer.boundingBox())?.x ?? -1)
    .toBeGreaterThanOrEqual(0);
  const drawerBox = await drawer.boundingBox();
  expect(drawerBox).not.toBeNull();
  expect(drawerBox!.x).toBeGreaterThanOrEqual(0);
  expect(drawerBox!.x + drawerBox!.width).toBeLessThanOrEqual(321);
  expect(drawerBox!.y).toBeGreaterThanOrEqual(0);
  expect(drawerBox!.y + drawerBox!.height).toBeLessThanOrEqual(568);
  const applyBox = await drawer
    .locator(".filter-apply")
    .boundingBox();
  expect(applyBox).not.toBeNull();
  expect(applyBox!.y + applyBox!.height).toBeLessThanOrEqual(568);
  await expectNoHorizontalOverflow(page);
  await expectNoHorizontalOverflowWithin(drawer);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();

  await page.getByRole("tab", { name: "岛屿列表" }).click();
  await page
    .locator(".mobile-browser-pane .browser-row.browser-matched")
    .first()
    .getByRole("button", { name: /^查看 .+ 详情$/ })
    .click();
  const detail = page.getByRole("dialog", { name: "岛屿详情" });
  await expect(detail).toBeVisible();
  const detailBox = await detail.boundingBox();
  expect(detailBox).not.toBeNull();
  expect(detailBox!.x).toBeGreaterThanOrEqual(0);
  expect(detailBox!.x + detailBox!.width).toBeLessThanOrEqual(321);
  expect(detailBox!.y + detailBox!.height).toBeLessThanOrEqual(568);
  await expectNoHorizontalOverflowWithin(detail);
  await expectNoHorizontalOverflow(page);
  await page.keyboard.press("Escape");
  await expect(detail).toBeHidden();

  const compareTrigger = page.getByRole("button", { name: "并排比较" });
  if (!(await compareTrigger.isVisible())) {
    await page
      .getByRole("button", { name: /展开心仪收藏/ })
      .click();
  }
  await compareTrigger.click();
  const compare = page.getByRole("dialog", {
    name: "心仪岛屿并排对比",
  });
  await expect(compare).toBeVisible();
  const compareBox = await compare.boundingBox();
  expect(compareBox).not.toBeNull();
  expect(compareBox!.x).toBeGreaterThanOrEqual(0);
  expect(compareBox!.x + compareBox!.width).toBeLessThanOrEqual(321);
  expect(compareBox!.y + compareBox!.height).toBeLessThanOrEqual(568);
  const compareClearBox = await compare
    .locator(".compare-clear")
    .boundingBox();
  expect(compareClearBox).not.toBeNull();
  expect(compareClearBox!.y + compareClearBox!.height).toBeLessThanOrEqual(
    568,
  );
  await expectNoHorizontalOverflowWithin(
    compare.locator(".compare-scroll"),
  );
  await expectNoHorizontalOverflow(page);
});

test("allows long island names to wrap without overflow at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(
    "/?favorites=standard-huruvalhi,oblu-xperience-ailafushi,conrad-rangali",
  );
  await page.getByRole("button", { name: "并排比较" }).click();

  const dialog = page.getByRole("dialog", {
    name: "心仪岛屿并排对比",
  });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".compare-table")).toHaveCount(0);
  await expect(dialog.locator(".compare-mobile-card")).toHaveCount(7);
  await expectNoHorizontalOverflow(page);
  await expectNoHorizontalOverflowWithin(page.locator(".compare-scroll"));

  const nameLayout = await page
    .locator(".compare-mobile-candidate-name")
    .evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        const parentRect = element.parentElement?.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          lineHeight: Number.parseFloat(style.lineHeight),
          height: rect.height,
          left: rect.left,
          right: rect.right,
          parentLeft: parentRect?.left ?? 0,
          parentRight: parentRect?.right ?? 0,
          scrollWidth: element.scrollWidth,
          clientWidth: element.clientWidth,
        };
      }),
    );

  expect(nameLayout.length).toBeGreaterThan(0);
  for (const metrics of nameLayout) {
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(metrics.left).toBeGreaterThanOrEqual(metrics.parentLeft - 1);
    expect(metrics.right).toBeLessThanOrEqual(metrics.parentRight + 1);
  }
  await expect(
    page.locator(".compare-mobile-candidate-name").first(),
  ).toHaveCSS("overflow-wrap", "anywhere");
  await expect(
    page.locator(".compare-mobile-candidate-name").first(),
  ).toHaveCSS("white-space", "normal");
});

test("keeps the mobile filter launcher clear of map footer at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");

  const footer = await page.locator(".map-footer").boundingBox();
  const filterDock = await page.locator(".filter-dock").boundingBox();
  const favoriteDock = await page.locator(".favorite-dock").boundingBox();

  expect(footer).not.toBeNull();
  expect(filterDock).not.toBeNull();
  expect(favoriteDock).not.toBeNull();
  expect(footer!.y + footer!.height).toBeLessThanOrEqual(filterDock!.y + 1);
  expect(filterDock!.y + filterDock!.height).toBeLessThanOrEqual(
    favoriteDock!.y + 1,
  );
});
