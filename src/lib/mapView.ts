import {
  chartFrame,
  type ChartPoint,
} from "../data/mapChart";
import {
  type MatchResult,
  type TransferMode,
} from "../data/types";

const latitudeAnchors: ReadonlyArray<readonly [number, number]> = [
  [-0.69, 656],
  [1.82, 562],
  [2.88, 484],
  [3.48, 366],
  [4.19, 314],
  [4.98, 224],
  [5.69, 158],
  [6.88, 50],
];

const MLE = { lng: 73.499, lat: 4.192 } as const;
const MIN_MARKER_DISTANCE = 13;
const MARKER_DISTANCE_EPSILON = 1e-9;
const MAX_COLLISION_PASSES = 100;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const TWO_PI = Math.PI * 2;
const FALLBACK_RADIAL_STEP = 1;
const FALLBACK_TARGET_ARC = 5;
const FALLBACK_MIN_ANGLE_STEPS = 72;

function interpolateLatitude(lat: number) {
  if (lat <= latitudeAnchors[0][0]) {
    return (
      latitudeAnchors[0][1] +
      (lat - latitudeAnchors[0][0]) *
        ((latitudeAnchors[1][1] - latitudeAnchors[0][1]) /
          (latitudeAnchors[1][0] - latitudeAnchors[0][0]))
    );
  }

  for (let index = 1; index < latitudeAnchors.length; index += 1) {
    const [upperLat, upperY] = latitudeAnchors[index];
    if (lat > upperLat) continue;

    const [lowerLat, lowerY] = latitudeAnchors[index - 1];
    const progress = (lat - lowerLat) / (upperLat - lowerLat);
    return lowerY + (upperY - lowerY) * progress;
  }

  const beforeLast = latitudeAnchors[latitudeAnchors.length - 2];
  const [lastLat, lastY] = latitudeAnchors[latitudeAnchors.length - 1];
  return (
    lastY +
    (lat - lastLat) *
      ((lastY - beforeLast[1]) / (lastLat - beforeLast[0]))
  );
}

export function projectIslandToChart(
  lng: number,
  lat: number,
): ChartPoint {
  if (lng === MLE.lng && lat === MLE.lat) {
    return { ...chartFrame.airport };
  }

  return {
    x: 422 + (lng - MLE.lng) * 135,
    y: interpolateLatitude(lat),
  };
}

export function transferGlyph(
  mode: TransferMode,
): "circle" | "diamond" | "triangle" {
  if (mode === "seaplane") return "diamond";
  if (mode === "domestic-flight-plus-speedboat") return "triangle";
  return "circle";
}

export const mapViewOverrides: Readonly<Record<string, ChartPoint>> =
  Object.freeze({});

function isSeparated(point: ChartPoint, fixedPoints: ChartPoint[]) {
  return fixedPoints.every(
    (fixed) =>
      Math.hypot(point.x - fixed.x, point.y - fixed.y) >=
      MIN_MARKER_DISTANCE,
  );
}

function findFallbackPoint(
  origin: ChartPoint,
  fixedPoints: ChartPoint[],
  seedAngle: number,
): ChartPoint | null {
  const maximumDistance = fixedPoints.reduce(
    (maximum, fixed) =>
      Math.max(
        maximum,
        Math.hypot(fixed.x - origin.x, fixed.y - origin.y),
      ),
    0,
  );
  const guaranteedRadius =
    maximumDistance + MIN_MARKER_DISTANCE + MARKER_DISTANCE_EPSILON;

  for (
    let radius = 0;
    radius <= guaranteedRadius;
    radius += FALLBACK_RADIAL_STEP
  ) {
    const angleSteps = Math.max(
      FALLBACK_MIN_ANGLE_STEPS,
      Math.ceil((TWO_PI * radius) / FALLBACK_TARGET_ARC),
    );

    for (let step = 0; step < angleSteps; step += 1) {
      const angle = seedAngle + (step / angleSteps) * TWO_PI;
      const candidate = {
        x: origin.x + Math.cos(angle) * radius,
        y: origin.y + Math.sin(angle) * radius,
      };
      if (isSeparated(candidate, fixedPoints)) {
        return candidate;
      }
    }
  }

  const guaranteedCandidate = {
    x: origin.x + Math.cos(seedAngle) * guaranteedRadius,
    y: origin.y + Math.sin(seedAngle) * guaranteedRadius,
  };
  return isSeparated(guaranteedCandidate, fixedPoints)
    ? guaranteedCandidate
    : null;
}

