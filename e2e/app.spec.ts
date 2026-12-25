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
            x: matrix.a * 960 + matrix.e,
            y: matrix.d * 580 + matrix.f,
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
    const chart = document.querySelector(".atoll-shape");

    if (!svg || !chart) return 0;

    return (
      chart.getBoundingClientRect().width /
      svg.getBoundingClientRect().width
    );
  });

  expect(widthRatio).toBeGreaterThanOrEqual(0.32);
}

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

  await matchedRows.first().click();
  await page.getByRole("button", { name: "加入心仪收藏" }).click();
  await page.getByRole("button", { name: "关闭岛屿详情" }).click();
  await matchedRows.nth(1).click();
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
  await firstMatchedRow.click();
  await expect(
    page.getByRole("button", { name: "关闭岛屿详情" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "加入心仪收藏" }).click();
  await page.getByRole("button", { name: "关闭岛屿详情" }).click();

  await page.getByRole("tab", { name: "海图探索" }).click();
  await expect(page.locator(".map-view-pane")).toBeVisible();
  await expect(page.locator(".compare-tray")).toContainText("1/5");
  await expectNoHorizontalOverflow(page);
  await expectMapFitsViewport(page);
});
