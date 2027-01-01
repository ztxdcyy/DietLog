# Phase 4 Plan: Check-in Heatmap (打卡热力图)

> 每个 Task Group 改动小且可独立验证。对应 `requirement.md`，验证方式见 `validation.md`。

## TG1: 数据生成

- `src/views/heatmap/heatmapGrid.ts`：纯函数。`buildYearOverview(counts, today)` 输出全年概览的周列表，每周 7 天，从最早有记录日期所在周的周一到今天所在周。`buildMonthGrid(year, month, counts, today)` 输出指定月份的周列表，第一周与最后一周补齐 7 格，今天之后的格子标记为未来。两者每天带 `dateKey`、`count` 与 `level`（0 到 3）。
- `earliestMonth(counts)`：返回有记录的最早月份键，用于限制月历可切换的范围。
- 验证：Vitest 覆盖周对齐、level 映射、月历补齐、未来日期标记与最早月份。

## TG2: 全年概览

- `src/views/HeatmapView.tsx`：渲染全年概览。一列一周、7 行，上方标注月份，左侧标注星期；只用于查看，格子不绑定点击。没有任何记录时只显示今年到今天。
- 验证：Playwright 验证格子的 `data-level`，以及概览内没有可点击元素。

## TG3: 月历与当日记录

- `src/views/HeatmapView.tsx`：渲染月历。7 列等宽，行高不小于 52pt；顶部显示年份与月份，左右箭头切换月份，范围限定在有记录的最早月份到当月。有记录的日期按色阶着色，今天用细描边，选中日期用底色标出。
- 点选日期后，月历下方渲染该日记录，一餐一行，复用 `MealRow`；没有记录时显示「这天没有记录」。
- `src/App.tsx`：向 `HeatmapView` 传入 `refreshKey`、`onEdit`、`onOpenImage`，选中日期的状态移入 `HeatmapView`。
- 删除 `src/views/DaySheet.tsx`，当日记录不再使用底部面板。
- 验证：Playwright 验证月历格子的点击区域不小于 44×44pt、切换月份、点选后显示当日记录、进入编辑与查看大图。

## TG4: 刷新联动

- `src/views/HeatmapView.tsx`：监听 `refreshKey` 重新读取 `counts`，全年概览、月历与当日记录同步更新。
- 验证：Playwright 验证删除记录后色阶归零、新增记录后色阶更新。

## TG5: 验证

- `tests/heatmap-grid.test.ts`：全年概览、月历、level 映射、未来日期、最早月份。
- `e2e/heatmap.spec.ts`：全年概览、月历、当日记录、编辑与大图入口、刷新联动。
- 验证：`npm run typecheck && npm run lint && npm run test:smoke && npm run test:e2e && npm run build` 全绿。
