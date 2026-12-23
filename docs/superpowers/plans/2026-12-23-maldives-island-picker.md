# 马尔代夫选岛工作台 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把当前可用的马尔代夫选岛原型维护成可验证、可发布、可持续更新数据的静态产品。

**Architecture:** React 应用以 `App` 为状态入口，筛选与评分位于纯函数模块，岛屿数据由 Zod schema 在导入时校验，URL/localStorage 负责无后端状态恢复，GitHub Actions 负责全量验证和 Pages 部署。

**Tech Stack:** Vite、React 19、TypeScript、D3 Geo、Zod、Vitest、Testing Library、Playwright、GitHub Pages。

**Spec:** `docs/design.md`

## Global Constraints

- Node.js 使用 22.x，与 GitHub Actions 保持一致。
- 应用必须保持纯静态，不增加后端、账户或远程数据库。
- 所有岛屿数据必须通过 `islandSchema`，并保持唯一 `id` 和英文名。
- 候选岛最多 5 座，偏好最多 3 项。
- 共享 URL 中的未知值必须被忽略或回退，不能让页面崩溃。
- 被硬条件排除的岛仍必须出现在地图和列表中，并给出原因。
- 每次修改至少运行受影响测试；合并前必须通过 `npm run verify`。
- 发布分支为 `main`，部署路径必须兼容 GitHub Pages 仓库子路径。

## Review Focus

- 旧链接包含已删除岛 ID 时，应用应忽略该 ID，而不是产生空卡片或崩溃。
- 恶意或损坏的 URL 参数不应覆盖默认值或突破候选上限。
- 酒店核验日期、官网链接和预算区间变化时，数据测试应阻止不一致记录进入发布。
- 移动端筛选、地图/列表切换、详情和比较层不能互相遮挡到无法操作。
- 候选达到 5 座后继续添加时，按钮必须禁用并给出可理解的提示。

---

### Task 1: 统一发布测试门禁

**Files:**
- Modify: `package.json`
- Modify: `.github/workflows/deploy.yml`
- Modify: `README.md`
- Test: `package.json` scripts and workflow configuration

**Interfaces:**
- Consumes: 现有 `lint`、`test`、`test:e2e`、`build` scripts。
- Produces: `npm run verify`，供本地和 CI 共用的完整发布检查入口。

- [ ] **Step 1: 确认当前基线**

Run: `npm test`
Expected: 所有 Vitest 测试通过。

- [ ] **Step 2: 添加统一验证脚本**

在 `package.json` 增加：

```json
"verify": "npm run lint && npm test && npm run test:e2e && npm run build"
```

- [ ] **Step 3: 让 CI 安装浏览器并执行同一门禁**

在 `.github/workflows/deploy.yml` 的部署 job 前增加 Playwright Chromium 安装，并将 Verify 步骤改为：

```yaml
- name: Verify
  run: npm run verify
```

- [ ] **Step 4: 运行完整验证**

Run: `npm run verify`
Expected: 类型检查、9 个以上 Vitest 用例、Playwright 用例和生产构建全部通过。

- [ ] **Step 5: 提交**

```bash
git add package.json .github/workflows/deploy.yml README.md
git commit -m "chore: enforce full verification before deploy"
```

### Task 2: 加固 URL 与本地状态兼容性（已完成）

**Files:**
- Modify: `src/lib/urlState.ts`
- Modify: `src/App.tsx`
- Test: `src/lib/urlState.test.ts`
- Test: `src/App.test.tsx`

**Interfaces:**
- Consumes: `searchToState(search: string, fallback: FilterState)` 和现有 `storageKey`。
- Produces: 对无效候选 ID、非法预算、超长列表和旧本地状态保持稳定回退的行为。

- [x] **Step 1: 写旧候选 ID 的失败测试**

在 `src/App.test.tsx` 增加测试，先将 URL 设置为：

```ts
window.history.replaceState(
  null,
  "",
  "/?list=bandos,removed-resort&prefs=beach",
);
```

断言渲染后只显示 `bandos` 候选，并且页面中没有 `removed-resort`。

- [x] **Step 2: 运行测试确认缺口**

Run: `npm test -- src/App.test.tsx`
Expected: 若当前过滤行为不完整，测试失败并指出无效候选仍进入状态或候选数量错误。

- [x] **Step 3: 统一状态清洗**

将 URL 候选和本地候选都通过一个只保留现有岛 ID 的集合过滤，再截断到 5 项。

- [x] **Step 4: 运行相关测试**

