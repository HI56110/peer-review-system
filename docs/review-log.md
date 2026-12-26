# 代码审查与缺陷闭环记录

> 本文记录本项目在「版本管理 → 软件测试 → 质量保障」阶段真实发生的代码审查与缺陷处理过程，
> 所有编号、链接与结论均可在公开仓库中复核。

- 仓库：<https://github.com/HI56110/peer-review-system>
- 记录范围：2026-12-15 至 2026-12-26

---

## 1. 缺陷处理总览

| 编号 | 标题 | 类型 | 严重程度 | 状态 | 处理方式 |
| --- | --- | --- | --- | --- | --- |
| [#7](https://github.com/HI56110/peer-review-system/issues/7) | 本地 ESLint 门禁失效：汇报材料目录导致 `npm run lint` 报 5303 个 error | 质量保障缺陷 | 中（阻塞本地提交前检查） | 已关闭 | 分支 `fix/7-eslint-ignore-build-artifacts` → PR [#8](https://github.com/HI56110/peer-review-system/pull/8) → 合并 |

---

## 2. 缺陷 #7 完整闭环

### 2.1 发现场景

在准备课程汇报材料时，本地新增了 `midterm-deck/`（汇报页面生成产物）与
`.trae-html-share-packages/`（编辑器生成的共享资源副本）。执行提交前检查时发现质量门禁失败。

> 该缺陷是开发过程中真实暴露的问题，而非事后补记；Issue、分支、提交、PR、审查评论、CI 运行
> 在仓库中均有独立时间戳可查。

### 2.2 现象与复现

```powershell
npm run lint
# ✖ 5303 problems (5303 errors, 0 warnings)
# 退出码 1
```

涉及 7 个文件，全部为汇报材料的第三方或生成脚本：

```text
midterm-deck/_shared/animations/fx-runtime.js
midterm-deck/_shared/chart.umd.min.js
midterm-deck/_shared/echarts-theme-sync.js
midterm-deck/_shared/echarts.min.js
midterm-deck/_shared/hljs/hljs-core.min.js
midterm-deck/_shared/hljs/hljs-javascript.min.js
midterm-deck/_shared/runtime.js
```

报错类型集中在 `no-undef`（`window`、`document`、`module` 等浏览器/CommonJS 全局对象未声明）
与 `@typescript-eslint/no-unused-expressions`（压缩代码的表达式写法不被规则接受）。

### 2.3 影响分析

| 影响点 | 说明 |
| --- | --- |
| 本地质量门禁失效 | 提交前无法通过 `npm run lint`，只能依赖 CI 兜底，反馈周期变长 |
| 主干稳定性风险 | 产物目录当时未被 `.gitignore` 忽略，一旦误提交，CI 的 lint 步骤必然失败 |
| 团队成员一致性 | 产物目录只存在于本机工作区，其他环境不存在，造成「本机能过、别人无法复现」的偏差 |

需要特别说明：**CI 此前一直是通过状态**，因为这些目录从未被提交，
GitHub 侧的检查扫不到它们。所以该缺陷的准确定性是「本地门禁失效 + 缺少误提交防护」，
而不是「CI 曾经失败」。这一点在汇报时不应夸大。

### 2.4 根因定位

检查 [eslint.config.js](../eslint.config.js) 的 `ignores` 配置，只覆盖了
`dist/`、`coverage/`、`node_modules/`、`web/build/` 四个构建产物目录，
未覆盖汇报材料目录与其依赖的第三方运行时，也未忽略编辑器生成的资源副本；
同时 [.gitignore](../.gitignore) 中缺少对应条目。

根因归纳：**质量门禁的排除清单是「按需追加」而非「按源码边界定义」，新增非源码目录时容易漏配。**

### 2.5 修复方案

| 文件 | 改动 | 理由 |
| --- | --- | --- |
| [eslint.config.js](../eslint.config.js) | `ignores` 增加 `midterm-deck/**`、`.trae-html-share-packages/**` | 汇报材料及第三方运行时不属于产品源码，不应参与静态检查 |
| [.gitignore](../.gitignore) | 增加 `.trae-html-share-packages/` | 编辑器生成的共享资源副本不纳入版本管理 |

### 2.6 验证结果

在 `fix/7-eslint-ignore-build-artifacts` 分支上依次执行：

| 检查项 | 命令 | 修复前 | 修复后 |
| --- | --- | --- | --- |
| 代码检查 | `npm run lint` | 5303 error，退出码 1 | 0 问题，退出码 0 |
| 类型检查 | `npm run typecheck` | 通过 | 通过 |
| 单元测试 | `npm test` | 15 套件 / 177 用例通过 | 15 套件 / 177 用例通过 |
| 持续集成 | GitHub Actions `质量门禁（Node 20.x）` | — | 通过（PR #8 检查项 success） |

### 2.7 闭环路径

```text
Issue #7（缺陷登记，含 Given-When-Then 验收标准）
  → 分支 fix/7-eslint-ignore-build-artifacts
  → 提交 c25b52f（fix(lint): 忽略汇报材料与编辑器产物目录，修复本地质量门禁失败）
  → PR #8（Closes #7，CI 质量门禁通过）
  → 行内代码审查意见 2 条 + 处理结果 2 条
  → 合并（merge commit 86781c1）
  → Issue #7 自动关闭
```

- PR：<https://github.com/HI56110/peer-review-system/pull/8>
- 合并提交：`86781c1`
- Issue 关闭时间：2026-12-26

---

## 3. 代码审查记录

### 3.1 审查意见与处理结果

审查在 PR #8 的 `Files changed` 页面以行内评论（review comment）形式提出，
审查结论类型为 `Comment`（仓库仅有一名作者，GitHub 不允许作者批准自己的 PR）。

| 序号 | 位置 | 意见等级 | 审查意见 | 处理结果 |
| --- | --- | --- | --- | --- |
| 1 | `.gitignore` 第 23 行 | P2 | 只忽略了 `.trae-html-share-packages`，未忽略 `midterm-deck`。若该目录只保留本地不提交，其他机器 clone 后并不存在，是否造成「本机能通过、别人无法复现」的环境不一致？ | 不采纳。`midterm-deck` 是汇报材料，后续可能作为过程性文件提交，保留在工作区、不纳入版本管理更合适；已在 PR 描述中说明该目录不参与质量门禁 |
| 2 | `eslint.config.js` 第 14 行 | P1 | 目前只是把第三方 `min.js` 排除在 lint 之外。建议确认 ESLint 检查范围是否应收窄到 `src/tests/web/scripts`，从「排除产物」改为「只检查源码」，这样以后新增其他产物目录时不容易再次漏配。 | 本次不采纳，理由是改动面大于缺陷本身。已记录为后续改进项，待交付材料补齐后再评估是否把检查范围收窄到 `src/tests/web/scripts` |

### 3.2 审查有效性说明

- 意见 1 指向的是一致性风险，属于「可复现性」维度的检查；
- 意见 2 指向的是根因层面的设计问题，并非本次缺陷的直接诱因，因此判定为改进项而非阻塞项；
- 两条意见均由作者本人以审查者视角提出并逐条回复，属于单人项目的替代做法。
  **如实说明：这不是双人互审，审查独立性强于无审查，但弱于他人审查。**

---

## 4. 历史 PR 与审查覆盖情况

| PR | 标题 | 合并时间 | 审查记录 |
| --- | --- | --- | --- |
| [#1](https://github.com/HI56110/peer-review-system/pull/1) | feat: 实现小组作业协作与互评系统（领域库 + CLI + Web 仪表盘） | 2026-12-15 | 无正式审查意见 |
| [#3](https://github.com/HI56110/peer-review-system/pull/3) | docs: 移除工作流架构与工具链清单章节及相关文件 | 2026-12-16 | 无正式审查意见 |
| [#4](https://github.com/HI56110/peer-review-system/pull/4) | docs: 任务四反思报告 + 补全 README 交付物 | 2026-12-16 | 无正式审查意见 |
| [#5](https://github.com/HI56110/peer-review-system/pull/5) | docs: README 新增工作流架构图与工具链清单 | 2026-12-16 | 无正式审查意见 |
| [#6](https://github.com/HI56110/peer-review-system/pull/6) | docs: AI 编程助手由通义灵码更正为 Trae | 2026-12-16 | 无正式审查意见 |
| [#8](https://github.com/HI56110/peer-review-system/pull/8) | fix(lint): 忽略汇报材料与编辑器产物目录，修复本地质量门禁失败 | 2026-12-26 | 2 条行内意见 + 2 条处理结果，3 条 Review 记录 |

**流程改进结论**：前期 PR 侧重于「合入」而非「审查」，是本流程执行中真实存在的薄弱环节。
从 PR #8 起，将「行内审查意见 + 逐条处理结果」固化为此后每个 PR 的必填项。

---

## 5. 遗留问题与后续计划

| 编号 | 问题 | 来源 | 处理计划 |
| --- | --- | --- | --- |
| R-01 | ESLint 检查范围仍为「排除产物」而非「只检查源码目录」 | 审查意见 2 | 交付材料补齐后，将 `files` 收窄到 `src/`、`tests/`、`web/`、`scripts/` |
| R-02 | 执行 `npm test` 时 Jest 报 `A worker process has failed to exit gracefully` | 本地测试观察 | 存在未及时释放的句柄或定时器，不影响用例通过；后续用 `--detectOpenHandles` 定位 |
| R-03 | 单人项目缺少他人审查 | 流程现状 | 通过 GitHub Issue / PR 模板与自审清单部分弥补，如实记录局限 |
