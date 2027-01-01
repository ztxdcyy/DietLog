# Roadmap (Living Document)

> 本文档定义项目的高层线性实施顺序，将工作拆分为极小、独立可验证的 Feature Phases。每完成一个 Phase 后，需在合并前进行 **Human Review & Replanning**，并更新本文档状态。

## SDD 工作流执行纪律 (Workflow Discipline)

开始每一个 Phase 之前，严格执行以下闭环：

1. **清空上下文**：在新会话（或执行 `/clear`）中启动编码 Agent，仅加载 `specs/constitution/` 三份文档与当前仓库状态。
2. **建立独立分支**：从 `main` 切出 `feat/<phase-slug>` 分支。
3. **编写 Feature Spec**：在 `specs/YYYY-MM-DD-<feat-name>/` 下创建 3 份文档：
   - `requirement.md`（本阶段 scope、关键 decisions、context、明确 out-of-scope）
   - `plan.md`（编号的细粒度 Task Groups，每步改动小而可控）
   - `validation.md`（自动化命令 + 人工验收清单，决定何时可合并）
4. **Human Review Spec & Commit**：人工确认无“AI 加戏”后先提交 Spec。
5. **实施与验证**：按 Task Groups 逐步编码与跑通 `validation.md`（含 Smoke Tests）。
6. **Review, Merge & Replan**：人工验收 UI 与行为 -> 更新本 `roadmap.md` 进度 -> 合并回 `main` -> 如发现架构新认知，在独立 `replan/` 分支修订 Constitution 后再进入下一 Phase。

---

## Implementation Phases (V1)

### Phase 0: Project Skeleton & iOS PWA Shell
- **Status**: `[x] Done (2026-12-30，真机验收通过：添加到主屏幕、飞行模式冷启动)`
- **Goal**: 搭好极简工程骨架、Apple 极简风设计 Token（浅/深色）、PWA 离线壳与最小 2 Tab +「+」导航框架，打通 GitHub Pages 自动部署与 Smoke Test 运行环境。
- **Deliverables**:
  - Vite + React + TypeScript (`strict`) + Tailwind v4 初始化，配置 `vite-plugin-pwa` 与 iOS standalone / safe-area meta。
  - 定义极简导航壳（时间轴 Tab、热力图 Tab、居中「+」按钮、右上角极简设置入口）与空状态占位。
  - 配置 GitHub Actions 自动部署至 GitHub Pages，配置 Vitest + `fake-indexeddb` + Playwright 基础验证脚本。
- **Exit Criteria**: 在 iPhone Safari 可打开预览页并「添加到主屏幕」，断网开启飞行模式仍可冷启动进入主界面；`npm run typecheck && npm run build` 全绿。

### Phase 1: Local Storage & Image Compression Core
- **Status**: `[x] Done (2026-12-30，自动化验证通过：Vitest 9 条、图片管线 Playwright 1 条)`
- **Goal**: 实现完全脱离 UI 的本地数据核心层（IndexedDB Schema、`MealRepository`、`ImageProcessor` 与 `sync_outbox` 入队逻辑）。
- **Deliverables**:
  - 按 `tech-stack.md` 4.1 建好 `dietlog_db` 四个 Object Store。
  - 实现 `MealRepository`（创建、编辑、软删除、按月/按日查询、本地热力图聚合）。
  - 实现浏览器端 `ImageProcessor`（EXIF 修正、<= 1440px JPEG 主图压缩、<= 320px 缩略图派生）。
  - 跑通 Local CRUD Smoke 与 Image Pipeline Smoke 测试。
- **Exit Criteria**: 纯命令行 `npm run test:smoke` 验证离线增删改查、outbox 入队与图片压缩规格 100% 通过。

### Phase 2: Meal Composer (录入、编辑与删除)
- **Status**: `[x] Done (2026-12-30，自动化验证通过：Vitest 16 条、Playwright 9 条，含录入闭环；iPhone 真机验收通过：拍照保存可用。同日修复编辑页不显示已有图片的缺陷)`
- **Goal**: 实现核心记录体验——打开即拍/选图、智能默认餐次、填文字、支持补录历史时间与编辑删除。
- **Deliverables**:
  - 底部「+」呼出的极简录入 sheet/页面：支持拍照或相册多选（上限 4 张，支持删图）、4 餐次胶囊切换（按时段智能默认）、多行文字输入、用餐日期时间选择器。
  - 支持从已有记录进入编辑态修改内容或删除（带轻确认防误删）。
  - 点击保存 < 50ms 落盘本地 IndexedDB 并即时返回主视图。
