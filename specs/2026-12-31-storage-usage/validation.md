# Phase 2.5 Validation: Storage Usage in Settings (设置内查看存储占用)

> 决定本阶段何时可以合并。自动化验证全部通过后合并部署，人工验收由用户在 iPhone 上完成。

## 自动化验证

```bash
npm run typecheck
npm run lint
npm run test:smoke   # 含 storage-usage、format-bytes
npm run test:e2e     # 含 settings-storage
npm run build
```

## 断言清单

### 存储统计（Vitest）

- 写入 2 张图片（`fullBlob` 与 `thumbBlob` 各已知大小）后，`images.bytes` 等于四个 Blob 大小之和，`images.count` 为 2。
- 写入 3 条餐食记录后，`meals.count` 为 3，`meals.bytes` 大于 0。
- `total.bytes` 等于各分项之和。
- 空数据库时所有分项为 0。

### 格式化（Vitest）

- `0` → `0 B`；`1024` → `1.0 KB`；`1536` → `1.5 KB`；`1048576` → `1.0 MB`；`1073741824` → `1.0 GB`。

### 配额查询（Vitest）

- `navigator.storage` 不存在时返回 `null`。
- `estimate()` 正常返回时透传 `usage` 与 `quota`。

### 设置面板（Playwright，393x852）

- 打开设置后可见「存储占用」标题与总占用数值。
- 可见图片占用、其他占用两行明细，界面不出现「同步队列」字样。
- 点击刷新按钮后面板仍正常显示，无报错。

## 人工验收（iPhone）

- [ ] 设置面板中存储占用数字与实际拍照数量大致相符。
- [ ] 配额进度条在浅色与深色模式下均清晰可读。
- [ ] 删除一条带图记录后再次打开设置，图片占用减少。
