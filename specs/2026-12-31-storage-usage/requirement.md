# Phase 2.5 Requirement: Storage Usage in Settings (设置内查看存储占用)

> 对应 `roadmap.md` Phase 2.5。用户 2026-12-31 提出，优先于 Phase 3 实现。

## Scope

1. 实现 `getStorageUsage()`：遍历 IndexedDB 各 Object Store，统计记录数与占用字节数，图片 Blob 单独计入。
2. 在右上角设置面板中展示：本地总占用、图片占用、其他占用（餐食记录、同步队列、元数据合并为一项，不向用户暴露同步队列概念）。
3. 打开设置面板时自动计算一次，并提供手动刷新。

## Decisions

- **字节数的计算方式**：图片按 `fullBlob.size + thumbBlob.size` 累加；其他记录（餐食、同步队列、元数据）按 `JSON.stringify` 后的 UTF-8 字节数估算。IndexedDB 不提供单条记录的精确占用，这是合理的近似。
- **不展示浏览器存储配额**：初版通过 `navigator.storage.estimate()` 展示配额进度条，用户 2026-12-31 要求移除。该数值是浏览器对整个来源的估算，与用户关心的「我的记录占了多少」无关，容易造成困惑。对应的 `getStorageEstimate()` 已一并删除。
- **界面位置**：放在现有设置面板内，「同步功能即将推出」下方。不新增页面、弹窗或 Tab，符合 `mission.md` 的 4 界面硬上限。
- **只读展示**：不提供任何清理、删除或导出操作。清理数据属于高风险操作，需要单独的 Replanning 再决定是否做。
- **「其他」的命名**：餐食记录、同步队列、元数据合并展示为「其他」，不向用户暴露「同步队列」这一内部机制。用户没有必要感知同步队列，界面只呈现用户关心的「图片占了多少」与其余总量。
- **展示格式**：使用 `formatBytes()` 将字节数格式化为 KB / MB，保留一位小数。

## Context

- 数据库 Schema 见 `tech-stack.md` 4.1，共四个 Object Store：`meals`、`image_blobs`、`sync_outbox`、`app_meta`。
- 设置面板目前是 `App.tsx` 中的 `SettingsSheet` 组件，仅有一行占位文字。
- 当前没有 GitHub 同步，所有数据都只在本地 IndexedDB 中。

## Out of Scope

- 清理、删除、导出数据。
- 区分「主图」与「缩略图」的占用明细。
- Service Worker 缓存（Cache Storage）的占用统计，它由 Workbox 管理，与应用数据分开。
