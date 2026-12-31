# Phase 2.5 Plan: Storage Usage in Settings (设置内查看存储占用)

> 每个 Task Group 改动小且可独立验证。对应 `requirement.md`，验证方式见 `validation.md`。

## TG1: 存储统计与格式化

- `src/storage/getStorageUsage.ts`：遍历四个 Object Store，返回 `{ meals, images, outbox, meta }` 各自的记录数与字节数，以及总计。
- `src/storage/formatBytes.ts`：字节数格式化为带单位的字符串。
- 验证：Vitest 使用 `fake-indexeddb` 写入已知大小的 Blob 与记录，断言统计值与预期一致。

## TG2: 配额查询

- `src/storage/getStorageEstimate.ts`：封装 `navigator.storage.estimate()`，不支持时返回 `null`。
- 验证：Vitest 对「不支持」与「支持」两种情况分别断言。

## TG3: 设置面板展示

- `src/views/SettingsSheet.tsx`：从 `App.tsx` 中抽出独立组件，新增「存储占用」区块，展示总占用、图片占用、记录与队列占用、配额进度条与刷新按钮。
- 打开面板时自动统计一次。
- 验证：Playwright 打开设置，断言总占用与图片占用文字可见，点击刷新后有反馈。

## TG4: 验证

- `tests/storage-usage.test.ts`、`tests/format-bytes.test.ts`。
- `e2e/settings-storage.spec.ts`。
- 验证：`npm run typecheck && npm run lint && npm run test:smoke && npm run test:e2e && npm run build` 全绿。