Run: `npm test -- src/lib/urlState.test.ts src/App.test.tsx`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add src/lib/urlState.ts src/App.tsx src/lib/urlState.test.ts src/App.test.tsx
git commit -m "fix: sanitize restored shortlist ids"
```

后续回归加固已完成：

- [x] 损坏的本地筛选逐字段回退，不再因缺失预算区间导致渲染崩溃。
- [x] 恢复候选会过滤已删除岛 ID、去重并截断到 5 项。
- [x] `localStorage.setItem` 失败时继续更新 URL 和渲染页面。
- [x] 390×844 移动视口使用完整地图 viewBox，不再横向裁切。
- [x] Red-Green 覆盖：`src/App.test.tsx`、`src/lib/urlState.test.ts` 与 `e2e/app.spec.ts`。

### Task 3: 建立数据复核流程

**Files:**
- Modify: `README.md`
- Modify: `docs/design.md`
- Test: `src/data/islands.test.ts`

**Interfaces:**
- Consumes: `verifiedAt = "2026-12-23"` 和 `islandSchema`。
- Produces: 新增或更新岛屿时必须遵守的统一核验日期、官网 HTTPS 和预算区间规则。

- [ ] **Step 1: 写预算与日期一致性断言**

在 `src/data/islands.test.ts` 增加：

```ts
for (const island of islands) {
  expect(island.budget.low.max).toBeLessThanOrEqual(island.budget.peak.max);
  expect(island.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
}
```

- [ ] **Step 2: 运行数据测试**

Run: `npm test -- src/data/islands.test.ts`
Expected: PASS；若数据口径错误，测试失败并指出具体岛。

- [ ] **Step 3: 文档化复核步骤**

在 README 的数据维护章节写清：

1. 打开每座岛的 `officialUrl`。
2. 复核 2 名成人、5 天 4 晚的淡季/旺季区间。
3. 更新 `transferFee`、房型、餐制、儿童政策和 `verifiedAt`。
4. 运行数据测试。

- [ ] **Step 4: 提交**

```bash
git add README.md docs/design.md src/data/islands.test.ts
git commit -m "docs: document resort data review workflow"
```

### Task 4: 扩展响应式与可访问性回归

**Files:**
- Modify: `e2e/app.spec.ts`
- Modify: `src/App.test.tsx`
- Test: `playwright.config.ts`

**Interfaces:**
- Consumes: 移动端 `筛选`、`列表`、`加入候选`、`并排比较` 控件和地图 `role="img"`。
- Produces: 桌面与移动关键路径均有自动化覆盖。

- [ ] **Step 1: 写桌面筛选和比较测试**

在 `e2e/app.spec.ts` 新增桌面 viewport 测试：搜索 `Kaafu`，加入两座候选，打开比较，断言比较表包含预算和交通。

- [ ] **Step 2: 写键盘地图选择测试**

聚焦一个 `.island-pin`，按 Enter，断言详情面板打开并包含岛名。

- [ ] **Step 3: 运行端到端测试**

Run: `npm run test:e2e`
Expected: 原移动流程和新增桌面流程全部 PASS。

- [ ] **Step 4: 运行完整门禁**

Run: `npm run verify`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add e2e/app.spec.ts src/App.test.tsx playwright.config.ts
git commit -m "test: cover desktop and keyboard flows"
```

### Task 5: 首次发布与 Pages 验收

**Files:**
- Modify: `README.md`
- Verify: `.github/workflows/deploy.yml`

**Interfaces:**
- Consumes: GitHub remote `git@github.com:LukeChai/maldives-island-picker.git`。
- Produces: `main` 分支、成功部署的 GitHub Pages 和 README 中的线上地址。

- [ ] **Step 1: 确认远端和分支**

Run: `git remote -v && git branch --show-current`
Expected: remote 指向目标仓库，当前分支为 `main`。

- [ ] **Step 2: 推送**

Run: `git push -u origin main`
Expected: 远端接受 push，并触发 `Deploy to GitHub Pages` workflow。

- [ ] **Step 3: 检查 Actions**

Run: `gh run list --workflow deploy.yml --limit 1`
Expected: 最新 run 成功。

- [ ] **Step 4: 验收页面**

打开 GitHub Pages 地址，确认：

- 地图和 36 座岛可加载。
- 搜索、筛选和候选恢复可用。
- 移动端宽度下筛选和列表可操作。

- [ ] **Step 5: 更新 README**

把实际 Pages URL 写入 README，并提交：

```bash
git add README.md
git commit -m "docs: add live demo link"
git push
```
