# Stitch 桌面主界面海图中栏 1:1 精细化还原实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 `src/components/MapPanel.tsx` 对应桌面端中栏海图按 Stitch
`node_147772409326466464` 做 1:1 精细化还原，同时保留 36 座真实岛屿、
筛选、收藏、选岛、详情联动、键盘访问和响应式能力。

**Architecture:** `App` 继续拥有筛选、收藏、选中和比较状态；`MapPanel`
只负责编排顶部控件、SVG 底图、岛屿标记层和底部图例四个专注单元。环礁
轮廓、等深线、标注引线和装饰纹理从 Stitch SVG 精确转录到静态图表数据；
36 个岛屿标记仍由真实 `MatchResult` 动态生成，并通过纯函数校准投影和
确定性避碰解决重叠。

**Tech Stack:** React 19、TypeScript、原生 SVG、现有 D3 Geo 数据、
Vitest、Testing Library、Playwright、集中式 CSS。

**Spec:** Stitch 项目 `11222138798038208954`，节点
`node_147772409326466464`，文件
`screens/desktop-main-chart/DesktopMainChart.html`。本次已下载到
`C:\Users\Luke\AppData\Local\Temp\stitch-design-sync\DesktopMainChart.html`。
基线截图：`C:\Users\Luke\AppData\Local\Temp\stitch-desktop-main-chart-1440.png`。
当前实现截图：
`C:\Users\Luke\AppData\Local\Temp\maldives-map-current-1440.png`。

## Global Constraints（全局约束）

只还原桌面主界面的中间海图区域。左侧筛选栏、右侧候选列表、顶部应用栏和
全局收藏 tray 不属于本次视觉重做范围；仅为海图顶部可移除筛选胶囊补齐
必要的数据和回调接线。

参考画布固定为 `viewBox="0 0 780 680"`，桌面最大显示尺寸为
`740 x 620`。以下值必须原样用于视觉骨架：

- 海洋背景：中心 `rgba(20,90,120,0.42)` 径向光，外围
  `#0a2745 -> #051527 -> #030d1a`。
- 网格：`#78b4d2`，透明度 `0.07`，线宽 `1`。
- 等深线：`#4ea4c9`，透明度 `0.11`，线宽 `0.9`。
- 环礁光晕：`#22d3ee 0.28 -> #0e7490 0.14 -> transparent`。
- 潟湖内部：`#041426 -> #072840 -> #0d5b73 -> #22d3ee`。
- 环礁边缘：`#38bdf8` 或 `#22d3ee`，透明度 `0.76-0.90`，
  线宽 `1.4-1.8`。
- 标注主文字：`#d7e9ee`，`11.5px/600`；说明文字 `#7e9dab`，
  `9.5px/400`。
- 匹配与选中：`#e8c07a`、`#f4d79a`、`#fff4d6`；选中文字
  `#1e1605`。
- 排除：`#5d7280`，描边 `#c8dce6`，透明度 `0.35`。
- 机场与路线：`#e8c07a`；机场中心 `(422,314)`。
- 快艇 `circle`、水飞 `diamond`、内飞 `triangle`；匹配岛使用
  Stitch 的金色泪滴形 marker。
- 选中 marker 使用 `36/24/14` 三重雷达环，最内圈执行
  `2s ease-out` 脉冲；`prefers-reduced-motion` 下静止并保持
  `0.65` 透明度。

参考 HTML 的文字写“36 座”，但实际 SVG 只绘制了 34 个 marker
（20 个排除 + 13 个普通匹配 + 1 个选中）。实现必须保留当前应用的全部
36 个真实结果。数量文案一律由 `results` 和 `favorites` 计算，不硬编码
参考稿的 `14 / 22`。

不得新增 Tailwind、地图 SDK、图表库或后端依赖。不得改动
`maldives-island-picker-state-v2`、`favorites=` URL 契约或岛屿事实数据。

## Review Focus

- 默认、零结果和全部排除状态下都必须保留 36 个可聚焦 marker，且任意
  两个 marker 的图表坐标距离不小于 `11px`；由 Task 1 的纯函数测试和
  Task 5 的组件测试共同锁定。
- `1024px` 宽度下顶部胶囊、筛选胶囊和缩放按钮不得相交，页面不得横向
  溢出；由 Task 6 的 Playwright 边界测试锁定。
