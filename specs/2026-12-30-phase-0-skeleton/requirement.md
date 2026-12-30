# Phase 0 Requirement: Project Skeleton & iOS PWA Shell

> 对应 `roadmap.md` Phase 0。本阶段只搭骨架与验证环境，不实现任何业务数据逻辑。

## Scope

1. Vite + React 19 + TypeScript (`strict`) + Tailwind CSS v4 工程初始化。
2. Apple 极简风设计 Token（浅色 / 深色跟随系统），定义颜色、字体、圆角、间距的 CSS 变量。
3. PWA 离线壳：`vite-plugin-pwa` 预缓存全部静态资源，`display: "standalone"`，`viewport-fit=cover` 与 iOS Safe Area 适配，`apple-mobile-web-app-*` meta，应用图标。
4. 最小导航壳：时间轴 Tab、热力图 Tab、底部居中「+」按钮、右上角极简设置入口，三个页面均为空状态占位。
5. GitHub Actions 自动部署至 GitHub Pages（`ztxdcyy/DietLog`）。
6. Vitest + `fake-indexeddb` + ESLint + Playwright（移动端视口 `393x852`）基础验证脚本，并注册 `typecheck` / `lint` / `test:smoke` / `build` 四条命令。

## Decisions

- **v0 demo 范围**：用户确认 v0 为 Phase 0–4 的本地闭环，GitHub 同步（Phase 5、6）不在本次上线范围。设置入口在 v0 中仅展示「同步功能即将推出」占位，不提供任何输入框。
- **Service Worker 更新策略**：采用 `registerType: 'autoUpdate'`。本项目录入表单极短且保存即落盘，自动刷新的代价可接受，换取「发布后用户无感更新」的简单性。
- **路由**：不引入 React Router。两个 Tab 通过组件内状态切换，避免为 2 个视图增加依赖；地址栏 hash 不参与导航。
- **部署路径**：仓库为 `ztxdcyy/DietLog`，GitHub Pages 地址为 `https://ztxdcyy.github.io/DietLog/`，Vite `base` 设为 `/DietLog/`。
- **Playwright 浏览器**：本机未缓存 Playwright 浏览器，Phase 0 验证时安装 Chromium 即可，不安装 WebKit / Firefox。
- **图标**：使用纯 SVG 生成的 PNG 图标（192 / 512 / 180 apple-touch-icon），不引入图片处理依赖。

## Context

- 技术栈与约束见 `tech-stack.md` 第 2 节；页面数量硬上限见 `mission.md` 第 3 节。
- 当前仓库仅有 `specs/` 与 `CLAUDE.md`，没有任何代码，本阶段是根提交之后的第一个代码 Phase。

## Out of Scope

- IndexedDB Schema、`MealRepository`、`ImageProcessor`（Phase 1）。
- 录入 / 编辑页的实际表单（Phase 2）；「+」按钮在 Phase 0 仅可点击，无行为。
- 时间轴与热力图的真实渲染（Phase 3、4）。
- 同步配置页的真实输入与 GitHub 交互（Phase 5）。
- GitHub 数据仓库与 Fine-grained PAT 的创建。
