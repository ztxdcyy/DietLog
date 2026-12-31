# Tech Stack & Architecture Consensus

> 本文档定义项目级技术选型、核心数据管线、固定 Schema / API 契约与 Smoke Test 基线。高阶决策在此锁死，低阶实现细节由各 Feature Spec 及编码 Agent 遵循本文档填充。

## 1. 架构核心原则 (Architectural Principles)

1. **Local-First（本地优先）**：IndexedDB 是 UI 唯一的直接读写数据源。UI 层绝不直接调用 GitHub API 阻塞交互；远端 GitHub 仓库定位为“持久化防丢备份与换机恢复源”。
2. **Single Source of Truth for Media（媒体单版本规范）**：拍照/选图入库时即压缩为一份标准清晰图，本地存储、详情展示与远端备份完全一致，确保换机后体验 100% 一致且避免高分辨率原图解码导致的移动端 OOM 与掉帧。
3. **Host & Sync Decoupling（托管与同步解耦）**：
   - 前端静态资源（PWA App Shell）托管于 GitHub Pages（未来可零代码改造镜像部署至 Cloudflare Pages，无需绑定域名亦可运行）。
   - 远端同步实现必须隐藏在 `SyncProvider` 接口之后，默认实现为直连 GitHub REST API；未来若因网络环境需加轻量代理或切换存储后端，业务层零改动。
4. **Minimal Dependencies（极简依赖防腐烂）**：拒绝重型组件库与冗余状态管理框架，优先使用浏览器原生能力与小型专注的库。

## 2. 技术栈与运行环境共识 (Tech Stack & Tooling)

| 维度 | 选定方案 | 约束说明 |
| :--- | :--- | :--- |
| **语言与构建** | TypeScript (`strict: true`) + React 19 + Vite | 禁止使用 `any` 绕过核心数据契约检查 |
| **样式方案** | Tailwind CSS v4 + CSS Custom Properties | 严禁引入 AntD / MUI / Chakra 等重型 UI 库；视觉 Token 遵循「配色 Token」一节的 Claude 暖黄色规范 |
| **PWA 与离线壳** | `vite-plugin-pwa` (Workbox Precaching) | 必须预缓存全部静态资源以支持离线冷启动；配置 `display: "standalone"` 及 iOS Safe Area 适配 |
| **本地存储** | IndexedDB (轻量封装 `idb`) | 存结构化记录、压缩图片 Blob、本地缩略图缓存及 Outbox 队列 |
| **ID 生成** | ULID（时间有序唯一 ID） | 便于按时间排序且避免多端/离线主键冲突 |
| **远端存储** | GitHub Private Repository + GitHub REST API (`api.github.com`) | 使用 Fine-grained PAT（仅授予目标私有仓库 `Contents: Read and write` 权限） |
| **前端静态托管** | GitHub Pages (GitHub Actions 自动构建部署) | 静态包体积目标 < 500 KB (gzip)；兼容 Cloudflare Pages 静态部署 |
| **测试与代码质量** | Vitest + `fake-indexeddb` + Fetch Mock；Playwright（移动端视口 `393x852`）；ESLint | 所有核心管线均可在无网络、无真机环境下通过命令行跑通 Smoke Test |

### 配色 Token (Claude 暖黄色规范)

全应用颜色只允许通过 `src/index.css` 中的 `--dl-*` 变量引用，组件内不得硬编码色值。所有中性色偏暖、不含冷灰；强调色全应用只有一种，仅用于需要用户注意的元素（主按钮、选中态、餐次标签）。

| Token | 浅色模式 | 深色模式 | 用途 |
| :--- | :--- | :--- | :--- |
| `--dl-bg` | `#FAF9F5` | `#262624` | 页面底色 |
| `--dl-surface` | `#F0EEE6` | `#30302E` | 卡片与面板表面 |
| `--dl-surface-muted` | `#E8E6DC` | `#3D3B37` | 按压态、进度条底 |
| `--dl-text` | `#141413` | `#F5F3EF` | 主文字 |
| `--dl-text-secondary` | `#5E5D59` | `#B5AFA5` | 次级文字 |
| `--dl-text-tertiary` | `#87867F` | `#9C9A92` | 三级文字、日期标题 |
| `--dl-separator` | `#E8E6DC` | `#3D3B37` | 分隔线 |
| `--dl-accent` | `#C96442` | `#D97757` | 强调色 |
| `--dl-danger` | `#C4362C` | `#EC7A70` | 删除等危险操作 |

约束：

