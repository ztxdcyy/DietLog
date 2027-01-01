# Phase 3 Plan: Photo-Text Timeline (图文时间轴)

> 每个 Task Group 改动小且可独立验证。对应 `requirement.md`，验证方式见 `validation.md`。

## TG1: 日期分组与月份加载

- `src/views/TimelineView.tsx`：改为按月加载。维护已加载月份列表，首次加载最近一个有数据的月份，`IntersectionObserver` 监听底部哨兵，进入视口时加载上一个月。
- `src/db/mealRepository.ts`：新增 `listMonths()`，返回有记录的月份键列表（倒序）。用于跳过没有记录的月份，避免连续加载空月。
- 验证：Vitest 覆盖 `listMonths()` 的倒序与软删除过滤；Playwright 验证初始只渲染最近一个月。

## TG2: 图片排布与缩略图

- `src/views/TimelineView.tsx`：每条记录渲染餐次、时间、备注与图片区。图片随张数自适应：1 张通栏 4:3，2 张两列，3 张三列，4 张 2×2。
- `src/views/useObjectUrl.ts`：Hook，接收 Blob 并返回 Object URL，组件卸载时自动 `revokeObjectURL`。
- 缩略图通过 `ImageStore.getImage(key).thumbBlob` 获取；本地缺失时显示 `bg-surface-muted` 占位块。
- 验证：Playwright 验证 1 张、2 张、4 张三种排布的网格结构。

## TG3: 底部大图面板

- `src/views/ImageViewer.tsx`：底部面板，与设置面板同形态，展示 `fullBlob`。接收 `imageKeys` 与初始索引，多图时底部显示缩略图切换条。
- 左右滑动使用 Pointer Events 实现，滑动时相邻图片跟随手指联动，松手后以 220ms 动画归位；不引入第三方手势库。
- 关闭只通过点击面板外区域；单击图片不触发任何操作。右上角不设关闭按钮（用户 2027-01-01 反馈）。
- `src/App.tsx`：点击时间轴中的照片时打开 `ImageViewer`。
- 验证：Playwright 验证打开、缩略图切换、点击面板外区域关闭。

## TG4: 编辑入口与同步状态微标

- `src/views/TimelineView.tsx`：点击记录文字区域调用 `onEdit(mealId)`；点击图片区域打开大图，两者互不干扰。
- 同步状态微标：`syncStatus !== 'synced'` 时在行末显示极小圆点。
- 验证：Playwright 验证点击文字进入编辑态、点击图片打开大图。

## TG5: 验证

- `tests/meal-repository.test.ts`：补充 `listMonths()` 用例。
- `e2e/timeline.spec.ts`：月份加载、图片排布、大图查看、编辑入口。
- 验证：`npm run typecheck && npm run lint && npm run test:smoke && npm run test:e2e && npm run build` 全绿。
