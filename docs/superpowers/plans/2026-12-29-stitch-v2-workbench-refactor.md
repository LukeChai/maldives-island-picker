# Stitch v2 Workbench Refactor Plan

> **状态：** 已确认 `1A 2A 3A 4A 5A 6A 7A`；按任务顺序执行。  
> **目标：** 按 Stitch v2 的 11 个 screen 重排 Maldives Island Picker
> 工作台，同时保留 36 岛数据、筛选语义、持久化契约和现有无障碍能力。

**Stitch project:** `11222138798038208954`  
**Stitch project title:** 马尔代夫选岛工作台改版设计  
**Current implementation baseline:** Midnight Ocean v1  
**Proposed plan path:** `docs/superpowers/plans/2026-12-29-stitch-v2-workbench-refactor.md`

## 1. Review 结论

这次不是 v1 换肤，而是一次工作台信息架构改版：

- 桌面端从固定三栏转为“全屏海图 + 浮动筛选 dock + 结果区 + 可展开详情区”。
- 移动端从地图/列表 tab 扩展为更完整的探索工作台：轻量 header、地图或列表主体、
  贴底筛选条、收藏 dock、详情 Sheet。
- 7 组筛选从左侧纵向面板改为一次只打开一组的胶囊 popover；移动端保留左滑抽屉，
  但标题、计数和底部操作改为 v2 结构。
- 收藏从分散入口和旧 tray 收敛为 `FavoritesDock`，覆盖 0 / 1 / 2–4 / 5 四种状态。
- 桌面比较继续使用表格；移动比较改为纵向维度卡，不再要求横向滚动。

必须冻结的现有业务契约：

- 36 座岛的数据模型和策展字段。
- `FilterState` 枚举、预算口径“2 名成人、5 天 4 晚”、最多 3 个偏好。
- URL 参数和 `maldives-island-picker-state-v2` localStorage key。
- 最多 5 座收藏，保持收藏顺序。
- 2–5 座岛比较；移除后不足 2 座时关闭比较。
- 地图 36 个可聚焦点位、缩放/平移、键盘选岛、Escape 关闭与焦点恢复。
- `MatchResult.score` 为空时不展示或补造匹配率。

明确不做：

- 不实现“分享当前方案 / 分享对比”。
- 不新增六星、A 级房礁、固定 95% 匹配率、固定候选数等未建模语义。
- 不新增人数/晚数状态。
- 不新增“最佳 / 最省 / 最快”等比较标签，除非下方决策项明确批准。
- 不修改 `src/lib/urlState.ts` 的 key 或序列化结构。

## 2. 11 个 Screen 的落点

| # | Stitch screen | 主要落点 | 计划结论 |
| --- | --- | --- | --- |
| 1 | v2 桌面端主界面（全景海图） | `App.tsx`, `app-shell.css`, `map.css` | 全屏海图骨架；筛选改 dock；保留真实地图交互 |
| 2 | 7 项筛选弹出面板全览 | `FilterPanel.tsx`, `filters.css`, `App.tsx` | 7 组互斥向上 popover；移动同步 drawer shell |
| 3 | 心仪收藏全状态全览 | 新 `FavoritesDock.tsx`, `favorites.css`, `App.tsx` | 收敛收藏入口；0 / 1 / 2–4 / 5 状态数据驱动 |
| 4 | v2 桌面端岛屿详情 | `IslandDetail.tsx`, `dossier.css`, `App.tsx` | 金边玻璃详情卡；只使用真实字段 |
| 5 | v2 移动端海图探索 | `MapPanel.tsx`, `map/*`, `map.css`, `responsive.css` | 60px chrome、图例、缩放、选中岛卡、底部 chips |
| 6 | v2 移动端列表浏览 | `IslandBrowser.tsx`, `island-browser.css` | 紧凑双语卡；匹配/排除分区；爱心不触发详情 |
| 7 | v2 移动端筛选抽屉 | `FilterPanel.tsx`, `App.tsx`, `filters.css` | 342px 左滑抽屉；实时结果数；固定 footer |
| 8 | v2 移动端并排对比 | `CompareTray.tsx`, `compare.css` | 纵向维度卡；无横向表格和 sticky 首列 |
| 9 | v2 移动端岛屿详情 | `IslandDetail.tsx`, `dossier.css`, `responsive.css` | 动态近全高 Sheet；真实预算、交通和评分 |
| 10 | v2 桌面端并排比较 | `CompareTray.tsx`, `compare.css` | 海图上居中金边弹层；保留移除/清空能力 |
| 11 | v2 桌面端无结果与排除岛 | `EmptyRecovery.tsx`, `MapPanel.tsx`, `IslandBrowser.tsx` | 全屏海图背景；左恢复区；右排除原因 |

