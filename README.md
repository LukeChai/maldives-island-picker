# Maldives 选岛编辑器 · Atoll Edit

一个纯静态的马尔代夫度假岛筛选与比较工具。它用预算、上岛方式、房型、餐制、儿童政策、房礁和旅行偏好缩小范围，再通过联动地图、候选列表和岛屿档案帮助阅读取舍，并把最多 5 座心仪岛放到同一张表里比较。

线上地址：<https://lukechai.github.io/maldives-island-picker/>

## 项目能力

- 36 座编辑策展的马尔代夫度假岛。
- 旺季/淡季两套预算口径，统一按 2 名成人、5 天 4 晚估算。
- 7 组筛选（搜索、预算与季节、上岛方式、星级、餐制、最在意的体验、硬条件）；桌面端以底部胶囊逐组展开 popover，移动端使用左滑筛选抽屉与底部筛选条。
- 最多 3 个旅行偏好，按硬条件过滤并计算可解释的匹配分。
- 全景海图工作台：桌面端海图、候选列表和岛屿档案并存联动；被排除的岛仍保留在地图中并显示原因。
- 岛屿档案包含预算、交通、自然条件、房型、餐制、适合人群和主要取舍。
- 空结果恢复会基于真实匹配数推荐单步放宽条件，而不是返回固定示例。
- 最多 5 座心仪岛并排比较：桌面端为冻结首列的对比表，移动端为按维度纵向排列的对比卡片并支持“仅看差异”；心仪收藏坞可随时查看、移除或重新打开比较。
- 比较弹窗、移动筛选抽屉和移动详情 Sheet 都提供 dialog 语义、Escape 关闭、焦点移入/陷阱与关闭后的焦点恢复。
- 筛选和心仪收藏写入 URL 与浏览器本地存储；损坏状态会逐字段回退，存储不可用时不影响继续使用。
- 响应式布局：桌面端全景海图工作台，移动端提供海图/列表视图切换；窄屏会完整显示马尔代夫地图范围。

## 技术栈

- Vite + React 19 + TypeScript
- 原生 SVG 海图 + 本地策展地图几何
- Zod 数据校验
- Vitest + Testing Library
- Playwright
- GitHub Actions + GitHub Pages

## 本地开发

要求 Node.js 22.x。

```bash
npm install
npm run dev
```

开发服务器默认由 Vite 提供，终端会显示本地地址。

## 测试与质量门禁

每次修改至少运行与改动直接相关的测试。合并或部署前运行完整门禁：

```bash
npm run verify
```

`verify` 依次执行：

1. `npm run lint`：TypeScript 类型检查。
2. `npm test`：Vitest 单元与组件测试。
3. `npm run test:e2e`：Playwright Chromium 端到端测试。
4. `npm run build`：production 构建。

常用命令：

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动开发服务器 |
| `npm test` | 运行全部 Vitest 测试 |
| `npm test -- src/lib/filter.test.ts` | 只运行指定测试文件 |
| `npm run test:watch` | 监听模式运行 Vitest |
| `npm run test:e2e` | 运行 Playwright 端到端测试 |
| `npm run lint` | 运行 TypeScript 检查 |
| `npm run build` | 生成 `dist` |
| `npm run verify` | 执行完整发布门禁 |

修改对应测试的约定：

| 修改范围 | 至少运行 |
| --- | --- |
| `src/data/islands.ts`、`src/data/types.ts` | `npm test -- src/data/islands.test.ts` |
| `src/lib/filter.ts` | `npm test -- src/lib/filter.test.ts` |
| `src/lib/urlState.ts` | `npm test -- src/lib/urlState.test.ts` |
| `src/App.tsx`、`src/components/*` | `npm test -- src/App.test.tsx` |
| `src/components/map/*`、地图视觉或布局 | `npm run test:e2e -- e2e/map-panel.spec.ts` |
| 跨页面流程、响应式交互 | `npm run test:e2e` |
| 发布前 | `npm run verify` |

## 项目结构

