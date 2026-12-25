# Stitch “Midnight Ocean” UI Refactor Plan

> **状态：** 已实现；`npm run verify` 与三档视口巡检通过。  
> **目标：** 将现有浅色 “Atoll Edit” 工作台升级为 Stitch
> “Midnight Ocean” 深海决策工作台，同时保留现有数据、筛选、URL
> 状态、地图、收藏与比较能力。

**Stitch project:** `11222138798038208954`  
**Stitch project title:** 马尔代夫选岛工作台改版设计  
**Baseline design doc:** `docs/design.md`

## 1. 结论

这次不是纯 CSS 换肤，但也不是业务重构。

可以保持不变的领域与状态能力：

- 36 座岛的数据模型和编辑策展字段。
- 搜索、预算、季节、星级、交通、房型、餐制、儿童、房礁筛选。
- 最多 3 个偏好及匹配分排序。
- URL 参数与 `maldives-island-picker-state-v2` localStorage 契约。
- 最多 5 座心仪收藏。
- 地图与列表联动、地图缩放与选岛。
- 2–5 座岛比较、移动端筛选抽屉、地图/列表切换。

需要同时调整 JSX 与样式的部分：

- 全站深色主题、字体层级、玻璃表面和金色/青色语义色。
- 桌面顶部栏、三栏宽度和右栏信息架构。
- 移动顶部快捷入口、排序/预算摘要、列表卡片和详情 Sheet。
- 比较层、空结果恢复卡、地图图例/选中浮层的重新编排。

已确认纳入本期的功能调整：

- 移动列表卡片内直接收藏。
- 移动端匹配项与排除项分区，排除项默认折叠并显示数量；桌面保留完整列表。
- 比较表显示匹配率，仅在当前存在 `MatchResult.score` 时展示。

已确认不纳入本期或明确移除的内容：

- 不显示“分享当前方案 / 分享对比”按钮。
- 不新增“六星奢华”或“A 级浮潜”筛选语义。
- 不新增人数、晚数状态；继续使用当前“2 名成人、5 天 4 晚”预算口径。
- 比较表“最佳/最省/最快”等最优标签记录为后续增强，本期不实现。

## 2. 设计目标

### 2.1 视觉方向

- 背景：`#071a30 -> #04101f -> #030d1a` 深海层级。
- 海洋/探索：`#22d3ee`、`#38bdf8`、`#67e8f9`。
- 选择/主动作：`#e8c07a`、`#f4d79a`、`#fff4d6`。
- 收藏/警示：`#fb7185`。
- 排除/次要：`#5d7280`。
- 标题：Noto Serif SC；正文：Noto Sans SC；数字：Red Hat Mono。
- 表面：半透明蓝黑底、1px 青灰边框、克制的 `backdrop-filter`。
- 面板圆角以 8px 为主；主按钮和分段控件使用胶囊形。
- 青色只表达海洋、地图与探索；金色表达选中和核心行动；照片负责岛屿本身。

### 2.2 响应式骨架

桌面端：

```text
56px header
308px filter rail | flexible map | 368px dynamic right rail
16px column gap
```

移动端：

- 52px header。
- 地图/列表 segmented control。
- 地图或列表占主滚动区。
- 约 60px 贴底收藏/比较栏。
- 筛选为左侧全高抽屉；详情为底部 Sheet；比较为全屏工作区。

## 3. 屏幕映射