## 3. 实施前待确认

以下决策会改变实现范围。建议按编号回复，例如：`1A 2A 3B 4A 5A 6A 7A`。

1. 桌面信息架构
   - A：接受 v2，用左详情/编辑区 + 右结果区；保留 `rightRail` 作为 UI 状态并扩展为可同时显示结果与详情。
   - B：保留当前右侧单栏 `list | detail | closed`，只做视觉和筛选 dock，不改桌面双栏并存。
2. 地图能力
   - A：保留缩放、平移、键盘导航和 36 个 focusable pin，即使 Stitch 标注 Non-Zoomable。
   - B：仅桌面保留，移动改为 tap-only 静态图。
3. 收藏入口
   - A：新增可折叠 `FavoritesDock` 替代当前底部 favorites tray；比较弹层独立。
   - B：只重做现有 tray，不新增新组件。
4. 筛选结构
   - A：桌面底部 7 组 popover dock；移动保留左滑抽屉并加同款底部筛选条。
   - B：桌面和移动都只使用抽屉。
5. 详情信息
   - A：保留官网入口；桌面和移动都显示完整预算口径与交通说明，评分移动端先显示 3 项并可展开全部。
   - B：严格按 v2，详情弱化官网和淡季预算；接受信息减少。
6. 比较标签
   - A：本期不新增“推荐首岛 / 最省预算 / 航程最短”等标签。
   - B：新增，但只能从现有字段派生，并处理并列。
7. 空态恢复
   - A：保留 `getRecoverySuggestions` 的真实建议 chip；v2 版式放在左恢复区或底部 chips。
   - B：只保留“一键重置全部条件”。

默认建议：`1A 2A 3A 4A 5A 6A 7A`。

## 4. 实施策略

采用小任务、明确文件 ownership、逐项验证。不要把所有 `App.tsx` 集成一次性交给并行
worker；组件可以并行，但 shell 和最终集成由主线程独占。

### Wave 0：锁定基线

**Main agent only**

- 运行 `npm test -- src/App.test.tsx`、`npm test -- src/lib/urlState.test.ts` 作为基线。
- 记录当前 URL/localStorage、36 pins、Escape/focus、收藏和比较测试结果。
- 不修改文件。

### Wave 1：共享骨架

### Task 1: v2 shell and layout contract

- Own: `src/App.tsx`
- Own: `src/styles/app-shell.css`
- Own: `src/styles/responsive.css`
- Own: `src/styles.css` only if import order changes
- 建立桌面 full-map shell、60px header、结果区容器和移动主体 chrome。
- 保持 `favorites`、`filters`、URL/localStorage key 不变。
- 不同时重写筛选、详情和比较内部 JSX。
- Verify: `npm run lint`、`npm test -- src/App.test.tsx`。
- Acceptance: 1440×900 和 390×844 无页面级横向溢出；36 pins 仍存在。

### Wave 2：可并行组件

Task 2–8 各自只改列出的文件；需要新增 props 时先写清晰的 interface，交给
Wave 3 主线程接线。

### Task 2: 七组 Filter popover

- Own: `src/components/FilterPanel.tsx`
- Own: `src/styles/filters.css`
- 将控件组织为预算/季节、上岛、星级、餐制、体验、硬条件、房型 7 组。
- 桌面一次只展开一组；移动 drawer 复用同一分组和实时 `n/36`。
- 保留 3 偏好上限、4/5 星、现有预算范围与 `onChange(FilterState)`。
- 不新增筛选枚举，不改默认值或持久化。
- Verify: `npm test -- src/App.test.tsx`、`npm run test:e2e -- e2e/app.spec.ts`。
- Acceptance: 320px 抽屉无横向溢出；Escape 关闭并返回原触发按钮。

### Task 3: FavoritesDock

