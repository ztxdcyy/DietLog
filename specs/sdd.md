
# SDD 工作流指导原则 (Spec-Driven Development)

> 本文档说明 `specs/` 的组织方式（项目级 Constitution + Feature 级 Spec）以及「规划、实现、验证、Replan」的开发闭环，是编码 Agent 推进本项目的流程指导原则。它只定义「怎么推进」；项目「做什么、边界在哪」以 `specs/constitution/` 三份文档为准。内容源自个人 Obsidian 笔记，已移除无法在仓库内渲染的图片引用。

Spec 是提前写好的， 告诉 agent 编程之外有关产品的背景知识的文档。

我们的主要目标应该是修改 spec（通过和 agent 对话修改，而不是手动修改），然后让这个持久化的文件作为明确的上下文来指导 agent 持续可靠的完成 coding 任务。

Spec 主要分成两个阶段，一个是项目级别的 Constitution —— Mission、Tech-stack、Roadmap；接下来是 feat 级别的，roadmap 里包含要实现的若干个 feat phase，每个 feat 的 spec 组织在单独的文件夹里 YYYY-MM-DD-feat_name，每个文件夹包含三个文件——plan、requirement、validation。

主要的 workflow 是这样的，首先写好 constitution （3 份），然后根据 roadmap 里规划的 feat phase 开始实现每个 feat（线性？），在每个 feat 实现之后做 replanning。

就像做题要检查，上完课要复习，在 SDD 中，review & replan 也是必要的一环，是人在 loop 内发挥 judgement 的方式。

SDD 的三个好处：
1. 通过对 spec 做小改动，实现大的代码变更
2. spec 帮助减少多轮对话后的“上下文衰减”，保留那些无可变更的。Agent 是无状态的，因此在启动它们的时候，加载最高质量的上下文非常重要。
3. Spec 可以确保你的意图不被扭曲：人来定义问题、成功标准、约束条件等；agent 来做进一步详细的计划+执行。

Spec 撰写原则：
1. 主要是 high-level 的东西，比如目标，怎么验证是否成功，边界条件是啥；不要写太细节的东西，这些细节留给 agent 自己填充。
2. spec 第一部分：constitution：
   mission、tech stack、roadmap（每一个都做一个 md）
	1. mission：项目的愿景、受众、范围
	2. teck stack：关于项目开发和部署的共识，要使用什么语言，风格，设计模式，硬件环境等
	3. roadmap：living document，包含一系列阶段，每个阶段里包含了这个阶段要实现哪些 feature 的 待办事项。
3. spec 第二部分：feat spec：
   通过一个可重复的 loop （规划、实现、验证）来实现每个功能，在 loop 内都需要通过先写 feat spec 来确认实现；在每个 feature 实现的间隙，通过 replaning 重新规划。
	1. plan：一系列的 task groups
	2. requirement：针对这个 feat 的 scope，decisions，context
	3. validation：验证方法，这是 agent workflow 闭环的要点

Mission：项目背景，用户是谁，有哪些特色特点等。

Tech-stack：
* 某个接口的完整的 pipeline：比如如何发现拓扑，如何建立连接等。
*  所有 tables 的 database schema（固定下来的哈希表，可以存储一些固定不变的 pairs，比如必须要实现的函数接口 API contract 等，这种可以明确列举下来的东西）；
* Smoke test——对软件的关键功能进行的单元测试，它是在进行更深入的测试之前进行的一种快速测试。

Roadmap："roadmap.md for high-level implementation order, in very small phase of work"

**==最开始应该 “/clear” 调用 cc 的 skill，清理对话记录以及清空历史上下文，Agent 可以从之前写好的标准的 constitution 里获得需要的信息。==**

==**新建一个分支专门开发这个 feat**==

这个 Prompt：在 specs 下建立一个YYYY-MM-DD-feat-name 的文件夹，这个文件夹里包含三个 md：==计划（若干个numberd task groups）、要求（scope，decisions，context）、验证方法（怎么验证 impl 成功了且*可以被合并*）。==同时强制要求 agent 参考之前写的 constitution 里的两份文件。以及使用问询工具，询问用户做出关键决策。

 假如有新的需求要做，或者有什么需要变更的，requirement 和 validation 要保持一致，（要改就一起改）

总结一下：
1. 创建一个 feat 分支
2. 与 agent 沟通这个功能应该做什么
3. 把讨论的结果总结成 md（plan、requirement、validation）
4. review 这些 spec 文件
5. commit

---
下面是几个原则：

> Make the decisions before the agent starts guessing.

Without a spec, the agent has to infer intent from a short prompt.

With a spec, the agent can follow explicit decisions.