- 选中岛靠近画布边缘时，金色标签必须完整落在地图面板内；连续缩放后
  marker 和路线的图表坐标不变，重置必须逐字恢复基准 transform；由
  Task 6 的边界与 zoom 测试锁定。
- 移除任一筛选胶囊后，URL、count、候选列表和 marker 状态同步，焦点
  移到同索引的下一枚胶囊或地图容器；由 Task 2 的纯函数测试和 Task 3、
  Task 6 的交互测试锁定。
- 参考稿装饰层不得进入可访问树，只有 36 个真实 marker、隐藏文字列表
  和可操作控件可被辅助技术访问；由 Task 4 的 Playwright 可访问性断言
  锁定。

---

### Task 1: 建立参考图表数据与纯投影层

**Files:**
- Create: `src/data/mapChart.ts`
- Create: `src/lib/mapView.ts`
- Create: `src/lib/mapView.test.ts`

**Interfaces:**

```ts
export interface ChartPoint {
  x: number;
  y: number;
}

export interface ChartAtoll {
  id: string;
  center: ChartPoint;
  halo: { rx: number; ry: number };
  reefPath: string;
  rimPath?: string;
  glow: boolean;
}

export interface ChartLabel {
  id: string;
  nameZh: string;
  nameEn: string;
  note: string;
  side: "left" | "right";
  anchor: ChartPoint;
  text: ChartPoint;
}

export interface ChartLeaderLine {
  id: string;
  from: ChartPoint;
  to: ChartPoint;
  bend: ChartPoint;
}

export interface ChartCompass {
  center: ChartPoint;
  radius: number;
  north: ChartPoint;
  starPath: string;
}

export const chartFrame: {
  width: 780;
  height: 680;
  maxWidth: 740;
  maxHeight: 620;
  airport: ChartPoint;
};

export function projectIslandToChart(
  lng: number,
  lat: number,
): ChartPoint;

export function transferGlyph(
  mode: "speedboat" | "seaplane" | "domestic-flight-plus-speedboat",
): "circle" | "diamond" | "triangle";

export const mapViewOverrides: Readonly<Record<string, ChartPoint>>;

export function resolveMarkerPoints(
  results: MatchResult[],
  overrides?: Readonly<Record<string, ChartPoint>>,
): Record<string, ChartPoint>;

export function clampMapZoom(value: number): number;
export function mapZoomTransform(zoom: number): string;
```

- [ ] **Step 1: Write the failing projection, collision and zoom tests**

```ts
import { islands } from "../data/islands";
import { createDefaultFilters, scoreIsland } from "./filter";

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
  it("keeps all 36 pins at least 11 chart units apart", () => {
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
        expect(distance).toBeGreaterThanOrEqual(11);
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
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `npm test -- src/lib/mapView.test.ts`
Expected: FAIL because `src/lib/mapView.ts` does not exist.

- [ ] **Step 3: Add exact chart data**

Transcribe the Stitch values from
`DesktopMainChart.html` lines corresponding to the SVG `<defs>`, grid,
contours, 16 atoll groups, 19 leader lines, 17 editorial labels, reef islets,
range rings, compass and MLE hub. Keep a source-line comment above each
transcribed group so the executor can re-check the exact path against Stitch.

`src/data/mapChart.ts` must expose named arrays for:

```ts
export const oceanGridLines: Array<{ x1: number; y1: number; x2: number; y2: number }>;
export const bathymetricContours: string[];
export const atolls: ChartAtoll[];
export const labels: ChartLabel[];
export const leaderLines: ChartLeaderLine[];
export const reefIslets: ChartPoint[];
export const transferRings: Array<{ radius: number; label: string; labelPoint: ChartPoint }>;
export const compassRose: ChartCompass;
```

Keep decorative coordinates as numeric tuples or path strings. Do not embed
React elements in the data module.

- [ ] **Step 4: Implement the calibrated projection**

Use latitude anchors matching the Stitch atoll bands:

```ts
[
  [-0.69, 656],
  [1.82, 562],
  [2.88, 484],
  [3.48, 366],
  [4.19, 314],
  [4.98, 224],
  [5.69, 158],
  [6.88, 50],
]
```

Linearly interpolate `y`; use `x = 422 + (lng - 73.499) * 135`.
Override the airport marker with the literal `(422,314)` so the MLE hub
matches Stitch exactly.

Implement `resolveMarkerPoints` as a pure function in `src/lib/mapView.ts`:
project every result, apply the curated `mapViewOverrides`, then run a
deterministic pairwise pass. When two points are closer than `11px`, keep the
lexicographically smaller island id fixed and push the other along their
separation vector to exactly `11px`; if two projected points are identical,
use the later island's index to choose a fixed angle on the unit circle. Repeat
until all pairs pass, with a hard cap that throws during development instead
of silently returning overlapping points.

- [ ] **Step 5: Run the focused test and verify it passes**

Run: `npm test -- src/lib/mapView.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```powershell
git add src/data/mapChart.ts src/lib/mapView.ts src/lib/mapView.test.ts
git commit -m "feat: add stitch map geometry and projection"
```