- Add: `src/components/FavoritesDock.tsx`
- Own: `src/styles/favorites.css`
- 显示 0 / 1 / 2–4 / 5 状态，最多 5 个可移除 pill，比较 CTA 视 2 座门槛启用。
- 空态、满额态不产生额外状态字段；全部从 `favoriteIslands` 派生。
- 收藏点击不得打开详情；移除和清空继续更新现有 `favorites`。
- Verify: `npm test -- src/App.test.tsx`。
- Acceptance: URL 中 favorites 顺序与数量正确；清空后比较自动关闭。

### Task 4: Map v2 chrome

- Own: `src/components/MapPanel.tsx`
- Own: `src/components/map/MapChrome.tsx`
- Own: `src/components/map/MapFooter.tsx`
- Own: `src/components/map/MapPin.tsx`
- Own: `src/components/map/MapCanvas.tsx` only for interaction wiring
- Own: `src/styles/map.css`
- 加入模式摘要、左侧图例、竖排缩放、选中岛卡和底部筛选 chips 的 v2 视觉。
- 保留 36 个 pin、zoom/pan、keyboard、selected/favorite/excluded 优先级。
- 移动选中卡里的爱心不触发 `onSelect`。
- 不改 D3 projection、GeoJSON 或匹配数据来源。
- Verify: `npm test -- src/App.test.tsx`、`npm run test:e2e -- e2e/map-panel.spec.ts`。
- Acceptance: 36 pins 全部 focusable；缩小到 390px 时地图控件不遮挡选中卡。

### Task 5: IslandBrowser v2 cards

- Own: `src/components/IslandBrowser.tsx`
- Own: `src/styles/island-browser.css`
- 实现紧凑双语卡：匹配率、4/5 星、交通、预算、亮点与取舍。
- 匹配项与排除项分区；移动排除区默认折叠，桌面保留完整扫描列表。
- 爱心按钮与详情触发分离，禁止按钮嵌套。
- 不引入固定候选数量、六星或 A 级房礁文案。
- Verify: `npm test -- src/App.test.tsx`、`npm run test:e2e -- e2e/app.spec.ts`。
- Acceptance: 移动收藏不打开详情；320px 卡片文本不溢出。

### Task 6: IslandDetail desktop card

- Own: `src/components/IslandDetail.tsx`
- Own: `src/styles/dossier.css`
- 重排为金边玻璃单卡：标题/匹配/收藏/关闭、为什么适合你、预算交通双列、
  评分细进度条、规格、取舍。
- 只使用 `Island` 和 `MatchResult` 现有字段；保留 `score: null` fallback。
- 桌面保留完整评分；预算口径必须明确“2 名成人、5 天 4 晚”。
- Verify: `npm test -- src/App.test.tsx`。
- Acceptance: 不存在虚构官网价、六星、A 级房礁、房间数或固定的 95%。

### Task 7: CompareTray desktop table

- Own: `src/components/CompareTray.tsx`
- Own: `src/styles/compare.css`
- 保持 2–5 岛表格、冻结首列、表体横向滚动、移除和清空。
- 匹配率移到列头；合并预算、交通、沙滩/浮潜、房型/餐制、儿童政策、主要取舍行。
- 默认不新增“最省/最快/最佳”等标签，不删除移除/清空能力。
- Verify: `npm test -- src/App.test.tsx`、`npm run test:e2e -- e2e/app.spec.ts`。
- Acceptance: 移除到不足 2 岛自动关闭；`score: null` 不显示匹配率。

### Task 8: Empty recovery desktop overlay

- Own: `src/components/EmptyRecovery.tsx`
- Own: `src/styles/empty-recovery.css`
- 桌面 0 匹配态以海图为背景，恢复区左置；真实建议 chip 继续从现有 props 渲染。
- 不硬编码 0/36 或 `+N 座`；不改 `getRecoverySuggestions`。
- 重置只清筛选，不清收藏。
- Verify: `npm test -- src/App.test.tsx`、`npm run test:e2e -- e2e/app.spec.ts`。
- Acceptance: 地图仍有 36 个灰/匹配点；右侧排除原因与 `excludedReasons` 一致。

### Wave 3：主线程集成

### Task 9: App state and callback integration

- Own: `src/App.tsx`
- Own: `src/styles/responsive.css`
- 接入 `FavoritesDock`、Map callbacks、Detail “查看海图位置”、比较打开/关闭。
- 如果决策 1A：新增桌面 detail/result 并存所需的最小 UI state，不写入 URL。
- 保留移动 `Map | List`、筛选抽屉、详情 Sheet 和比较层的焦点返回逻辑。
- 不改 `src/data/types.ts`、`src/lib/urlState.ts` 或 storage key。
- Verify: `npm test -- src/App.test.tsx`、`npm test -- src/lib/urlState.test.ts`。

