# Phase 1 Plan: Local Storage & Image Compression Core

> 每个 Task Group 改动小且可独立验证。对应 `requirement.md`，验证方式见 `validation.md`。

## TG1: 类型与数据库 Schema

- `src/types.ts`：定义 `MealType`、`MealRecord`、`ImageBlobRecord`、`SyncOutboxRecord`、`CreateMealInput`、`UpdateMealInput`、`SyncStatus`。
- `src/db/schema.ts`：`openDietLogDB()`，创建 `dietlog_db`（version 1）的四个 Object Store 及索引，严格对照 `tech-stack.md` 4.1。
- 验证：Vitest 打开数据库后断言四个 store 与索引均存在。

## TG2: MealRepository

- `src/db/dateKeys.ts`：本地时区下由 `Date` 计算 `dateKey`（`YYYY-MM-DD`）与 `monthKey`（`YYYY-MM`）。
- `src/db/mealRepository.ts`：实现 `createMeal`、`updateMeal`、`softDeleteMeal`、`listMealsByMonth`、`listMealsByDate`、`getHeatmapCounts`。
- 创建 / 编辑 / 软删除均在同一事务内写入 `sync_outbox`，`kind` 分别为 `upsert_meal` 与 `delete_meal`。
- 查询默认过滤 `deletedAt` 非空的记录；`getHeatmapCounts` 返回 `Record<dateKey, number>`。
- 验证：Local CRUD Smoke 通过。

## TG3: 图片存储与 Outbox 入队

- `src/db/imageStore.ts`：`saveImage`（原子写入 `fullBlob`、`thumbBlob`、`remoteSynced: false`）、`getImage`、`deleteImage`；写入时追加 `upload_image` outbox 任务。
- 验证：Vitest 断言写入后可读回 Blob 且 outbox 中存在对应任务。

## TG4: ImageProcessor

- `src/image/imageProcessor.ts`：`process(file)` 与 `generateThumbnail(fullBlob)`。
- 主图：EXIF 修正后等比缩放至长边 ≤ 1440px（不放大），JPEG quality 0.80。
- 缩略图：由主图派生，长边 ≤ 320px，JPEG quality 0.72。
- 验证：Playwright 在浏览器中输入大图样本，断言输出尺寸符合规格。

## TG5: Smoke Tests

- `tests/db-schema.test.ts`、`tests/meal-repository.test.ts`、`tests/image-store.test.ts`（Vitest + `fake-indexeddb`）。
- `e2e/image-pipeline.spec.ts`（Playwright）：在页面内用 Canvas 生成 3000×2000 样本，调用 `ImageProcessor.process`，断言尺寸与 MIME 类型。
- 验证：`npm run typecheck && npm run lint && npm run test:smoke && npm run test:e2e && npm run build` 全绿。