---

### Task 2: Build removable map filter chips without changing state semantics

**Files:**
- Create: `src/lib/mapFilterChips.ts`
- Create: `src/lib/mapFilterChips.test.ts`
- Modify: `src/App.tsx`
- Modify: `src/components/MapPanel.tsx`
- Modify: `src/styles/map.css`

**Interfaces:**

```ts
export interface MapFilterChip {
  id: string;
  label: string;
  nextFilters: FilterState;
}

export function getMapFilterChips(
  filters: FilterState,
  maxBudget: number,
): MapFilterChip[];
```

`MapPanel` consumes the already-computed chips:

```ts
interface MapPanelProps {
  results: MatchResult[];
  favorites: string[];
  selectedId: string | null;
  activeFilters: MapFilterChip[];
  onRemoveFilter: (id: string) => void;
  onSelect: (id: string) => void;
  onOpenCompare: () => void;
}
```

- [ ] **Step 1: Write failing chip tests**

Cover one combined season/budget chip, each multi-select value, hard
filters, preferences and query removal:

```ts
it("removes only the selected transfer mode", () => {
  const filters = { ...createDefaultFilters(80000), transfers: ["seaplane", "speedboat"] };
  const chip = getMapFilterChips(filters, 80000)
    .find((item) => item.label === "水上飞机");

  expect(chip?.nextFilters.transfers).toEqual(["speedboat"]);
  expect(chip?.nextFilters.stars).toEqual(filters.stars);
});

it("uses one combined season and budget pill", () => {
  const filters = { ...createDefaultFilters(80000), season: "peak" as const, budget: 12000 };
  expect(getMapFilterChips(filters, 80000)[0].label).toBe("旺季 · ≤$12,000");
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `npm test -- src/lib/mapFilterChips.test.ts`
Expected: FAIL because the chip helper does not exist.

- [ ] **Step 3: Implement `getMapFilterChips`**

Use existing labels from `src/data/types.ts`:

- Query: `搜索：{query}`.
- Season and non-max budget: one combined pill.
- Stars: `{n} 星`.
- Transfers: `transferLabels[mode]`.
- Meals: `{plan} · {mealLabels[plan]}`.
- Rooms: `roomLabels[room]`.
- `familyOnly`: `亲子友好`.
- `houseReefOnly`: `A 级房礁`.
- Preferences: `preferenceLabels[key]`.

Every returned `nextFilters` removes exactly that one value and leaves every
other field unchanged.

- [ ] **Step 4: Wire chips through App**

In `App.tsx`:

```ts
const mapFilterChips = useMemo(
  () => getMapFilterChips(filters, roundedMax),
  [filters],
);

const removeMapFilter = (id: string) => {
  const chip = mapFilterChips.find((item) => item.id === id);
  if (chip) setFilters(chip.nextFilters);
};
```

Pass `activeFilters`, `onRemoveFilter` and `onOpenCompare={openCompare}` to
`MapPanel`. Before the component split, render the removable buttons directly
inside `MapPanel` under `.map-active-filters`, so the chip behavior can be
tested in this task; Task 3 moves that markup unchanged into `MapChrome`. Do
not serialize the chips or add new URL parameters.

- [ ] **Step 5: Run focused behavior tests**

Run: `npm test -- src/lib/mapFilterChips.test.ts src/App.test.tsx`
Expected: PASS. Add an App test proving that clicking `水上飞机` removes only
the transfer filter and updates the URL.

- [ ] **Step 6: Commit**

```powershell
git add src/lib/mapFilterChips.ts src/lib/mapFilterChips.test.ts src/App.tsx src/components/MapPanel.tsx src/styles/map.css src/App.test.tsx
git commit -m "feat: add removable map filter chips"
```

---

### Task 3: Split map composition and reproduce the Stitch top chrome

**Files:**
- Create: `src/components/map/MapChrome.tsx`
- Create: `src/components/map/MapCanvas.tsx`
- Create: `src/components/map/MapPin.tsx`
- Modify: `src/components/MapPanel.tsx`
- Modify: `src/styles/map.css`

**Interfaces:**

```ts
interface MapChromeProps {
  matchCount: number;
  excludedCount: number;
  totalCount: number;
  activeFilters: MapFilterChip[];
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onRemoveFilter: (id: string) => void;
}