| Stitch 设计 | 主要落点 | 结论 |
| --- | --- | --- |
| 桌面端主界面（默认海图探索） | `App.tsx`, `app-shell.css`, `map.css` | 保留三栏业务，重做视觉和信息层级 |
| 桌面端岛屿详情（Bandos） | `IslandDetail.tsx`, `dossier.css` | 重排预算、交通、评分、取舍和 CTA |
| 桌面端并排比较（3 座岛） | `CompareTray.tsx`, `compare.css` | 改为深色页面式比较工作区 |
| 桌面端无结果与排除岛 | `EmptyRecovery.tsx`, `MapPanel.tsx`, `empty-recovery.css` | 保留所有灰点，底部居中恢复卡 |
| 移动端海图模式 | `App.tsx`, `MapPanel.tsx`, `responsive.css` | 保留 D3 动态地图，不能照搬静态 SVG |
| 移动端列表浏览 | `IslandBrowser.tsx`, `island-browser.css` | 卡片重排；排除项默认折叠，桌面保留完整列表 |
| 移动端列表与详情抽屉 | `IslandDetail.tsx`, `dossier.css`, `responsive.css` | 保留背景列表，详情改为贴底 Sheet |
| 移动端筛选抽屉 | `FilterPanel.tsx`, `filters.css`, `responsive.css` | 全高抽屉、金色选中态、直出分组 |
| 移动端并排比较 | `CompareTray.tsx`, `compare.css`, `responsive.css` | 全屏矩阵，首列 sticky，横向滑动 |
| 原型总览 | 全局 token 和 shell | 深海仪表盘方向，不照搬营销页面 |
| Midnight Lagoon 参考图 | `foundation.css`, `app-shell.css`, `map.css` | 地图主视觉、玻璃材质、冷暖对比 |

## 4. 并行实施策略

决策确认后即可并行派发，但必须先完成主题地基，再并行组件，最后由主线程独占集成。

### Wave 1：主题地基

**Agent F1：Design foundation**

- Own: `src/styles/foundation.css`
- Own: `src/styles/app-shell.css`
- 可选只读：`docs/design.md`
- 任务：定义全局深色 token、字体层级、focus/reduced-motion、描述性
  glass surface，不改 `App.tsx`。

**Main agent**

- 冻结 token 与 class contract。
- 检查页面无浅色 token 泄漏。
- 在 Wave 2 开始前运行 `npm run lint` 和现有 UI 测试基线。

### Wave 2：独立组件并行

每个 worker 只改自己的组件和 CSS，不改 `App.tsx`、`styles.css`、
`responsive.css`。如需要新增 props，先在本文件记录接口，由主线程集成。

**Agent F2：Map**

- Own: `src/components/MapPanel.tsx`
- Own: `src/styles/map.css`
- 保留 D3 projection、缩放、键盘选岛、航线、灰点排除状态。
- 重做青色海图、金色选中、结果图例、选中浮层和空结果原因。

**Agent F3：Filters**

- Own: `src/components/FilterPanel.tsx`
- Own: `src/styles/filters.css`
- 重做搜索、预算、季节、交通、星级/餐制、硬条件、偏好分组。
- 不改筛选状态协议；达到 3 个偏好后禁用其余选项的规则保留。

**Agent F4：Island browser**

- Own: `src/components/IslandBrowser.tsx`
- Own: `src/styles/island-browser.css`
- 重做移动/桌面候选卡信息密度和收藏状态。
- 卡片改为 `article` + 独立详情触发 + 独立收藏按钮，避免按钮嵌套。
- 卡片直接收藏纳入本期；收藏点击不得触发详情打开。
- 移动端排除项默认折叠并显示数量；桌面保留完整可扫描列表。

**Agent F5：Island detail**

- Own: `src/components/IslandDetail.tsx`
- Own: `src/styles/dossier.css`
- 重排标题、预算/交通双列、评分、取舍、房型/儿童政策和 sticky CTA。
- 不虚构当前数据不存在的“亲子 4.5”；仅使用已有字段或确认后的映射。

**Agent F6：Compare**

- Own: `src/components/CompareTray.tsx`
- Own: `src/styles/compare.css`
- 重做深色矩阵、移动首列 sticky、横向滑动和底部操作栏。
- 显示已有 `MatchResult.score` 的匹配率；无偏好或分数为空时隐藏。
- 本期不实现“最佳/最省/最快”等最优标签。
- 不显示分享按钮。

**Agent F7：Empty recovery**

- Own: `src/components/EmptyRecovery.tsx`
- Own: `src/styles/empty-recovery.css`
- 重做恢复卡和排除原因呈现；继续使用 `getRecoverySuggestions`。
- 不隐藏地图，不隐藏排除岛，不伪造恢复数量。

### Wave 3：主线程集成

