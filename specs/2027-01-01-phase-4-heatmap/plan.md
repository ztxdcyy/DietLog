# Phase 4 Plan: Check-in Heatmap (打卡热力图)

> 每个 Task Group 改动小且可独立验证。对应 `requirement.md`，验证方式见 `validation.md`。

## TG1: 热力图网格与色阶

- `src/index.css`：`--dl-heat-1` 到 `--dl-heat-3` 变量，浅色与深色各一套，由强调色派生为由浅到深的三档；在 `@theme` 中注册 `--color-heat-0` 到 `--color-heat-3`，其中 `heat-0` 指向 `--dl-surface-muted`。
- `src/views/heatmap/heatmapGrid.ts`：纯函数。输入 `counts` 与今天日期，输出年份列表，每年 12 个月，每月是按天排列的格子列表，每天带 `dateKey` 与 `level`（0 到 3）。今年的今天之后不留格子。没有任何记录时只输出今年。
- `src/views/HeatmapView.tsx`：渲染网格。一行一个月，格子铺满屏幕宽度，不横向滚动；年份标题在上，月份标签在左。挂载后滚动到今年。
- 验证：Vitest 覆盖 `buildHeatmapGrid` 的年份范围、每月天数、level 映射与今天的截止位置；Playwright 验证格子的 `data-level`、格子宽度与年份标签。

## TG2: 当日记录面板

- `src/views/DaySheet.tsx`：底部面板，高度为视口的 70%，与设置面板同形态。接收 `dateKey`、`meals`、`onClose`、`onEdit`、`onOpenImage`；内部用 `MealRow` 渲染记录，支持下滑关闭。
- `src/App.tsx`：新增 `daySheet` 状态，热力图点击日期时设置；面板中通过 `onEdit` 与 `onOpenImage` 接入已有的编辑与大图流程；向面板传入 `refreshKey`。
- 选中日期的格子用细描边标出。
- 验证：Playwright 验证点击有记录日期后面板出现、关闭按钮与面板外区域可关闭、点击文字进入编辑、点击图片打开大图。

## TG3: 刷新联动

- `src/App.tsx`：向 `HeatmapView` 与 `DaySheet` 传入 `refreshKey`。
- `src/App.tsx`：若面板打开的日期在刷新后已无记录，关闭面板。
- 验证：Playwright 验证删除当日唯一记录后色阶回到 0 且面板关闭，新增记录后色阶更新。

## TG4: 验证

- `tests/heatmap-grid.test.ts`：年份范围、每月天数、level 映射、今天的截止位置、空记录。
- `e2e/heatmap.spec.ts`：网格渲染、当日记录面板、编辑与大图入口、刷新联动。
- 验证：`npm run typecheck && npm run lint && npm run test:smoke && npm run test:e2e && npm run build` 全绿。
