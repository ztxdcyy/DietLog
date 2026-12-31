# Phase 4 Plan: Check-in Heatmap (打卡热力图)

> 每个 Task Group 改动小且可独立验证。对应 `requirement.md`，验证方式见 `validation.md`。

## TG1: 热力图网格与色阶

- `src/index.css`：新增 `--dl-heat-1` 到 `--dl-heat-3` 变量，浅色与深色各一套，由强调色派生为由浅到深的三档；在 `@theme` 中注册 `--color-heat-0` 到 `--color-heat-3`，其中 `heat-0` 指向 `--dl-surface-muted`。
- `src/views/heatmap/heatmapGrid.ts`：纯函数。输入 `counts` 与今天日期，输出从最早有记录月份的 1 号所在周的周一到今天所在周的周日的周列表，每周 7 天，每天带 `dateKey` 与 `level`（0 到 3）。没有任何记录时输出最近 12 周。
- `src/views/HeatmapView.tsx`：渲染网格。一列一周，共 7 行；上方月份标签，左侧星期标签；容器横向滚动，挂载后滚动到最右。
- 验证：Vitest 覆盖 `heatmapGrid` 的周对齐、level 映射与范围起止；Playwright 验证格子的 `data-level` 与初始滚动位置。

## TG2: 当日记录展开

- `src/views/HeatmapView.tsx`：有记录的日期渲染为按钮，点击后设置选中日期，网格下方渲染该日记录列表；再次点击同一日期取消选中。
- 复用 `MealRow`，通过 `onEdit` 与 `onOpenImage` 接入 `App.tsx` 已有的编辑与大图流程。
- 选中日期用细描边标出。
- 验证：Playwright 验证点击有记录日期后出现当日记录，点击空日期与未来日期无反应，点击文字进入编辑、点击图片打开大图。

## TG3: 刷新联动

- `src/App.tsx`：向 `HeatmapView` 传入 `refreshKey`、`onEdit`、`onOpenImage`。
- `src/views/HeatmapView.tsx`：监听 `refreshKey` 重新读取 `counts`；若选中的日期已无记录，取消选中。
- 验证：Playwright 验证删除当日唯一记录后色阶回到 0 且展开区收起，新增记录后色阶更新。

## TG4: 验证

- `tests/heatmap-grid.test.ts`：周对齐、level 映射、范围起止、空记录。
- `e2e/heatmap.spec.ts`：网格渲染、当日记录展开、编辑与大图入口、刷新联动。
- 验证：`npm run typecheck && npm run lint && npm run test:smoke && npm run test:e2e && npm run build` 全绿。
