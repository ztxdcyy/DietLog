# Phase 0 Plan: Project Skeleton & iOS PWA Shell

> 每个 Task Group 改动小且可独立验证。对应 `requirement.md`，验证方式见 `validation.md`。

## TG1: 工程初始化

- 初始化 `package.json`，安装 Vite 8、React 19、TypeScript 7、`@vitejs/plugin-react`、Tailwind v4（`tailwindcss` + `@tailwindcss/vite`）。
- 配置 `tsconfig.json`（`strict: true`，`noUnusedLocals` / `noUnusedParameters`）、`tsconfig.node.json`、`vite.config.ts`（`base: '/DietLog/'`）。
- 注册脚本：`dev`、`build`、`preview`、`typecheck`、`lint`、`test:smoke`、`test:e2e`。
- 验证：`npm run typecheck && npm run build` 通过。

## TG2: 设计 Token 与全局样式

- `src/index.css`：`@import "tailwindcss"`，并在 `@theme` 中注册颜色、字体、圆角、间距 Token；浅色 / 深色通过 `prefers-color-scheme` 切换 CSS 变量。
- `index.html`：`viewport-fit=cover`、`theme-color`（浅 / 深两套）、`apple-mobile-web-app-capable`、`apple-mobile-web-app-status-bar-style`、`format-detection`。
- 验证：浏览器切换深色模式，页面背景与文字颜色随之变化。

## TG3: PWA 离线壳

- 配置 `vite-plugin-pwa`（`registerType: 'autoUpdate'`，`display: 'standalone'`，预缓存 `**/*.{js,css,html,svg,png,woff2}`）。
- `src/main.tsx` 注册 Service Worker；在 `public/` 放置 192 / 512 / 180 图标。
- 验证：`npm run build` 产出 `sw.js` 与 `manifest.webmanifest`；`npm run preview` 后离线刷新仍可打开。

## TG4: 最小导航壳

- `src/App.tsx`：顶部栏（标题 + 右上角设置入口）、内容区、底部 Tab 栏（时间轴 / 居中「+」/ 热力图），全部适配 `env(safe-area-inset-*)`。
- `src/views/TimelineView.tsx`、`src/views/HeatmapView.tsx`、`src/views/SettingsView.tsx`：空状态占位。
- 验证：Playwright 点击两个 Tab 可切换；无横向溢出。

## TG5: 验证环境与 CI

- Vitest + `fake-indexeddb`：添加一个冒烟测试，验证 `idb` 能在 `fake-indexeddb` 中打开数据库。
- ESLint（`typescript-eslint`、`react-hooks`、`react-refresh`）：`npm run lint` 0 errors。
- Playwright：`393x852` 视口冒烟测试（页面可加载、Tab 切换、无横向溢出、深色模式不崩坏）。
- `.github/workflows/deploy.yml`：push 到 `main` 时构建并部署至 GitHub Pages（`actions/configure-pages` + `actions/upload-pages-artifact` + `actions/deploy-pages`）。
- 验证：`npm run typecheck && npm run lint && npm run test:smoke && npm run build` 全绿；push 后 Actions 成功，Pages 可访问。