- 强调色不得用作正文文字色。陶土橘直接在米白底上做小字时对比度不足 4.5:1，只允许作为按钮与选中态的底色，其上文字使用白色。强调色底上的白色文字对比度约 3.1 到 3.9，仅用于 18px 以上的粗体或图形符号，不用于小字。
- 正文与次级文字在任一表面上的对比度不低于 4.5:1；三级文字仅用于日期标题与占位文字，允许不低于 3:1。
- 深色模式不使用纯黑 `#000000` 作为页面底色。
- 热力图色阶使用强调色的深浅：0 餐为 `--dl-surface-muted`，1 到 3+ 餐由强调色派生为由浅到深的三档（`--dl-heat-1` 到 `--dl-heat-3`），浅色与深色模式各一套。这是强调色唯一的大面积用途，色值于 2027-01-01 经用户确认。
- 上述色值于 2026-12-31 由用户确认，变更需经 Constitution Replanning。

### iOS PWA 运行环境硬性约束

- **豁免 7 天缓存清理**：文档与引导必须明确用户通过 Safari「添加到主屏幕」安装为独立 PWA，以豁免 iOS Safari ITP 对普通网页 7 天未访问清理 IndexedDB 的策略。
- **前台同步边界**：iOS PWA 不具备原生后台静默传输进程；同步任务严格设计为**前台幂等增量执行**（保存后若在线立即触发、监听 `online` 与 `visibilitychange` 触发），任意时刻被系统挂起或杀进程均不会导致数据损坏，下次打开自动续传。
- **安全区与视口**：必须设置 `viewport-fit=cover`，头部与底部导航栏适配 `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`，防止遮挡灵动岛与底部横条。

## 3. 核心业务管线 (Core Pipelines)

### 3.1 图片压缩与缩略图派生管线 (Image Pipeline)

```text
用户拍照 / 相册选图 (1-4 张原始文件)
  │
  ├─► [Step 1] 浏览器端解码并自动修正 EXIF 方向 (createImageBitmap / Canvas)
  │
  ├─► [Step 2] 生成标准单版本主图 (Canonical Image)
  │            • 长边限制: <= 1440px (等比缩放，不放大原图)
  │            • 编码格式: JPEG (image/jpeg, quality 0.80) — 确保全端/macOS/iOS 100% 通用可读
  │            • 目标体积: ~150–300 KB / 张
  │
  ├─► [Step 3] 本地派生列表缩略图 (Local Thumbnail - 仅存本地，绝不上传 GitHub)
  │            • 长边限制: <= 320px，JPEG quality 0.72 (~15 KB / 张)
  │
  └─► [Step 4] 原子写入 IndexedDB `image_blobs` 表，返回稳定 `imageKey`
```

### 3.2 本地优先写入与 Outbox 异步同步管线 (Local-First & Sync Pipeline)

```text
用户点击保存 / 编辑 / 删除
  │
  ├─► [Local Transaction < 50ms]
  │     1. 更新 IndexedDB `meals` (新增/更新记录，删除采用 Tombstone 标记 `deletedAt` 或置 `syncStatus = 'deleted'`)
  │     2. 新图片写入 `image_blobs`
  │     3. 追加/合并任务至 `sync_outbox` (按 monthKey `YYYY-MM` 去重聚合)
  │     4. UI 立即刷新，用户可立刻关闭 App
  │
  └─► [Async Foreground Sync Worker] (触发点: 保存后 / online / visibilitychange / 手动按钮)
        │
        ├─ 若未配置 PAT 或离线 -> 静默退出，保持 pending 状态
        │
        ├─ 获取单飞行锁 (Single-flight Lock)，防止并发同步打架
        │
        ├─ Step A: 上传待同步图片 Blob -> PUT /repos/{owner}/{repo}/contents/images/{YYYY}/{MM}/{imageKey}.jpg
        │          (幂等：若远端文件已存在且内容一致则直接标记已上传)
        │
        ├─ Step B: 同步受影响的月份分片 -> GET/PUT records/{YYYY-MM}.json
        │          (携带远端最新 `sha` 提交；若返回 409 Conflict 则拉取远端分片按 `updatedAt` LWW 合并后重试，最多 2 次)
        │
        ├─ Step C: 更新热力图聚合索引 -> GET/PUT index/heatmap.json
        │          (仅在受影响日期的有效餐数发生变化时写入)
        │
        ├─ Step D: 清理远端已删除记录对应的图片文件（最佳努力，失败不阻塞主记录同步）
        │
        └─ 成功 -> 更新 `meals.syncStatus = 'synced'`、清空已完成 outbox 项、记录 `lastSyncedAt`
           失败 (网络超时 / GitHub 波动 / 403/5xx) -> 保留 outbox 项并记录 `lastError`，静默等待下次触发重试
```