interface MapCanvasProps {
  results: MatchResult[];
  favorites: string[];
  selectedId: string | null;
  zoom: number;
  onSelect: (id: string) => void;
}
```

- [ ] **Step 1: Lock the component contract with a failing structure test**

Add to `src/App.test.tsx`:

```ts
it("renders the stitch map chrome in one horizontal control row", () => {
  const { container } = render(<App />);
  const chrome = container.querySelector(".map-topbar");

  expect(chrome).toContainElement(container.querySelector(".map-decision-capsule"));
  expect(container.querySelector(".map-toolbar")).toHaveClass("is-horizontal");
  expect(container.querySelector(".map-active-filters")).toBeInTheDocument();
});

it("moves focus to the next chip after removing a map filter", async () => {
  window.history.replaceState(
    null,
    "",
    "/?transfer=seaplane,speedboat",
  );
  render(<App />);

  const buttons = screen.getAllByRole("button", { name: /^移除筛选：/ });
  fireEvent.click(buttons[0]);

  await waitFor(() => {
    expect(window.location.search).toContain("transfer=speedboat");
    expect(window.location.search).not.toContain("seaplane");
    expect(buttons[1]).toHaveFocus();
  });
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- src/App.test.tsx -t "stitch map chrome"`
Expected: FAIL because `.map-topbar`, `.is-horizontal` and
`.map-active-filters` do not exist.

- [ ] **Step 3: Implement `MapChrome`**

Top row:

- Left: single translucent pill, `rounded-full`, with gold monospace count,
  `座岛符合当前条件`, divider and gray excluded count.
- Right: three `36 x 36` circular buttons in a horizontal row using
  `lucide-react` `Plus`, `Minus`, `LocateFixed`; use the exact accessible
  names `放大海图`, `缩小海图` and `重置视角`.
- Second row: flex-wrapped gold-soft removable chips. Each chip contains the
  label and `X` icon; each button has `aria-label="移除筛选：{label}"`.

Use live counts:

```tsx
<strong>{matchCount}</strong>
<span>座岛符合当前条件</span>
<span>{excludedCount} 座暂不匹配（灰点可查看原因）</span>
```

When there are no active chips, keep the second-row height as `0`; do not
leave a blank gap that shifts the chart.

After removing a chip, focus the button at the same index in the updated
list. If no chip remains, focus the `.map-stage` container, which has
`tabIndex={-1}` and `aria-label="海图探索区域"`.

- [ ] **Step 4: Implement zoom handlers**

Use one `zoom` state with step `0.2`, range `1-1.8`. `-` is disabled at
`1`. Reset sets exactly `1`. All three buttons remain in the same horizontal
row at every viewport.

- [ ] **Step 5: Reduce `MapPanel` to a stateful composition root**

Keep `zoom`, selected tooltip and accessible hidden island list in
`MapPanel`. Delegate all SVG rendering to `MapCanvas`; delegate top and
filter-chip chrome to `MapChrome`. The bottom legend and compare capsule are
added as `MapFooter` in Task 5. No individual subcomponent may import App or
mutate filters directly.

- [ ] **Step 6: Run the test and type check**

Run: `npm test -- src/App.test.tsx -t "stitch map chrome"`
Run: `npm run lint`
Expected: PASS.

- [ ] **Step 7: Commit**

```powershell
git add src/components/MapPanel.tsx src/components/map/MapChrome.tsx src/components/map/MapCanvas.tsx src/components/map/MapPin.tsx src/styles/map.css src/App.test.tsx
git commit -m "refactor: split map chrome and canvas"
```

---

### Task 4: Recreate the Stitch ocean, reef and editorial layers

**Files:**
- Modify: `src/components/map/MapCanvas.tsx`
- Modify: `src/styles/map.css`
- Modify: `src/data/mapChart.ts`

**Interfaces:**

`MapCanvas` renders static decoration before interactive markers in this
order:

```text
defs -> ocean grid -> contours -> ocean labels -> transfer rings
-> atolls -> reef islets -> leader lines -> labels -> compass
-> route -> airport -> pins -> selected callout
```

- [ ] **Step 1: Add structural SVG assertions**

In `e2e/app.spec.ts`:

```ts
test("renders the reference reef chart structure", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const map = page.locator(".maldives-map");
  await expect(map).toHaveAttribute("viewBox", "0 0 780 680");
  await expect(map.locator(".map-atoll")).toHaveCount(16);
  await expect(map.locator(".map-atoll-label")).toHaveCount(17);
  await expect(map.locator(".map-leader-line")).toHaveCount(19);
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
  await expect(map.locator('.map-island-pin[tabindex="0"]')).toHaveCount(36);
  await expect(page.locator(".visually-hidden button")).toHaveCount(36);
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm run test:e2e -- --grep "reference reef chart structure"`
Expected: FAIL because the current chart renders a single GeoJSON atoll shape
and seven labels.

- [ ] **Step 3: Render `<defs>` exactly**

Add `atollHalo`, `lagoonInner`, `radarGlow`, `cyanGlow`, `goldGlow` and
`goldTeardrop` using the Stitch values. Make every ID unique with `useId()`
as the current component already does.

- [ ] **Step 4: Render static base layers**

Map `oceanGridLines`, `bathymetricContours`, `atolls`, `labels`,
`reefIslets` and transfer rings from `mapChart.ts`.

Required class names:

```text
.map-ocean-grid
.map-bathymetry
.map-ocean-label
.map-transfer-ring
.map-transfer-range-label
.map-atoll
.map-atoll-halo
.map-atoll-reef
.map-atoll-rim
.map-reef-islet
.map-leader-line
.map-atoll-label
.map-compass
```

All decorative groups receive `aria-hidden="true"` and
`pointer-events="none"`.

- [ ] **Step 5: Reproduce spacing and typography in CSS**

Apply the exact map background, atoll glow and label styles from the
constraint section. Keep the map as `width:100%; height:100%` inside the
reference-sized wrapper, centered with `max-width:740px; max-height:620px`.
At `max-width:1199px`, reduce only annotation type to `10.5px/8.5px`; do not
hide structural labels while the desktop chart still has at least `620px`
height.

- [ ] **Step 6: Check decorative layers and contrast**

Confirm every decorative SVG group listed in Step 4 has `aria-hidden="true"`
and `pointer-events="none"`. Decorative selects, glows and labels must not
appear as buttons, links or list items in the accessibility tree. Keep the 36
focusable island markers and the 36-button visually hidden fallback list.

- [ ] **Step 7: Run the structural test**

Run: `npm run test:e2e -- --grep "reference reef chart structure"`
Expected: PASS.

- [ ] **Step 8: Commit**

```powershell
git add src/components/map/MapCanvas.tsx src/data/mapChart.ts src/styles/map.css e2e/app.spec.ts
git commit -m "feat: recreate stitch reef chart"
```

---

### Task 5: Rebuild island markers, route, selection and reason tooltip

**Files:**
- Modify: `src/components/map/MapPin.tsx`
- Modify: `src/components/map/MapCanvas.tsx`
- Modify: `src/components/MapPanel.tsx`
- Create: `src/components/map/MapFooter.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles/map.css`
- Modify: `src/App.test.tsx`
- Modify: `e2e/app.spec.ts`

**Interfaces:**

```ts
interface MapPinProps {
  result: MatchResult;
  point: ChartPoint;
  projectedPoint: ChartPoint;
  favorite: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
  onShowReason: (id: string | null) => void;
}

interface MapFooterProps {
  matchCount: number;
  excludedCount: number;
  favoriteCount: number;
  onOpenCompare: () => void;
}
```

Extend the Task 3 `MapCanvasProps` with
`onShowReason: (id: string | null) => void`; `MapPanel` keeps the reason
tooltip state because that state must survive zoom renders.

`MapCanvas` uses the pure collision resolver from Task 1:

```ts
const markerPoints = resolveMarkerPoints(results, mapViewOverrides);
```

- [ ] **Step 1: Write failing marker tests**

```ts
it("keeps all 36 map pins visible and exposes excluded reasons", () => {
  const { container } = render(<App />);
  const pins = container.querySelectorAll<SVGGElement>(".map-island-pin");
  expect(pins).toHaveLength(36);
  expect(
    Array.from(pins).every((pin) => pin.getAttribute("tabindex") === "0"),
  ).toBe(true);

  const excluded = container.querySelector<SVGGElement>(
    ".map-island-pin.is-excluded",
  );
  expect(excluded).not.toBeNull();
  fireEvent.focus(excluded!);
  expect(container.querySelector(".map-reason-tooltip")).toBeInTheDocument();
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
  expect(container.querySelector(".map-selected-radar")).toBeInTheDocument();
  expect(container.querySelector(".map-selected-callout")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `npm test -- src/App.test.tsx -t "map pin"`
Expected: FAIL because reason tooltip and radar-callout class are absent.

- [ ] **Step 3: Implement `MapPin`**

Rules:

- Matched pins use the gold teardrop.
- Excluded pins use transfer-specific glyphs: circle, diamond, triangle.
- Favorites receive the coral dashed ring and compact `收藏` badge.
- Selected pin receives all three radar rings, the gold teardrop, the pulse
  class and an in-SVG gold name/score pill.
- Each SVG group uses `role="button"`, `tabIndex={0}`,
  `aria-pressed={selected}` and an aria label that includes Chinese name,
  English name, match state, transfer mode and exclusion reason.
- `Enter` and `Space` call `onSelect`.
- Pointer hover and keyboard focus show the reason tooltip for excluded pins;
  blur and pointer leave clear it.

- [ ] **Step 4: Resolve marker collisions deterministically**

Render all 36 real results returned by `results`; the Stitch file's 34 glyphs
are visual guidance only and must not be used to add, drop or synthesize
islands. Use `resolveMarkerPoints(results, mapViewOverrides)` for final
coordinates. Keep overrides only for known dense Kaafu and Baa/Noonu clusters;
the resolver's deterministic pass owns the final `11px` minimum distance.

Give each pin `data-island-id`, `data-chart-x` and `data-chart-y` attributes.
Use a small leader tick when an override moves a marker more than `10px` from
its projected point.

- [ ] **Step 5: Implement route and airport**

Route starts at `(422,314)` and ends at the selected marker. Use the reference
quadratic curve with a visible transfer-minute pill positioned near the curve
midpoint. Use `selected.island.transfer.minutes` for the copy. Clamp the pill
inside the `780 x 680` frame.

Airport uses the gold ring, plane glyph and `MLE 机场` dark-glass capsule.

- [ ] **Step 6: Implement the bottom legend and shortlist capsule**

Left legend:

```text
匹配 ({matchCount})
暂不匹配 ({excludedCount})
| ● 快艇  ◆ 水飞  ▲ 内飞
```

Right capsule:

```text
心仪收藏 {favoriteCount} / 5
满 2 座即可并排对比
并排对比
```

`并排对比` calls the existing compare opener through a new
`onOpenCompare: () => void` prop and is disabled below two favorites.

Implement this bottom chrome in `MapFooter`; do not grow `MapChrome` into a
second unrelated responsibility. `MapPanel` passes `favorites.length`, not a
hard-coded reference count.

- [ ] **Step 7: Run focused tests**

Run: `npm test -- src/App.test.tsx -t "map pin"`
Expected: PASS.

- [ ] **Step 8: Verify reduced motion**

Add and run:

```ts
test("freezes the selected radar under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".map-island-pin").first().click();
  await expect(page.locator(".map-radar-pulse")).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(page.locator(".map-radar-pulse")).toHaveCSS("opacity", "0.65");
});
```

Run: `npm run test:e2e -- --grep "selected radar under reduced motion"`
Expected: PASS.

- [ ] **Step 9: Commit**

```powershell
git add src/components/map/MapPin.tsx src/components/map/MapCanvas.tsx src/components/map/MapFooter.tsx src/components/MapPanel.tsx src/styles/map.css src/App.tsx src/App.test.tsx e2e/app.spec.ts
git commit -m "feat: add stitch map markers and interactions"
```

---

### Task 6: Complete responsive behavior and interaction regression coverage

**Files:**
- Modify: `src/styles/map.css`
- Modify: `src/styles/responsive.css`
- Modify: `e2e/app.spec.ts`
- Modify: `src/App.test.tsx`

- [ ] **Step 1: Add failing interaction and responsive tests**

Add Playwright tests:

```ts
test("map zoom preserves child geometry and resets exactly", async ({ page }) => {
  await page.goto("/");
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

  await page.getByRole("button", { name: "重置视角" }).click();
  await expect(chart).toHaveAttribute("transform", before!);
});

test("removes one map filter chip and keeps the map usable", async ({ page }) => {
  await page.goto("/?transfer=seaplane,speedboat");
  const beforeCount = Number(
    await page.locator(".map-count strong").textContent(),
  );
  await page.getByRole("button", { name: "移除筛选：水上飞机" }).click();

  await expect(page).toHaveURL(/transfer=speedboat/);
  await expect(
    page.getByRole("button", { name: "移除筛选：快艇" }),
  ).toBeFocused();
  const afterCount = Number(
    await page.locator(".map-count strong").textContent(),
  );
  expect(afterCount).not.toBe(beforeCount);
  await expect(page.locator(".right-rail .browser-matched")).toHaveCount(
    afterCount,
  );
  await expect(page.locator(".map-island-pin.is-matched")).toHaveCount(
    afterCount,
  );
  await expect(page.locator(".map-island-pin")).toHaveCount(36);
});
```

Add the `1024 x 768` overlap assertion:

```ts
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
});
```

Add the selected-edge containment assertion:

```ts
test("keeps an edge island callout inside the map panel", async ({ page }) => {
  await page.goto("/");
  const extremeId = await page.locator(".map-island-pin").evaluateAll((pins) =>
    pins.reduce(
      (best, pin) => {
        const y = Number((pin as SVGGElement).dataset.chartY);
        return y > best.y
          ? { id: pin.getAttribute("data-island-id"), y }
          : best;
      },
      { id: null as string | null, y: Number.NEGATIVE_INFINITY },
    ).id,
  );
  const pin = page.locator(`.map-island-pin[data-island-id="${extremeId}"]`);
  await pin.focus();
  await page.keyboard.press("Enter");

  const panel = await page.locator(".map-panel").boundingBox();
  const callout = await page.locator(".map-selected-callout").boundingBox();
  expect(panel).not.toBeNull();
  expect(callout).not.toBeNull();
  expect(callout!.x).toBeGreaterThanOrEqual(panel!.x);
  expect(callout!.y).toBeGreaterThanOrEqual(panel!.y);
  expect(callout!.x + callout!.width).toBeLessThanOrEqual(
    panel!.x + panel!.width,
  );
  expect(callout!.y + callout!.height).toBeLessThanOrEqual(
    panel!.y + panel!.height,
  );
});
```

- [ ] **Step 2: Run tests and verify they fail**

Run: `npm run test:e2e -- --grep "map zoom|map filter chip|1024 desktop|edge island"`
Expected: FAIL before reset, focus, responsive and callout containment
behavior are fully wired.

- [ ] **Step 3: Implement responsive rules**

- `1440 x 900`: exact desktop chart and full annotations.
- `1024 x 768`: horizontal toolbar remains; top capsule may shrink but cannot
  overlap toolbar; filter chips scroll horizontally within one row.
- `<=820px`: keep all functionality; hide ocean serif labels and transfer
  range captions first, reduce callout label max-width, and preserve 36 pins.
- Never allow page-level horizontal overflow.
- Keep `.map-selected-callout` inside the chart unless it also collides with
  chrome; when the callout reaches the top or bottom edge, flip it above or
  below the marker and clamp its `x` to `12px .. 768px`.

- [ ] **Step 4: Preserve focus and animation semantics**

Confirm every map control has a visible focus ring. Chip removal keeps focus
on the next chip at the same index, or on the map if none remain. The selected
radar animation remains covered by Task 5's reduced-motion test.

- [ ] **Step 5: Run the focused tests**

Run:

```powershell
npm test -- src/App.test.tsx src/lib/mapView.test.ts src/lib/mapFilterChips.test.ts
npm run test:e2e -- --grep "reference reef chart structure|map zoom|map filter chip|1024 desktop|edge island|keeps every map pin"
npm run lint
```

Expected: PASS.

- [ ] **Step 6: Commit**

```powershell
git add src/styles/map.css src/styles/responsive.css e2e/app.spec.ts src/App.test.tsx
git commit -m "test: cover responsive map interactions"
```

---

### Task 7: Visual parity review, documentation and final verification

**Files:**
- Modify: `docs/design.md`
- Create: `e2e/map-panel.spec.ts`
- Create after review: `e2e/map-panel.spec.ts-snapshots/map-panel-desktop-chromium-win32.png`

- [ ] **Step 1: Add the justified visual contract test**

Screenshot only the center map:

```ts
test("matches the accepted stitch desktop map baseline", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator(".map-panel")).toHaveScreenshot(
    "map-panel-desktop.png",
    { animations: "disabled", maxDiffPixelRatio: 0.01 },
  );
});
```

Run it once with `--update-snapshots` only after a side-by-side review against
the Stitch screen at the same viewport. This snapshot is justified because
1:1 visual parity cannot be asserted through DOM structure alone.

- [ ] **Step 2: Compare these exact areas against Stitch**

At `1440 x 900`, inspect:

- top capsule width, padding, type scale and gold count;
- three zoom buttons' size, gap and alignment;
- chip row height, border, gold-soft fill and close icon;
- chart outer bounds and amount of unused ocean space;
- 16 reef silhouettes, contour visibility and label leader lines;
- transfer rings, MLE badge, route arc and selected callout;
- marker glyphs, selected pulse, Compass rose and bottom legend.

Repeat the marker and control inspection at `1024 x 768`. Fix the
implementation rather than loosening the screenshot threshold.

- [ ] **Step 3: Update `docs/design.md`**

Add a “Desktop map” subsection containing:

- the `780 x 680` reference frame;
- the static atoll/editorial layer versus dynamic marker layer boundary;
- transfer glyph mapping;
- selected radar and reduced-motion rule;
- removable map filter-chip behavior;
- the 36-pin invariant and the known 34-glyph Stitch source discrepancy.

Replace the existing section 10 bullets that pin the old `960 x 580` viewBox,
`horizontalChartStretch = 3.6`, GeoJSON-only drawing and old pin hierarchy;
leaving both contracts in the document would send the next implementer in two
opposite directions.

- [ ] **Step 4: Run the full verification suite**

Run: `npm run verify`
Expected: TypeScript, all Vitest tests, Playwright Chromium suite and production
build all pass.

- [ ] **Step 5: Capture final evidence**

Save 1440 and 1024 screenshots under the Playwright test output only; do not
commit browser artifacts. Report the screenshot paths and any accepted visual
differences, including exact pixels or percentages.

- [ ] **Step 6: Commit**

```powershell
git add docs/design.md e2e/map-panel.spec.ts e2e/map-panel.spec.ts-snapshots
git commit -m "docs: define stitch map parity contract"
```

## Acceptance Checklist

- [ ] Stitch node `node_147772409326466464` is the only visual authority for
  the center map.
- [ ] The SVG frame is `780 x 680`, with the desktop map capped at
  `740 x 620`.
- [ ] 16 glowing reef shapes, grid, bathymetry, reef islets, 17 labels,
  19 leader lines, transfer rings, MLE hub and compass are present.
- [ ] All 36 real islands remain interactive, keyboard accessible and visible
  in zero-result and all-excluded states; every marker pair is at least
  `11px` apart in chart coordinates.
- [ ] Matched, excluded, favorite and selected visuals agree with the Stitch
  hierarchy while counts remain data-driven.
- [ ] Selected route, transfer badge, radar callout and reason tooltip work.
- [ ] Selected callouts stay inside the map panel at all frame edges.
- [ ] Zoom in, zoom out and reset use one transform and return exactly to the
  baseline.
- [ ] Map filter chips remove only their own filter and synchronize URL,
  result count, list and markers; focus moves to the next chip or map.
- [ ] 1440 and 1024 layouts have no overlap or horizontal overflow.
- [ ] Reduced-motion mode contains no pulsing animation.
- [ ] Decorative SVG stays out of the interactive layer; the 36 real pins and
  36 hidden-list fallback buttons remain available.
- [ ] `npm run verify` passes.
