# MEMORY

> 跨会话仍有效的复用信息（项目约束/反复复用信息/外部资源指针）。
> 允许初始为空——空状态声明本身即合法。
> 冲突优先级：未经确认的推断不得覆盖正式文件，进 `memory/` 待确认。

## 勾选记忆应用

- **Codex**：found=true，目录=E:\ai\maldives-island-picker

## 收割融合

- 项目是 Vite、React 19、TypeScript 应用；合并、发布或部署相关改动前运行 `npm run verify`，覆盖类型检查、Vitest、Playwright 和生产构建。
- `src/styles.css` 只保留有序导入，具体样式放在 `src/styles/`；重构时保留导入顺序、选择器顺序和 `@layer legacy`，先机械迁移，再独立调整行为。
- 左侧 filter 栏不显示滚动条；内容溢出时仍应可滚动，并在桌面和移动端避免滚动条挤占或破坏布局。
- CSS 影响全局，不能只跑样式相关检查；样式拆分或规则调整后运行完整 `npm run verify`，可见界面改动同时检查桌面与移动端。
- Windows sandbox 若报 `helper_unknown_error: setup refresh had errors`，通常是 shell 启动前的 helper 故障，不要反复重试默认 sandbox，直接改用 `require_escalated`；同类故障也可能影响 `node_repl` 或 computer-use，且 Windows 下不能假设 `/bin/bash` 可用。
