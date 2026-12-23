import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("filter, shortlist, compare, and restore from a shared state", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("img", { name: /马尔代夫度假岛分布图/ }),
  ).toBeVisible();

  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await page.getByPlaceholder("搜索岛屿、酒店、环礁").fill("Kaafu");
  await page.getByRole("button", { name: "关闭筛选" }).first().click();
  await page.getByRole("button", { name: "列表", exact: true }).click();

  const matchedRows = page.locator(".result-row:not(.excluded)");
  await expect(matchedRows.first()).toBeVisible();

  await matchedRows.first().click();
  await page.getByRole("button", { name: "加入候选" }).click();
  await page.getByRole("button", { name: "关闭岛屿详情" }).click();
  await matchedRows.nth(1).click();
  await page.getByRole("button", { name: "加入候选" }).click();
  await page.getByRole("button", { name: "关闭岛屿详情" }).click();

  await expect(page.locator(".compare-tray")).toContainText("候选 2/5");
  await page.getByRole("button", { name: "并排比较" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("把差异放在同一张表里");
  await page.getByRole("button", { name: "关闭比较" }).click();

  await page.reload();
  await expect(page.locator(".compare-tray")).toContainText("候选 2/5");
  await expect(page).toHaveURL(/list=/);
});

test("keeps the full Maldives map visible on a narrow screen", async ({
  page,
}) => {
  await page.goto("/");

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
            y: matrix.d * 560 + matrix.f,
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
});