### 3.3 换机无痛恢复管线 (New Device Restore Pipeline)

```text
新设备安装 PWA -> 打开设置页填入 owner / repo / Fine-grained PAT -> 点击「连接并恢复」
  │
  ├─► 1. 校验仓库连通性与读写权限 (GET /repos/{owner}/{repo})
  ├─► 2. 拉取 `index/heatmap.json` -> 本地立刻点亮全年打卡热力图
  ├─► 3. 按月份倒序拉取最近 N 个月 `records/YYYY-MM.json` (默认先拉取最近 2 个有数据的月份，其余月份随时间轴滚动或热力图点击按需拉取)
  ├─► 4. 历史图片按需懒加载：视图渲染某条记录时若本地 `image_blobs` 缺失，向 GitHub API 拉取 `images/YYYY/MM/{imageKey}.jpg` -> 缓存到本地 `image_blobs` 并即时派生本地缩略图
  └─► 5. 恢复完成：后续离线亦可流畅查阅已加载内容
```

## 4. 固定数据模型与接口契约 (Database Schema & API Contracts)

### 4.1 IndexedDB Schema (`dietlog_db`, version `1`)

| Object Store | KeyPath | Indexes | 字段定义 |
| :--- | :--- | :--- | :--- |
| **`meals`** | `id` (ULID) | `by_eatenAt` (`eatenAt`), `by_dateKey` (`dateKey`), `by_monthKey` (`monthKey`), `by_syncStatus` (`syncStatus`) | `id: string`<br>`eatenAt: string` (ISO-8601 本地含时区或 UTC 时间戳)<br>`dateKey: string` (`YYYY-MM-DD`, 按用户本地日期)<br>`monthKey: string` (`YYYY-MM`)<br>`mealType: 'breakfast' \| 'lunch' \| 'dinner' \| 'snack'`<br>`note: string` (纯文本)<br>`imageKeys: string[]` (0–4 个，形如 `2026/12/{mealId}_0`)<br>`createdAt: string`<br>`updatedAt: string`<br>`deletedAt: string \| null`<br>`syncStatus: 'pending' \| 'synced' \| 'failed'` |
| **`image_blobs`** | `imageKey` | `by_synced` (`remoteSynced`) | `imageKey: string` (`YYYY/MM/{mealId}_{idx}`)<br>`fullBlob: Blob` (<= 1440px JPEG)<br>`thumbBlob: Blob` (<= 320px JPEG)<br>`mimeType: 'image/jpeg'`<br>`byteSize: number`<br>`remoteSynced: boolean` |
| **`sync_outbox`** | `id` (auto/string) | `by_createdAt` (`createdAt`) | `id: string`<br>`kind: 'upsert_meal' \| 'delete_meal' \| 'upload_image' \| 'delete_image'`<br>`targetId: string` (`mealId` 或 `imageKey`)<br>`monthKey: string`<br>`retryCount: number`<br>`lastError: string \| null`<br>`createdAt: string` |
| **`app_meta`** | `key` | — | 存储：`remote_config` (`owner`, `repo`, `branch`, `token`)、`last_synced_at`、`hydrated_months` (`string[]`)、`heatmap_cache` |

### 4.2 GitHub 私有仓库目录与 JSON 契约 (`schemaVersion: 1`)

```text
<private-diet-data-repo>/
├── index/
│   └── heatmap.json
├── records/
│   ├── 2026-12.json
│   └── 2026-11.json
└── images/
    └── 2026/
        └── 12/
            ├── 01JGK9X..._0.jpg
            └── 01JGK9X..._1.jpg
```

- **`index/heatmap.json`**（轻量全量日期索引，单次请求即可渲染热力图）：
```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-29T12:30:00.000Z",
  "months": ["2026-12", "2026-11"],
  "counts": {
    "2026-12-29": 3,
    "2026-12-28": 2
  }
}
```

- **`records/YYYY-MM.json`**（按月分片，控制单文件体积在几十 KB 内）：
```json
{
  "schemaVersion": 1,
  "month": "2026-12",
  "updatedAt": "2026-12-29T12:30:00.000Z",
  "meals": [
    {
      "id": "01JGK9X...",
      "eatenAt": "2026-12-29T12:15:00+08:00",
      "dateKey": "2026-12-29",
      "mealType": "lunch",
      "note": "番茄牛腩饭，微辣",
      "imageKeys": ["2026/12/01JGK9X..._0"],
      "createdAt": "2026-12-29T04:15:10.000Z",
      "updatedAt": "2026-12-29T04:15:10.000Z",
      "deletedAt": null
    }
  ]
}
```

