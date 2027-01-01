# Phase 4.1 Validation: App Version Label in Settings (设置内显示版本号)

> 决定本阶段何时可以合并。自动化验证全部通过后合并部署，人工验收由用户在 iPhone 上完成。

## 自动化验证

```bash
npm run typecheck
npm run lint
npm run test:smoke
npm run test:e2e   # 含 settings 版本号断言
npm run build
```

## 断言清单

- 设置面板底部可见形如 `v0.2.0` 的版本号（Playwright）。

## 人工验收（iPhone）

- [ ] 设置面板底部的版本号与汇报中的版本号一致。
