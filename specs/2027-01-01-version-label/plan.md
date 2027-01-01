# Phase 4.1 Plan: App Version Label in Settings (设置内显示版本号)

> 对应 `requirement.md`，验证方式见 `validation.md`。

## TG1: 版本号注入与展示

- `vite.config.ts`：读取 `package.json` 的 `version`，通过 `define` 注入 `__APP_VERSION__`。
- `src/vite-env.d.ts`：声明 `__APP_VERSION__` 的类型。
- `src/views/SettingsSheet.tsx`：关闭按钮下方以三级文字样式显示 `v` 加版本号。
- `package.json`：版本号递增为 0.2.0。
- `CLAUDE.md`：行为约束补充「每次合并部署前递增版本号，汇报时写明」。
- 验证：Playwright 打开设置面板，断言版本号格式。

## TG2: 验证

- `npm run typecheck && npm run lint && npm run test:smoke && npm run test:e2e && npm run build` 全绿。