### 4.3 核心内部接口契约 (TypeScript Contracts)

以下接口边界必须在代码中保持清晰，禁止 UI 组件直接拼装 `fetch('https://api.github.com/...')` 或裸写 IndexedDB 事务：

```ts
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealRepository {
  createMeal(input: CreateMealInput): Promise<MealRecord>;
  updateMeal(id: string, patch: UpdateMealInput): Promise<MealRecord>;
  softDeleteMeal(id: string): Promise<void>;
  listMealsByMonth(monthKey: string): Promise<MealRecord[]>;
  listMealsByDate(dateKey: string): Promise<MealRecord[]>;
  getHeatmapCounts(): Promise<Record<string, number>>;
}

export interface ImageProcessor {
  process(file: File): Promise<{ fullBlob: Blob; thumbBlob: Blob; width: number; height: number }>;
  generateThumbnail(fullBlob: Blob): Promise<Blob>;
}

export interface SyncProvider {
  verifyConnection(): Promise<{ ok: boolean; error?: string }>;
  getJsonFile<T>(path: string): Promise<{ data: T; sha: string } | null>;
  putJsonFile<T>(path: string, data: T, message: string, sha?: string): Promise<{ sha: string }>;
  getBinaryFile(path: string): Promise<Blob | null>;
  putBinaryFile(path: string, blob: Blob, message: string): Promise<void>;
  deleteFile(path: string, message: string): Promise<void>;
}

export interface SyncEngine {
  syncNow(): Promise<SyncSummary>;
  hydrateFromRemote(options?: { recentMonths?: number }): Promise<void>;
  hydrateMonth(monthKey: string): Promise<void>;
  fetchImageIfMissing(imageKey: string): Promise<Blob | null>;
}
```

## 5. 安全与隐私约束 (Security & Privacy)

- GitHub PAT 仅保存在本地浏览器持久化存储中，**严禁**出现在源码、构建产物、`console.log` 或报错堆栈中。
- 配置页提示用户创建 **Fine-grained Personal Access Token**，并将作用域限制为单个专用的 **Private** 数据仓库（绝不要求 classic repo 全账号权限）。
- 应用代码仓库（Public，用于免费启用 GitHub Pages）与个人饮食数据仓库（Private）必须严格分离。

## 6. Smoke Test 基线与统一验证命令 (Smoke Test & Verification)

每次 Feature 完成后，必须先跑通以下快速 Smoke Test 才允许标记完成并合并分支：

```bash
npm run typecheck    # tsc --noEmit，0 errors
npm run lint         # ESLint 规范检查，0 errors
npm run test:smoke   # Vitest 核心 Smoke Test 套件（< 5 秒完成；依赖浏览器 Canvas 的用例改由 test:e2e 覆盖）
npm run test:e2e     # Playwright 浏览器冒烟测试（图片压缩管线、移动端视口）
npm run build        # Vite 生产构建 + PWA Manifest/SW 生成无报错
```

**必选 Smoke Test 用例清单**（随 Roadmap 阶段逐步点亮，最终全绿）：
1. **Local CRUD Smoke**：在 `fake-indexeddb` 中创建/编辑/软删除餐食记录，验证 `dateKey` / `monthKey` 归类、按 `eatenAt` 倒序查询及热力图计数实时一致性。
2. **Image Pipeline Smoke**（Playwright 浏览器内运行，依赖 Canvas）：输入大图样本，断言输出主图长边 `<= 1440px` 且缩略图长边 `<= 320px`，单张限制最多 4 张。
3. **Offline Outbox & Sync Smoke**：使用 Mock `SyncProvider` 模拟断网（写入留在 `sync_outbox` 且状态为 `pending`）-> 模拟恢复网络执行 `syncNow()` -> 断言图片路径、月份分片 JSON、热力图索引写入正确且状态转为 `synced`；重复执行 `syncNow()` 具备幂等性。
4. **Restore Smoke**：清空本地 IndexedDB，使用预置数据的 Mock `SyncProvider` 执行 `hydrateFromRemote()`，断言热力图与最近月份记录完整恢复。
5. **UI Viewport Smoke**（Playwright 移动端 `393x852`）：页面无横向溢出、两个主 Tab 与录入页可正常切换、深色模式样式不崩坏。