export function resolveMarkerPoints(
  results: MatchResult[],
  overrides: Readonly<Record<string, ChartPoint>> = mapViewOverrides,
): Record<string, ChartPoint> {
  const points = new Map<string, ChartPoint>();
  const originalIndices = new Map<string, number>();

  results.forEach((result, index) => {
    const { id } = result.island;
    const projected = projectIslandToChart(
      result.island.coordinates.lng,
      result.island.coordinates.lat,
    );
    const override = overrides[id];
    points.set(id, override ? { ...override } : projected);
    originalIndices.set(id, index);
  });

  const ids = [...points.keys()].sort((left, right) =>
    left.localeCompare(right),
  );

  for (let movingIndex = 1; movingIndex < ids.length; movingIndex += 1) {
    const movingId = ids[movingIndex];
    let settled = false;

    for (let pass = 0; pass < MAX_COLLISION_PASSES; pass += 1) {
      let moved = false;

      for (let fixedIndex = 0; fixedIndex < movingIndex; fixedIndex += 1) {
        const fixed = points.get(ids[fixedIndex])!;
        const moving = points.get(movingId)!;
        const deltaX = moving.x - fixed.x;
        const deltaY = moving.y - fixed.y;
        const distance = Math.hypot(deltaX, deltaY);
        if (distance >= MIN_MARKER_DISTANCE) continue;

        const angle =
          distance === 0
            ? (originalIndices.get(movingId)! + 1) * GOLDEN_ANGLE
            : Math.atan2(deltaY, deltaX);
        const resolvedDistance =
          MIN_MARKER_DISTANCE + MARKER_DISTANCE_EPSILON;

        points.set(movingId, {
          x: fixed.x + Math.cos(angle) * resolvedDistance,
          y: fixed.y + Math.sin(angle) * resolvedDistance,
        });
        moved = true;
      }

      if (!moved) {
        settled = true;
        break;
      }
    }

    if (!settled) {
      const fixedPoints = ids
        .slice(0, movingIndex)
        .map((id) => points.get(id)!);
      const fallback = findFallbackPoint(
        points.get(movingId)!,
        fixedPoints,
        (originalIndices.get(movingId)! + 1) * GOLDEN_ANGLE,
      );
      if (fallback) {
        points.set(movingId, fallback);
        settled = true;
      }
    }

    if (!settled) {
      throw new Error(
        `Unable to resolve collisions for ${movingId} after ${MAX_COLLISION_PASSES} passes`,
      );
    }
  }

  return Object.fromEntries(points);
}

export function clampMapZoom(value: number): number {
  return Math.min(1.8, Math.max(1, value));
}

export interface MapPan {
  x: number;
  y: number;
}

export const DEFAULT_MAP_PAN: MapPan = Object.freeze({ x: 0, y: 0 });

export function clampMapPan(pan: MapPan, zoom: number): MapPan {
  const clampedZoom = clampMapZoom(zoom);
  const maximumX = (chartFrame.width * (clampedZoom - 1)) / 2;
  const maximumY = (chartFrame.height * (clampedZoom - 1)) / 2;
  const clampAxis = (value: number, maximum: number) =>
    Math.round(
      Math.min(maximum, Math.max(-maximum, value)) * 1000,
    ) / 1000;

  return {
    x: clampAxis(pan.x, maximumX),
    y: clampAxis(pan.y, maximumY),
  };
}

export function mapZoomTransform(
  zoom: number,
  pan: MapPan = DEFAULT_MAP_PAN,
): string {
  const clampedZoom = clampMapZoom(zoom);
  const clampedPan = clampMapPan(pan, clampedZoom);
  const centerX = chartFrame.width / 2;
  const centerY = chartFrame.height / 2;
  return `translate(${centerX + clampedPan.x} ${
    centerY + clampedPan.y
  }) scale(${clampedZoom}) translate(${-centerX} ${-centerY})`;
}
