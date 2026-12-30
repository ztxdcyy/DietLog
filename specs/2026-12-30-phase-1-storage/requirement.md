# Phase 1 Requirement: Local Storage & Image Compression Core

> 对应 `roadmap.md` Phase 1。本阶段实现完全脱离 UI 的本地数据核心层，不触碰任何界面。

## Scope

1. 按 `tech-stack.md` 4.1 建立 IndexedDB `dietlog_db`（version 1）的四个 Object Store：`meals`、`image_blobs`、`sync_outbox`、`app_meta`，含全部索引。
2. 实现 `MealRepository`：创建、编辑、软删除、按月查询、按日查询、热力图计数聚合。
3. 实现 `ImageProcessor`：EXIF 方向修正、长边 ≤ 1440px JPEG 主图（quality 0.80）、长边 ≤ 320px JPEG 缩略图（quality 0.72）。
4. 实现 `sync_outbox` 入队逻辑：每次写入餐食或图片后，按 `monthKey` 聚合追加任务。
5. 跑通 Local CRUD Smoke 与 Image Pipeline Smoke 测试。

## Decisions

- **日期与键值**：`eatenAt` 存 ISO-8601 本地时间含时区偏移（如 `2026-12-30T12:15:00+08:00`）；`dateKey` 与 `monthKey` 按用户本地日期计算，不使用 UTC。
- **软删除**：删除餐食时写入 `deletedAt` 与 `syncStatus: 'pending'`，记录保留在库中，供后续同步引擎推送墓碑。
- **事务边界**：创建 / 编辑 / 删除餐食与其 outbox 入队在同一事务内完成，保证一致性。
- **图片单版本**：`ImageProcessor.process` 只返回 `fullBlob` 与 `thumbBlob`，不保留原始文件；单餐最多 4 张的限制由调用方（Phase 2）负责，本层不校验。
- **EXIF 修正**：优先使用 `createImageBitmap(file, { imageOrientation: 'from-image' })`；不支持时回退为 `<img>` + Canvas 并信任浏览器自动应用 EXIF。
- **缩略图派生**：`generateThumbnail` 接收主图 Blob，保证缩略图与主图尺寸比例一致。

## Context

- 契约与字段定义见 `tech-stack.md` 4.1 与 4.3，本阶段不得偏离。
- `idb` 已在 Phase 0 安装；测试环境使用 `fake-indexeddb`。
- 图片压缩测试在 Node 环境中无法执行 Canvas，因此 Image Pipeline Smoke 使用 Playwright 在真实浏览器中运行，不在 Vitest 中。

## Out of Scope

- 任何 UI 组件（Phase 2–4）。
- GitHub 同步、`SyncProvider`、`SyncEngine`（Phase 5）。
- 历史图片懒加载与远端恢复（Phase 6）。