Clean context matters.
When every task runs in a fresh session, the agent starts with the spec and the current repo instead of a long conversation full of stale（过期的）assumptions.

Spec-driven development does not mean writing a giant plan and refusing to change it.

It means writing down the **current best decisions** before code starts.

When the agent discovers something new, **update the spec.**

The spec is useful because it creates a clear place to change the plan.

Without it, the plan is scattered across chat messages, diffs, and guesses.

对于比较复杂的项目，也可以一个一个做，一个一个提交，这样可以防止错误的累积

软件开发者最近一直在讨论“认知负债”，就是 ai 写代码太快了，导致人还没有理解 ai 写的代码，它就演化出新的版本了。为了让写代码的过程快速且易于控制，并且减少认知负债，Agent 对代码的变更应该是可以管理的。（就是你要知道它在干什么）

经过 review，确认功能开发完毕且功能正常之后，现在准备将这项工作标记为完成并 merge 我们的结果。

在多人协作的工程项目里，我觉得所有的 spec 应该作为共享文档类似的形式存在，任何人对它的变更都应该立即同步到所有开发者的仓库项目里，这代表了所有人对这个项目的共识，只有开发者达成了共识的前提下，开发者拥有的 agent 写出来的代码才不会互相冲突。同时，对 spec 的任意修改都应该非常小心，因为这是所有 agent 开发的唯一 truth 来源。或者也可以这样：spec 文档和代码一起，都使用 git 管理版本，每个人都在不同分支上开发，当 commit 涉及到 spec 改动的时候需要全员同步（感觉这样也比较麻烦）
或者接一个腾讯文档的 MCP？

Skill 也很重要且实用，我们可以开发一个 changelog skill 用来在每次 feat branch merge 到 main branch 的时候更新 CHANGELOG.md 用来在开发者之间，以及开发者和 agent 之间同步项目进度；也可以开发一个 validation skill，用于自动完成代码风格审查、设计模式审查、更新 README、编写测试等工作。

# JetBrain
## Introduction
Spec：一个详细的文档，讲清楚要构建什么。
之前是写代码，现在是写 spec，人的任务变成，如何把自己的意图变成清晰的 spec。写下 agent 尚未掌握的上下文信息。

SDD 的三个好处：
1. 通过对 spec 做小改动，实现大的代码变更
2. spec 帮助减少多轮对话后的“上下文衰减”，保留那些无可变更的。Agent 是无状态的，因此在启动它们的时候，加载最高质量的上下文非常重要。
3. Spec 可以确保你的意图不被扭曲：人来定义问题、成功标准、约束条件等；agent 来做进一步详细的计划+执行。

写 Spec 是一件需要思考的事情，这很难。必须由你来决定要构建什么样的产品、有什么样的功能、技术架构是什么？假如你不说清楚，agent 就会帮你做决定，导致偏差。

SDD 是在项目层面设定章程，来定义不可变的标准规则，然后**在开发功能的循环中**迭代，开发功能的每个循环都是独立的，在自己的分支上，计划、实施、验证。

新建项目里，可以和 agent 聊天来指定 spec；已有项目里，让 agent 阅读已有代码来确定 spec。

## Workflow overview

Spec 撰写原则：
1. 主要是 high-level 的东西，比如目标，怎么验证是否成功，边界条件是啥；不要写太细节的东西，这些细节留给 agent 自己填充。
2. spec 第一部分：constitution：
   mission、tech stack、roadmap（每一个都做一个 md）
	1. mission：项目的愿景、受众、范围
	2. teck stack：关于项目开发和部署的共识，要使用什么语言，风格，设计模式，硬件环境等
	3. roadmap：living document，包含一系列阶段，每个阶段里包含了这个阶段要实现哪些 feature 的 待办事项。

当 constitution 写完之后，通过一个可重复的 loop （规划、实现、验证）来实现每个功能。在每个 feature 实现的间隙，通过 replaning 重新规划。

Replan：修订章程 Constitution，更新路线图 Roadmap
## Creating the constitution

我们在和 agent 的对话中撰写 spec，而不是完全靠自己写 spec，ai 能力很强大，会给出很多你没想到的思路。

Constitution 应该足够详细， 告诉 Claude code 编程知识外的背景知识，主要包含三个：
1. mission.md
2. tech-stack.md
3. roadmap.md

一次性要求 agent 对话生成三份 constitution 的 Prompt（对于大型项目不推荐）：

### Mission.md
Prompt：识别出mission.md文档里任何需要澄清的项目，你必须使用 AskUserQuestion 工具

经过 agent 的检查，下面会出现好几个审查出来的问题，需要人提供 judge：

