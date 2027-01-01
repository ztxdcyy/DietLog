# DietLog — Agent 初始化指引

DietLog 是面向开发者本人（单用户）的极简饮食记录 PWA：在 iPhone 上通过「添加到主屏幕」独立运行，本地优先、离线可用，数据以明文 JSON 与压缩图片自动备份到个人 GitHub 私有仓库。项目采用 Spec-Driven Development，`specs/` 是所有开发决策的唯一真相来源；本文件只说明 Agent 应如何按 spec 干活，与 `specs/` 冲突时以后者为准。

## 开工前必读

动手前按顺序读完以下文档，不要凭通用经验猜测项目意图：

1. `specs/constitution/mission.md`：愿景、目标用户、4 界面硬上限、严禁实现清单、成功标准。
2. `specs/constitution/tech-stack.md`：技术栈、核心管线、固定 Schema 与接口契约、验证命令。
3. `specs/constitution/roadmap.md`：当前 Phase、交付物与 Exit Criteria。
4. `specs/sdd.md`：Spec-Driven Development 工作流指导原则。

## Spec 开发流程

项目采用 Spec-Driven Development：`specs/constitution/` 下的 Mission、Tech Stack、Roadmap 三份 Constitution 锁定项目级的不变约束，每个功能则按「规划、实现、验证、Replan」的闭环推进。开始一个 Phase 时，先在干净的上下文中从 `main` 切出 `feat/<phase-slug>` 分支，对照 Constitution 在 `specs/YYYY-MM-DD-<feat-name>/` 下写出 `requirement.md`（范围、关键决策、上下文与 out-of-scope）、`plan.md`（编号的 Task Groups）和 `validation.md`（达到什么条件可合并）三份 Feature Spec，影响实现方向的决策要先向用户确认；Spec 经用户确认并提交后再按 Task Groups 逐步实现，每步改动小到可以 review，发现 spec 与实际不符时先与用户确认并同步更新 spec（`requirement.md` 与 `validation.md` 一起改）再改代码；实现完成后跑通 `validation.md` 与 `tech-stack.md` 第 6 节的验证命令并交用户 review，通过后更新 `roadmap.md` 的状态、合并回 `main`，进入下一个 Phase 前如需调整架构共识，则在独立的 `replan/` 分支上修订 Constitution。完整流程说明见 `specs/sdd.md`，逐步执行清单见 `specs/constitution/roadmap.md` 的「SDD 工作流执行纪律」。

## 行为约束

- Spec 未写明的关键决策，先用提问工具向用户确认，不要自行拍板。
- 不做用户未要求的功能、入口、抽象或配置；`mission.md` 第 5 节的禁止清单与 4 界面硬上限是硬约束。
- `specs/` 只通过与用户对话修改，未经确认不得改动 Constitution；Spec 与代码不一致时，先更新 Spec 再改代码。
- 汇报进度或结果时，把「需要你决策」的事项单独列成一节，与已完成内容分开，每项写清选项和建议；没有待决策事项时明确写「无」。
- 版本号：`package.json` 的 `version` 是唯一来源，设置面板底部会显示它。每次合并部署前递增版本号（同一 Phase 内递增修订号，进入新 Phase 递增次版本号），汇报时写明本版版本号，方便用户核对手机上运行的是否为最新版。
- 设计美学：追求克制而有美感的排版，同级元素保持一致，下级元素不喧宾夺主。具体数值以用户直接给出的为准（如「调大 20%」），不要自行套用黄金分割之类的公式；调整某个元素的尺寸时，要检查同一区域内其他元素的视觉对比是否失衡，必要时一并调整。
