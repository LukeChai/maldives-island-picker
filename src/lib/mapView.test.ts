import { describe, expect, it } from "vitest";
import { islands } from "../data/islands";
import { createDefaultFilters, scoreIsland } from "./filter";
import {
  clampMapPan,
  clampMapZoom,
  mapZoomTransform,
  projectIslandToChart,
  resolveMarkerPoints,
} from "./mapView";

describe("projectIslandToChart", () => {
  it("uses the Stitch MLE chart anchor", () => {
    expect(projectIslandToChart(73.499, 4.192)).toEqual({
      x: expect.closeTo(422, 3),
      y: expect.closeTo(314, 3),
    });
  });

  it("keeps the Maldives chain inside the 780 x 680 frame", () => {
    expect(projectIslandToChart(73.16, 6.88).y).toBeLessThan(90);
    expect(projectIslandToChart(73.15, -0.69).y).toBeGreaterThan(620);
    expect(projectIslandToChart(72.8, 4.2).x).toBeGreaterThan(280);
    expect(projectIslandToChart(73.5, 4.2).x).toBeLessThan(470);
  });
});

describe("resolveMarkerPoints", () => {
  it("keeps all 36 pins at least 13 chart units apart", () => {
    const results = islands.map((island) =>
      scoreIsland(island, createDefaultFilters(80000)),
    );
    const points = Object.values(resolveMarkerPoints(results));

    expect(points).toHaveLength(36);
    for (let left = 0; left < points.length; left += 1) {
      for (let right = left + 1; right < points.length; right += 1) {
        const distance = Math.hypot(
          points[left].x - points[right].x,
          points[left].y - points[right].y,
        );
        expect(distance).toBeGreaterThanOrEqual(13);
      }
    }
  });
});

describe("map controls", () => {
  it("clamps zoom to the reference range", () => {
    expect(clampMapZoom(0.4)).toBe(1);
    expect(clampMapZoom(3)).toBe(1.8);
  });

  it("uses one centered transform for every zoom level", () => {
    expect(mapZoomTransform(1)).toBe(
      "translate(390 340) scale(1) translate(-390 -340)",
    );
  });

  it("clamps pan to the visible chart edges", () => {
    expect(clampMapPan({ x: 200, y: -200 }, 1.2)).toEqual({
      x: 78,
      y: -68,
    });
    expect(mapZoomTransform(1.2, { x: 78, y: -68 })).toBe(
      "translate(468 272) scale(1.2) translate(-390 -340)",
    );
  });
});
