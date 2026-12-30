# Phase 1 Validation: Local Storage & Image Compression Core

> 决定本阶段何时可以合并。本阶段无 UI，自动化验证全部通过即可合并。

## 自动化验证

```bash
npm run typecheck    # tsc --noEmit，0 errors
npm run lint         # ESLint，0 errors
npm run test:smoke   # Vitest：db-schema、meal-repository、image-store
npm run test:e2e     # Playwright：image-pipeline（浏览器内图片压缩）
npm run build        # 无报错
```

## 断言清单

### Local CRUD Smoke（Vitest）

- 创建记录后 `dateKey` / `monthKey` 与传入的本地时间一致（跨月、跨年边界各一例）。
- 同一天创建 3 条记录后，`getHeatmapCounts()` 返回该日期计数为 3。
- `listMealsByMonth` 按 `eatenAt` 倒序，且不包含已软删除记录。
- `updateMeal` 修改备注后可读回新值，`updatedAt` 更新。
- `softDeleteMeal` 后记录带 `deletedAt`，`syncStatus` 为 `pending`，热力图计数减 1。
- 每次 create / update / delete 后 `sync_outbox` 中存在对应 `kind` 的任务。

### Image Store Smoke（Vitest）

- `saveImage` 后 `getImage` 可读回 `fullBlob` 与 `thumbBlob`，`remoteSynced` 为 `false`。
- 写入后 `sync_outbox` 中存在 `upload_image` 任务。

### Image Pipeline Smoke（Playwright，浏览器内）

- 输入 3000×2000 样本，输出主图长边为 1440px，宽高比保持 3:2。
- 输出缩略图长边为 320px。
- 输出 Blob 的 `type` 为 `image/jpeg`。
- 输入小于 1440px 的图片时不被放大。

## 人工验收

无。本阶段不包含界面，数据层将在 Phase 2（录入）与 Phase 3（时间轴）中通过真实使用验收。