```text
src/
├── components/        # 筛选、候选列表、详情、空结果恢复与收藏比较
│   └── map/           # SVG 海图底图、控件、标记与图例
├── data/              # 岛屿类型、Zod schema、策展数据与海图几何
├── lib/               # 筛选评分、URL 状态
├── assets/            # 保留的马尔代夫环礁地理数据来源
├── App.tsx            # 应用状态与页面组合
├── styles.css         # 有序样式入口
└── styles/            # 基础、组件、覆盖层与响应式样式

e2e/                   # Playwright 端到端测试
docs/
├── design.md          # 产品与技术设计
└── superpowers/plans/ # 可执行维护计划

AGENTS.md              # 贡献者修改、测试与提交流程
```

## 文档

- [设计与架构](docs/design.md)
- [Stitch v2 选岛工作台改版计划](docs/superpowers/plans/2026-12-29-stitch-v2-workbench-refactor.md)
- [Midnight Ocean UI 改版计划](docs/superpowers/plans/2026-12-25-stitch-midnight-ocean-ui-refactor.md)
- [桌面海图 1:1 精细化还原计划](docs/superpowers/plans/2026-12-25-stitch-desktop-map-pixel-parity.md)
- [贡献者指南](AGENTS.md)

## 数据维护

岛屿数据位于 `src/data/islands.ts`。新增或修改度假村时：

1. 使用 `officialUrl` 打开酒店官网复核信息。
2. 核对 2 名成人、5 天 4 晚的淡季和旺季住宿参考区间；上岛交通按 `transferFee` 单独标记。
3. 更新房型、餐制、儿童政策、交通耗时、取舍和 `verifiedAt`。
4. 保持 `id` 与英文名唯一，并确保官网使用 HTTPS。
5. 运行 `npm test -- src/data/islands.test.ts`；提交前运行 `npm run verify`。

价格会随日期、房型、餐制、税费和促销变化。此项目提供规划参考，不提供实时库存、报价或预订结果。

## URL 状态

筛选与心仪收藏可通过 URL 分享，例如：

```text
?q=Kaafu&budget=18000&season=peak&transfer=seaplane&prefs=snorkel,quiet&favorites=bandos,villa-nautica
```

完整参数和回退规则见 [设计文档](docs/design.md#7-url-与本地存储契约)。

恢复状态时会校验每个筛选字段；损坏的 JSON、未知枚举和非法预算不会覆盖默认值。收藏 ID 会被过滤为当前存在、无重复且最多 5 座。本地状态使用 key `maldives-island-picker-state-v2`；旧的 `list=` 链接和 v1 状态不会隐式迁移。若浏览器拒绝写入 `localStorage`，应用继续以 URL 保存当前状态。

## GitHub Pages 部署

`.github/workflows/deploy.yml` 在 `main` 分支 push 后：

1. 安装依赖和 Playwright Chromium。
2. 运行 `npm run verify`。
3. 构建并上传 `dist`。
4. 自动启用（如尚未启用）并部署到 GitHub Pages。

地图截图回归使用 Windows 基线，因此 build job 在 `windows-latest` 上运行；deploy job 仍在 `ubuntu-latest` 上执行。

若仓库策略禁止工作流自动启用 Pages，请在 **Settings > Pages** 中将 Source 手动设为 **GitHub Actions** 后重新运行工作流。

Vite 使用 `base: "./"`，因此构建结果可部署在仓库子路径。

## 地图数据与许可

- 来源：[GeoBoundaries](https://www.geoboundaries.org/) 的 Maldives ADM1 simplified GeoJSON。
- 文件：`src/assets/maldives-atolls.json`，作为地图轮廓来源记录和后续维护资产保留。
- 许可：[Open Data Commons Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。
- 运行时：当前 SVG 海图由 `src/data/mapChart.ts` 的策展几何绘制，不直接加载该 GeoJSON。
- 用途：导航示意与地图维护参考，不用于精确航海、边界或测绘。

## 边界

- 只收录度假岛，不包含居民岛民宿、船宿或完整预订流程。
- 不使用未授权的度假村照片；主要视觉资产是矢量地图和策展数据。
- 当前没有后端、用户账户、跨设备同步或用例追踪。
