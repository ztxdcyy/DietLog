# Phase 0 Validation: Project Skeleton & iOS PWA Shell

> 决定本阶段何时可以合并。自动化命令全部通过，且人工验收清单由用户确认后，方可合并回 `main`。

## 自动化验证

```bash
npm run typecheck    # tsc --noEmit，0 errors
npm run lint         # ESLint，0 errors
npm run test:smoke   # Vitest，含 idb + fake-indexeddb 冒烟测试
npm run test:e2e     # Playwright 393x852 视口冒烟测试
npm run build        # 产出 dist/、sw.js、manifest.webmanifest，无报错
```

构建产物检查：

- `dist/sw.js` 与 `dist/manifest.webmanifest` 存在。
- `dist/index.html` 中引用的资源路径均以 `/DietLog/` 开头。
- `npm run preview` 后，在浏览器 DevTools → Application 中确认 Service Worker 状态为 `activated`，Cache Storage 中有预缓存条目。

## 人工验收清单

- [ ] iPhone Safari 打开 Pages 地址，可「添加到主屏幕」，图标与名称正确。
- [ ] 从主屏幕启动为独立全屏（无 Safari 地址栏），状态栏与底部安全区无遮挡。
- [ ] 开启飞行模式后冷启动，仍可进入主界面。
- [ ] 两个 Tab 可切换，「+」与设置入口可见；浅色 / 深色模式下排版与对比度正常。
- [ ] GitHub Actions 部署成功，Pages 地址可访问。