### Task 10: Mobile detail sheet

- Own: `src/components/IslandDetail.tsx` mobile branch
- Own: `src/styles/dossier.css`
- Own: `src/styles/responsive.css`
- Sheet 占 header 下动态余高，内部滚动，footer 固定，无遮罩。
- 拖拽柄只做视觉提示，不实现未定义的拖拽关闭。
- 标题右上放收藏与关闭；底部主 CTA 为“查看海图位置”，官网入口按决策 5 保留。
- 移动首屏显示 3 项评分摘要，并可展开其余评分，避免静默丢失 7 项。
- Verify: `npm run test:e2e -- e2e/app.spec.ts`。
- Acceptance: 390×844、320px 宽度无横向溢出；Escape 返回原地图 pin 或卡片。

### Task 11: Mobile compare cards

- Own: `src/components/CompareTray.tsx` mobile branch
- Own: `src/styles/compare.css`
- Own: `src/styles/responsive.css`
- 在移动断点隐藏桌面表格，渲染纵向维度卡：候选摘要、差异筛选、最优高亮、图例。
- 所有数量、匹配率和岛数由 2–5 个收藏实时派生；并列最优不得任选一项冒充唯一。
- 保留关闭、移除、清空、焦点恢复和滚动锁定。
- Verify: `npm run test:e2e -- e2e/app.spec.ts`。
- Acceptance: 移动比较无需横向滚动；5 岛长名称和预算可换行且不溢出。

### Task 12: Cross-viewport and accessibility integration

- Own: `e2e/app.spec.ts`
- Own: `e2e/map-panel.spec.ts`
- Own: `src/App.test.tsx`
- Own: `src/styles/responsive.css`
- 更新与新结构冲突的旧断言，例如移动比较横向滚动和 sticky 首列。
- 新增长名称、320px、390×844、768px、1440×900 回归。
- 验证 dialog 名称、Escape、焦点恢复、按钮可访问名称、reduced motion。
- Verify: `npm run verify`。

## 5. 数据护栏

可直接使用：

- `name`, `nameZh`, `atollZh`, `starRating`
- `budget.low`, `budget.peak`, `transfer.mode`, `transfer.minutes`, `transfer.note`
- `grades.beach|snorkel|lagoon|quiet|family|honeymoon|design`
- `roomTags`, `signatureRoom`, `mealPlans`, `kidsPolicy`
- `bestFor`, `notFor`, `highlights`, `tradeoffs`, `officialUrl`
- `MatchResult.score`, `reasons`, `tradeoffs`, `excludedReasons`, `isMatch`

禁止作为数据展示：

- 六星、“A 级房礁”、房间数、固定 95%/98% 匹配率。
- 固定的 `3/5`、`4/5` 候选数或固定排除数量。
- “无儿童俱乐部”“静谧导向”等未由字段明确表达的结论。
- 示例税费、示例官网价和示例房型名。

## 6. 并行 Ownership

可以并行的组：

- Filter：`FilterPanel.tsx`, `filters.css`
- Favorites：`FavoritesDock.tsx`, `favorites.css`
- Map：`MapPanel.tsx`, `components/map/*`, `map.css`
- Browser：`IslandBrowser.tsx`, `island-browser.css`
- Detail：`IslandDetail.tsx`, `dossier.css`
- Compare：`CompareTray.tsx`, `compare.css`
- Empty：`EmptyRecovery.tsx`, `empty-recovery.css`

主线程独占：

- `src/App.tsx`
- `src/styles.css`
- `src/styles/responsive.css`
- `src/styles/app-shell.css`
- `src/lib/*`
- `src/data/*`
- 最终 `e2e/*` 与跨组件测试

任何 worker 不得为了让自己的组件“看起来对”而修改其他 worker 的文件。

## 7. 完成标准

- 11 个 screen 的信息架构都有明确落点，且没有引入未建模语义。
- 桌面和移动的筛选、收藏、地图、列表、详情、比较、空态均可用。
- URL 恢复、localStorage key、36 pins、2–5 比较和 5 收藏上限测试继续通过。
- 分享按钮不出现。
- `npm run verify` 通过。
- 1440×900、768×1024、390×844、320×568 四档视口截图检查通过。