**Main agent only**

- Own: `src/App.tsx`
- Own: `src/styles.css`
- Own: `src/styles/responsive.css`
- Own: `src/lib/filter.ts` only if comparison score data needs a narrow adapter.
- Do not modify: `src/lib/urlState.ts`; this refactor does not add a share contract.
- Own: `index.html` if font preload or metadata changes.
- Own: `docs/design.md` visual-system and IA update.
- 集成组件 props、桌面右栏状态、移动 Sheet 和比较全屏状态。
- 不添加分享入口或分享反馈。

该文件所有权是硬边界。任何 worker 不得顺手修改，避免覆盖用户或并行改动。

## 5. 组件实施细节

### 5.1 App shell

- 全站使用暗色主题，包括桌面工作台、移动抽屉、详情 Sheet 和比较工作区。
- 桌面 header 固定为 56px，品牌区、筛选摘要和数据说明对齐设计。
- 主工作区使用 308px / `minmax(0, 1fr)` / 368px 三栏。
- 移动 header 为 52px，提供筛选计数、候选计数和主操作入口。
- 保留现有 `rightRail: "list" | "detail" | "closed"` 状态机，不改成
  “详情置顶 + 候选列表常驻”。
- 不增加“分享当前方案”按钮。
- 保留 body 滚动锁；抽屉和 Sheet 增加 Escape 关闭与焦点回收。

### 5.2 Filter panel

- 移动抽屉宽度按 `min(336px, calc(100vw - 32px))`，从顶部开始，无大圆角。
- Header 显示“筛选海岛 + 结果数/总数”；Footer 固定并显示结果数。
- 星级、餐制、交通和硬条件直接展开；房型等低频字段可保留在高级区。
- 选中态使用金色实底深色文字；未选态为透明深色底和细描边。
- 本期继续使用现有 4/5 星和“有明确房礁”语义，不显示“六星奢华”或
  “A 级浮潜”选项。

### 5.3 Map

- 保留现有 `.maldives-map`、viewBox、GeoJSON 和 D3 投影。
- 海洋用深蓝渐变和低对比经纬线；环礁轮廓用青色微光。
- 选中岛为金色外环和航线；匹配岛为青色；排除岛为灰蓝。
- 地图上方的结果摘要和筛选 chips 由 `App` 提供，不复制筛选状态。
- 空结果时继续绘制全部岛点，并将恢复卡固定在地图底部居中。

### 5.4 Island browser

- 卡片使用 8px 圆角、玻璃表面和细描边。
- 首行：名称、匹配率、收藏；次行：环礁/星级/交通；再下：预算和属性胶囊。
- 匹配项正常排列；移动端排除项默认折叠到末尾，桌面保留完整列表。
- 移动端保留可访问名称，排名可降级为辅助信息。
- 支持卡片直接收藏；收藏点击不得触发详情打开。

### 5.5 Island detail

- 移动端使用无遮罩或低遮罩的贴底 Sheet，背景列表仍可见。
- 顶部增加拖拽柄、匹配胶囊、双语名称和关闭按钮。
- 预算/交通为双列信息卡；评分使用现有真实字段；取舍使用金色提示卡。
- CTA sticky 在 Sheet 底部，收藏和官网链接并列。
- 桌面详情仍可在右栏显示，不强制变成整页路由。

### 5.6 Compare

- 桌面端比较为深色页面式工作区；移动端为全屏三段式矩阵。
- 第一列 sticky；每岛列最小 148px；首屏允许露出下一列提示横滑。
- 行项：旺季预算、上岛交通、房礁/浮潜、沙滩、代表房型、餐制、主要取舍。
- 2–5 座岛均需成立，不能只为 3 座写死。
- 保留清空、移除、关闭/收起操作；如果清空不适合顶栏，可放 overflow menu。
- 显示已有匹配分；本期不显示最优标签或分享按钮。

### 5.7 Empty recovery

- 保留所有排除岛灰点和地图上下文。
- 恢复卡改到地图底部居中，显示明确原因、最多 3 个恢复动作和重置。
- 每个建议仍由真实匹配增量生成，不改文案为无数据承诺。