### Tech-stack.md
接下来是 tech-stack md，这份文档将关键的架构决策和 mission 文档分开 

让我们浏览一些需要包含的关键想法：
* 某个接口的完整的 pipeline：比如如何发现拓扑，如何建立连接等。
*  所有 tables 的 database schema（固定下来的哈希表，可以存储一些固定不变的 pairs，比如必须要实现的函数接口等，这种可以明确列举下来的东西）；
* Smoke test——对软件的关键功能进行的单元测试，它是在进行更深入的测试之前进行的一种快速测试。

在初步ai 生成之后，同样可以用这个 Prompt 再检查一次，向人提问。 

SDD works best with a **human-in-the-loop** approach，where you review small changes

### Roadmap.md
视频里没有明确介绍这部分内容怎么写，有一条 Prompt：
"roadmap.md for high-level implementation order, in very small phase of work"

对话完成后，生成三份 constitution：

### Human Review 
agent 漏了 target audience，这是可以接受的，因为它本来就不知道。**我们可以通过和 LLM 对话补充，而不是手动修改。**

在一开始就把这个 constitution 写好是非常重要的。最后把 Constitution commit 到仓库，这样它就成为项目里动态的一部分了。

## Feature Specification

开始 roadmap 里的第一个特性开发之前，还需要跟 ai 聊一聊

一个好的计划应该包含 方法、工作顺序以及如何验证成功。

**==最开始应该 “/clear” 调用 cc 的 skill，清理对话记录以及清空历史上下文，Agent 可以从之前写好的标准的 constitution 里获得需要的信息。==**

==**新建一个分支专门开发这个 feat**==

这个 Prompt：在 specs 下建立一个YYYY-MM-DD-feat-name 的文件夹，这个文件夹里包含三个 md：==计划（若干个numberd task groups）、要求（scope，decisions，context）、验证方法（怎么验证 impl 成功了且*可以被合并*）。==同时强制要求 agent 参考之前写的 constitution 里的两份文件。以及使用问询工具，询问用户做出关键决策。

 假如有新的需求要做，或者有什么需要变更的，requirement 和 validation 要保持一致，（要改就一起改）

总结一下：
1. 创建一个 feat 分支
2. 与 agent 沟通这个功能应该做什么
3. 把讨论的结果总结成 md（plan、requirement、validation）
4. review 这些 spec 文件
5. commit

## Feat Implementation
在清理了上下文之后，可以直接要求一次性搞定全部 task group（plan.md ）

对于比较复杂的项目，也可以一个一个做，一个一个提交，这样可以防止错误的累积

Agent 写了一部分代码后可以提前开始 review
## Feature validation
Focus your review on high-level concerns like **whether the feats work and reflect the spec** rather than details.

视频里举了一个例子，原因来源于 plan 的错误（Agent 的 misunderstand，也谈上不错误，就是和人的预想不一致，这种情况也很常见）因此需要和 Agent 对话进一步修改 plan，再通过 plan 让 ai 生成代码。

软件开发者最近一直在讨论“认知负债”，就是 ai 写代码太快了，导致人还没有理解 ai 写的代码，它就演化出新的版本了。为了让写代码的过程快速且易于控制，并且减少认知负债，Agent 对代码的变更应该是可以管理的。（就是你要知道它在干什么）

经过 review，确认功能开发完毕且功能正常之后，现在准备将这项工作标记为完成并 merge 我们的结果。

通过和 Agent 对话，在 roadmap 和 constitution 对应部分标记完成。

## Replanning

Spec versioning （Spec 的版本管理） 是一个不断发展的主题

Constitution 是活的文档，最佳实践是在独立的分支里对它进行更新，这样就可以追踪到它的哪个版本产生了哪些代码。

创建了一个replanning branch 来更新 constitution 里的 tech stack 

下一步，基于这次 constitution 的更新（新增了有关如何做 test），更新现有的 feat specs 和实现（也可以拆成两步，先更新 feat spec，再更新实现）

假如有一些新的需求，这个需求不大的话，直接在 replanning 阶段实现它是合理的。假如工作量较大的话，最好作为一个新的 feat phase 更新到 roadmap 里。

更新完了之后，不仅更新了代码，而且更新了spec 里的 tech-stack 和 feat spec，我们要做的是 review 这些变更。

在做完这一整套的变更之后，及时频繁的提交，可以防止 review 工作让大脑超负荷。

replanning 可以针对某个功能，或者整个项目，或者整个 SDD 的 workflow。

比如有一些非技术背景的人员想要监控项目的开发进度，需要在 workflow 里新增一个步骤：在每次开发完 feat branch 合并到主分支的时候更新一次 changelog。

