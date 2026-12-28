import { expect, test } from "@playwright/test";

test("matches the accepted stitch desktop map baseline", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator(".map-panel")).toHaveScreenshot(
    "map-panel-desktop.png",
    { animations: "disabled", maxDiffPixelRatio: 0.01 },
  );
});