- **Exit Criteria**: 在手机端（及 Playwright 移动端视口）离线状态下可顺畅完成拍照/选图 -> 写入 -> 编辑 -> 删除闭环，界面克制无多余输入项。

### Phase 2.5: Storage Usage in Settings (设置内查看存储占用)
- **Status**: `[x] Done (2026-12-31，自动化验证通过：Vitest 24 条、Playwright 12 条；iPhone 人工验收通过)`
- **Goal**: 在右上角设置面板中展示本地存储占用，让用户了解 PWA 在设备上占用了多少空间、主要被什么占用。
- **Context**: 用户 2026-12-31 提出，优先级高于 Phase 3。PWA 没有系统级的应用存储页面，需要应用自己提供入口。本项属于 `mission.md` 4 界面中的「同步配置页」的扩展，不新增页面。
- **Deliverables**:
  - `getStorageUsage()`：统计 IndexedDB 各 Object Store 的记录数与字节数（图片 Blob 单独计入）。
  - 设置面板展示：总占用、图片占用、其他占用。
  - 仅展示，不提供清理或删除操作。
- **Exit Criteria**: 设置面板可看到总占用与图片占用，数字随新增/删除记录正确变化；自动化验证全绿。

### Phase 3: Photo-Text Timeline (图文时间轴)
- **Status**: `[x] Done (2026-12-31，自动化验证通过：Vitest 26 条、Playwright 20 条。真机验收：图片排布与主图画质通过；底部大图面板于 2027-01-01 复验通过；按月加载挂起，待记录积累到跨多月后验证，不阻塞后续 Phase)`
- **Goal**: 打造高审美、丝滑滚动的个人饮食图文时间轴（应用默认首页）。
- **Deliverables**:
  - 按自然日倒序分组的卡片流（日期标题 + 餐次胶囊 + 时间 + 文字 + 1–4 图自适应清爽网格，列表优先加载本地缩略图 `thumbBlob` 保证 120Hz 顺滑）。
  - 点击照片从底部升起大图面板，展示单版本清晰主图（`fullBlob`）；多图时提供缩略图切换条并支持左右滑动，通过关闭按钮或点击面板外区域关闭。
  - 按月分页/增量加载，并在卡片或顶栏显示极克制的同步状态微标（仅待同步/失败时轻提示）。
- **Exit Criteria**: 写入数十条带图记录后滑动无明显掉帧，浅色与深色模式下排版留白克制、图片比例自然不畸变。

### Phase 4: Check-in Heatmap (打卡热力图)
- **Status**: `[x] Done (2027-01-01，自动化验证通过。真机验收：v0.2.0 上色阶层次通过；此后经两轮调整，第三版改为全年概览加月历，待以 v0.2.3 真机验收)`
- **Goal**: 实现按日饮食打卡热力图，让用户一眼看到自己的坚持情况，并打通与当日饮食记录的联动查看。
- **Deliverables**:
  - 全年概览：从最早有记录日期到今天，一列一周的密集格子，色阶映射每日记录餐数（0 / 1 / 2 / 3+ 餐），只用于查看。
  - 月历：7 列、格子不小于 44×44pt，可切换月份并点选日期；点选后在月历下方展示该日全部饮食记录，支持点击进入编辑或看大图。
- **Exit Criteria**: 新增、补录或删除历史日期记录后，热力图对应日期色块实时准确更新；月历中可以准确点中任意日期并查看当日记录。

### Phase 4.1: App Version Label in Settings (设置内显示版本号)
- **Status**: `[x] Done (2027-01-01，自动化验证通过)`
- **Goal**: 在设置面板显示版本号，让用户确认真机上运行的是否为最新部署，避免过期反馈。
- **Context**: 用户 2027-01-01 提出。Phase 4 已部署但手机上未见热力图，原因是主屏幕 PWA 需要再次冷启动才会加载新版本。
- **Deliverables**:
  - `package.json` 的 `version` 在构建时注入，设置面板底部显示。
  - 每次合并部署前递增版本号，汇报时写明本版版本号。
- **Exit Criteria**: 设置面板可见版本号；自动化验证全绿。