这个时候可以引入 skill，大部分 Agent 都支持自定义 skill。Skill 特别适合那些可重复的，有特定上下文的工作流。因此，用 skill 来实现上面提到的“自动更新 changelog ”功能很合适，我们可以让 agent 来帮我们写一个“changelog skill”。

比如，个性化的 validation step 可能包含：更新readme，代码检查，代码格式化，设计模式检查，测试编写。可以把这些步骤打包成一个“validation skill”

在做完这一整套工作之后，commit……

## The second feature phase

AI fatigue （疲劳）

在完成上一个 feat 之后，清空上下文（创建一个新的 session 窗口），建立新的 feat 文件夹和 feat spec，完成 feat spec 之后，commit。

规划完成之后，开始实施。（也可以分步实施，保持每次 change 的规模可控）
impl 阶段完成后，也可以做一次 commit，一步一步来。

使用 sub-agent 可以保留主 agent 的上下文窗口，而不是污染它。

最后，这个 feat 做完之后，使用 changelog skill 

## Legacy support

现在开了一个新的 session 来模拟，如何在一个已有项目中 apply SDD：让 agent 从已有代码中逆向出 SDD 文件（constitution）

Constitution 可以让 agent 生成的代码和已有的代码风格保持一致。

之后做的事情和之前一样，也就是最开始的图，包括 feat 的plan、impl、validation，每个小步骤都要 review；feat 验证完之后，在开始下一个 feat 之前 replan（可能需要变更 roadmap） and commit。

---

# Youtube

https://github.com/owainlewis/youtube-tutorials/blob/main/tutorials/spec-driven-development/LESSON.md

Spec-driven development means you plan the work before you ask an AI agent to write code.

The spec is not a heavy process document.

It is a short, practical contract that tells the agent:

- what to build
- what not to build
- what constraints matter
- which files and patterns to follow
- how the work should be verified

The goal is simple:

> Make the decisions before the agent starts guessing.

Without a spec, the agent has to infer intent from a short prompt.

With a spec, the agent can follow explicit decisions.

```mermaid
flowchart LR
  Idea["Feature idea"] --> Spec["Write spec"]
  Spec --> Review["Review decisions"]
  Review --> Tasks["Split into tasks"]
  Tasks --> Work["Implement one task"]
  Work --> Verify["Test + review"]
  Verify --> Commit["Commit"]
  Commit --> Tasks

```

Clean context matters.

When every task runs in a fresh session, the agent starts with the spec and the current repo instead of a long conversation full of stale（过期的）assumptions.

一个 feat spec 模板示例：
```
# Feature Name

## Why

[1-2 sentences explaining the problem and why it matters now.]

## What

[Concrete deliverable.
Specific enough to verify when done.]

## Constraints

### Must

- [Required patterns, libraries, conventions]

### Must Not

- [No new dependencies unless specified]
- [Do not modify unrelated code]

### Out of Scope

- [Adjacent features we are explicitly not building]

## Current State

[What exists now.
This saves the agent from exploring blindly.]

- Relevant files: `path/to/file.ts`
- Existing patterns to follow

## Tasks

### T1: [Title]

What: [What to build]
Files: `path/to/file`, `path/to/test`
Verify: `command to run` or manual check

### T2: [Title]

What: ...
Files: ...
Verify: ...

## Validation

- `command to verify the full feature works`
- `npm test` or equivalent
- Manual check: [what to verify in UI/API]
```

## How to design a good task?

Good tasks are small, concrete, and verifiable.

Use this checklist:

| Rule                       | Why it matters                            |
| -------------------------- | ----------------------------------------- |
| One task per session       | Reduces context drift.                    |
| Small diff                 | Makes review possible.                    |
| Clear files                | Keeps the agent from wandering.           |
| Verification command       | Gives the agent and reviewer proof.       |
| Explicit out-of-scope list | Stops the agent adding adjacent features. |
## Planning Mod?
Many tools have planning mode.

That is useful, but it is not a replacement for a spec file.

A file has a few advantages:

- It can be reviewed before implementation.
- It can be committed with the code.
- It can be reused across fresh sessions.
- It can be attached to issues or PRs.
- It survives after the chat disappears.

Planning mode is a conversation.

A spec is an artifact.

You can use both.

Use planning mode to draft the spec, then save the final version as a file.

## This Is Not Waterfall

Spec-driven development does not mean writing a giant plan and refusing to change it.

It means writing down the **current best decisions** before code starts.

When the agent discovers something new, **update the spec.**

The spec is useful because it creates a clear place to change the plan.

Without it, the plan is scattered across chat messages, diffs, and guesses.