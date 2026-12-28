import { expect, test } from "@playwright/test";

test("uses the stitch palette for excluded and selected map elements", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?budget=12000");

  await expect(
    page.locator(".map-island-pin.is-excluded .map-pin-shape").first(),
  ).toBeVisible();
  await page
    .locator(".map-island-pin.is-matched")
    .first()
    .press("Enter");

  const palette = await page.evaluate(() => {
    const readStyle = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) {
        throw new Error(`Missing palette target: ${selector}`);
      }
      return getComputedStyle(element);
    };

    const excludedMarker = readStyle(
      ".map-island-pin.is-excluded .map-pin-shape",
    );
    const calloutText = readStyle(".map-selected-callout text");

    return {
      footerSwatch: readStyle(".map-footer-swatch.is-excluded")
        .backgroundColor,
      excludedFill: excludedMarker.fill,
      excludedStroke: excludedMarker.stroke,
      excludedStrokeOpacity: excludedMarker.strokeOpacity,
      selectedCalloutText: calloutText.fill,
    };
  });

  expect(palette).toEqual({
    footerSwatch: "rgb(93, 114, 128)",
    excludedFill: "rgb(93, 114, 128)",
    excludedStroke: "rgb(200, 220, 230)",
    excludedStrokeOpacity: "0.35",
    selectedCalloutText: "rgb(30, 22, 5)",
  });
});

test("matches the accepted stitch desktop map baseline", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator(".map-panel")).toHaveScreenshot(
    "map-panel-desktop.png",
    { animations: "disabled", maxDiffPixelRatio: 0.01 },
  );
});
