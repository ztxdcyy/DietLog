# Phase 2 Validation: Meal Composer (录入、编辑与删除)

> 决定本阶段何时可以合并。自动化验证全部通过后合并部署，人工验收由用户在 iPhone 上完成。

## 自动化验证

```bash
npm run typecheck
npm run lint
npm run test:smoke   # 含 default-meal-type、save-meal
npm run test:e2e     # 含 composer 闭环
npm run build
```

## 断言清单

### 餐次默认（Vitest）

- 05:00、10:29 → `breakfast`；10:30、13:59 → `lunch`；14:00、16:59 → `snack`；17:00、次日 04:59 → `dinner`。

### 保存流程（Vitest）

- 新建保存后 `meals` 中存在记录，`imageKeys` 与写入 `image_blobs` 的键一致。
- 编辑保存后记录字段更新，`syncStatus` 为 `pending`。
- 软删除后记录带 `deletedAt`。

### 录入闭环（Playwright，393x852）

- 点击「+」进入录入页，页面标题为「新增记录」。
- 输入备注并保存后返回时间轴，时间轴出现该记录。
- 点击记录进入编辑态，表单预填原内容；修改备注保存后时间轴显示新内容。
- 删除并确认后，记录从时间轴消失。
- 选择第 5 张图片时被拒绝，并提示最多 4 张。

## 人工验收（iPhone）

- [ ] 点击「+」可唤起拍照 / 相册菜单，拍照后图片出现在预览区。
- [ ] 键盘弹出时备注输入框与保存按钮不被遮挡。
- [ ] 保存后瞬时返回时间轴，无卡顿。
- [ ] 修改用餐时间为昨天，保存后记录出现在正确的日期分组下。