### Phase 5: GitHub Private Repo Sync & Outbox Engine
- **Status**: `[ ] Not Started`
- **Goal**: 实现极简同步配置页与基于 GitHub REST API 的异步防丢同步引擎。
- **Deliverables**:
  - 同步配置页：输入 `owner/repo`、分支名（默认 `main`）、Fine-grained PAT，提供「测试连接」「立即同步」按钮及当前状态（待同步数 / 上次同步时间 / 最近一次错误信息）。
  - 实现 `GitHubSyncProvider` 与 `SyncEngine.syncNow()`：单飞行锁、图片幂等上传、按月分片 JSON 更新、SHA 冲突（409）LWW 重试、`index/heatmap.json` 自动更新、删除远端孤儿图片。
  - 挂载自动触发器：保存后（若在线）、`online` 事件、`visibilitychange` 切回前台。
- **Exit Criteria**: Offline Outbox & Sync Smoke 测试全绿；真机配置私有仓库后，断网记录 -> 联网打开 App -> 自动在 GitHub 私有仓库生成符合契约的 `records/YYYY-MM.json`、`images/YYYY/MM/*.jpg` 与 `index/heatmap.json`。

### Phase 6: New-Device Restore & V1 Polish
- **Status**: `[ ] Not Started`
- **Goal**: 打通换新手机“零导出、一键恢复”体验，完成真机弱网/离线/iOS 细节验收并封板 V1。
- **Deliverables**:
  - 实现 `hydrateFromRemote()`：新设备填配置后秒拉 `index/heatmap.json` 与最近 2 个有数据的月份；滚动时间轴或点击热力图更早日期时按需拉取历史月份 JSON。
  - 实现历史图片懒加载与本地回填缓存（拉取 `fullBlob` -> 存本地并派生 `thumbBlob`）。
  - 真机 iPhone 端到端验收：Safari 添加主屏幕、灵动岛/底部安全区、iOS 键盘弹出遮挡检查、弱网与 GitHub 超时降级体验打磨。
- **Exit Criteria**: Restore Smoke 与 Playwright 移动端视口测试全绿；在隐身模式/新设备填 Token 可完整恢复热力图、文字与历史图片，满足 `mission.md` 全部成功标准。

---

## Constitution Revisions (Constitution 修订记录)

- **2026-12-31 视觉风格 Replan**（分支 `replan/claude-warm-palette`）：视觉气质从「贴近苹果原生备忘录」改为「贴近 Claude 页面的暖黄色、克制风格」。`tech-stack.md` 新增「配色 Token」一节，锁定 9 个 `--dl-*` 变量的浅色与深色色值，并规定强调色不得用作正文文字、深色模式不使用纯黑。起因是用户在 Phase 3 真机验收时提出整体改为暖黄色。
- **2027-01-01 热力图色阶**（分支 `feat/phase-4-heatmap`）：`tech-stack.md`「配色 Token」的约束中补充「热力图色阶使用强调色的深浅」，新增 `--dl-heat-1` 到 `--dl-heat-3` 三档，由陶土橘派生。起因是 Phase 4 规划时用户确认色阶采用陶土橘深浅。
- **2027-01-01 热力图排法调整**（分支 `feat/phase-4.2-heatmap-redesign`）：Phase 4 的网格从每列一周改为每行一个月，当日记录从热力图下方展开改为底部面板。不涉及 Constitution 文件，仅更新 Feature Spec。起因是用户真机反馈热力图格子偏小，希望铺满屏幕并点击后进入独立页面。
- **2027-01-01 热力图改为全年概览加月历**（分支 `feat/phase-4.3-heatmap-overview-calendar`）：用户反馈每行一个月时格子只有约 8pt，无法准确点选。经调研确认热力图以查看坚持情况为主、点选为辅，改为上方只读的全年概览加下方可点选的 7 列月历，当日记录改为显示在月历下方。调研结论写入 `requirement.md` 的「设计背景」。不涉及 Constitution 文件。

---

## Future Backlog (严格延后至 V1 真实使用后 Replanning 再评估)

> 以下想法严禁在 V1 阶段实现，仅作未来 Replanning 备忘：

- **同步链路加速中转**：若国内蜂窝网络直连 `api.github.com` 体验不便，可基于 `SyncProvider` 接口新增极简 Cloudflare Worker 反向代理配置项（不改数据格式）。
- **静态前端镜像**：若 `github.io` 访问偶发变慢，将同一份静态产物零成本同步部署到 Cloudflare Pages。
- **原生 SwiftUI 客户端**：若持续记录数月后希望升级为 100% 原生相机与后台同步体验（路线 1A/1B），可直接复用本项目的 GitHub 私有仓库数据结构，零迁移成本切换。