## 6. 已确认产品决策

| 决策项 | 确认结果 | 实施约束 |
| --- | --- | --- |
| 主题范围 | 全站暗色 | 桌面、筛选抽屉、详情 Sheet、比较层统一使用深海 token，不允许浅色页面割裂 |
| 分享入口 | 不实现 | 移除设计中所有分享按钮，不新增 URL 分享交互或反馈 |
| 卡片收藏 | 支持直接收藏 | 卡片拆为独立详情触发和收藏按钮；收藏不冒泡打开详情 |
| 桌面右栏 | 保留现有 | 继续使用 `list / detail / closed` 状态机，不改成详情与候选常驻 |
| 六星与 A 级浮潜 | 本期不加 | 保持现有星级和房礁筛选语义，不改数据模型 |
| 旅行口径 | 使用当前口径 | 固定显示“2 名成人、5 天 4 晚”，不新增人数/晚数状态 |
| 比较匹配率 | 本期实现 | 仅在 `MatchResult.score` 存在时显示；无偏好时隐藏 |
| 比较最优标签 | 后续实现 | “最佳/最省/最快”等标签只记录后续方向，本期不编码 |
| 移动排除项 | 按建议实现 | 移动端匹配项与排除项分区，排除项默认折叠并显示数量；桌面完整展示 |

## 7. 测试与验收

### 每个改动

- 组件行为：`npm test -- src/App.test.tsx`
- 筛选/评分：`npm test -- src/lib/filter.test.ts`
- URL/localStorage：`npm test -- src/lib/urlState.test.ts`
- 类型：`npm run lint`

### 集成后

- `npm run test:e2e`
- `npm run build`
- 最终 `npm run verify`

### Playwright 视口

- `1440 x 900`：三栏、地图、详情、空结果、比较弹层。
- `1024 x 768`：筛选抽屉、右栏和地图不横向溢出。
- `390 x 844`：地图/列表切换、筛选抽屉、详情 Sheet、比较横滑和 safe-area。

### 新增回归断言

- 所有现有可访问名称在视觉重构后仍可定位。
- 地图 viewBox 完整可见，`.atoll-shape` 可读宽度比例不降低。
- 页面无横向溢出；比较矩阵只允许其内部横向滚动。
- 卡片直接收藏不触发详情；抽屉支持 Escape 关闭和焦点返回入口。
- 桌面右栏仍按 `list -> detail -> list` 切换。
- 页面不存在分享入口。
- 比较匹配率在无偏好时隐藏，有分数时可见。
- 移动端排除项默认折叠且数量正确；桌面排除岛仍完整可见。
- `prefers-reduced-motion` 下不执行位移或 glow 动画。
- 深色主题下正文、次要文字、金色按钮和 coral 状态满足可读对比度。

## 8. 实施顺序

- [x] Review 本计划并确认第 6 节产品决策。
- [x] 记录当前 1440、1024、390 基线截图。
- [x] Wave 1 完成 foundation 与 app shell token。
- [x] 主线程冻结共享 class/props contract。
- [x] Wave 2 并行完成 map、filters、browser、detail、compare、empty。
- [x] 主线程集成 `App.tsx`、`responsive.css` 与深色主题覆盖。
- [x] 补行为与响应式回归测试。
- [x] 完成 Playwright 视觉巡检并修正溢出、遮挡和 text fit。
- [x] 更新 `docs/design.md`。
- [x] 运行 `npm run verify`。

## 9. 非目标

- 不改岛屿事实、预算数据、官网和核验日期。
- 不增加实时房价、预订、账户、分享按钮或后端分享。
- 不把 D3 地图替换成静态 SVG 或第三方地图服务。
- 不为设计稿虚构“亲子评分”、六星数据或 A 级房礁。
- 不新增人数/晚数状态；预算口径继续固定为 2 名成人、5 天 4 晚。
- 本期不实现比较表“最佳/最省/最快”等最优标签。
- 不删除现有恢复、排除解释和可访问键盘操作。
- 不在确认前修改 `src/`。
