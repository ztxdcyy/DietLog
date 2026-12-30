# Phase 2 Plan: Meal Composer (录入、编辑与删除)

> 每个 Task Group 改动小且可独立验证。对应 `requirement.md`，验证方式见 `validation.md`。

## TG1: 餐次默认与时间工具

- `src/composer/defaultMealType.ts`：按本地时间返回默认餐次。
- 验证：Vitest 覆盖四个时段边界。

## TG2: 录入页组件

- `src/composer/ComposerView.tsx`：图片选择与预览网格（最多 4 张，可删除）、餐次胶囊、备注输入、`datetime-local`、保存与取消。
- `src/composer/usePendingImages.ts`：管理暂存图片状态（压缩后保存在内存）。
- 验证：Playwright 在移动视口下可打开录入页、切换餐次、输入文字。

## TG3: 保存与编辑流程

- `src/composer/saveMeal.ts`：编排保存流程（生成 `mealId`、写图片、创建或更新记录）。
- 编辑态：通过 `mealId` 进入，加载已有记录填充表单，保存时调用 `updateMeal`。
- 删除：编辑态提供删除按钮，经 `window.confirm` 确认后调用 `softDeleteMeal`。
- 验证：Vitest 对 `saveMeal` 做集成测试（使用 `fake-indexeddb`，图片以桩 Blob 代替）。

## TG4: 接入导航与时间轴占位

- `src/App.tsx`：「+」打开录入页；录入页保存或取消后返回。
- `src/views/TimelineView.tsx`：极简记录列表（按日期分组，显示餐次、时间、备注），点击进入编辑态。
- 验证：Playwright 完成一次「打开 → 填写 → 保存 → 时间轴出现记录 → 编辑 → 删除」的闭环。

## TG5: 验证

- `tests/default-meal-type.test.ts`、`tests/save-meal.test.ts`。
- `e2e/composer.spec.ts`：录入闭环、图片上限提示、删除确认。
- 验证：`npm run typecheck && npm run lint && npm run test:smoke && npm run test:e2e && npm run build` 全绿。
