# AI 协作记录

| 项目 | 内容 |
| --- | --- |
| 项目名称 | 小组作业协作与互评系统 |
| 记录版本 | v1.0 |
| 记录日期 | 2026-12-26 |
| 使用工具 | Trae（AI 编程助手） |
| 协作规范 | [prompt_contract.md](../prompt_contract.md) |
| 关联 Issue | [#9](https://github.com/HI56110/peer-review-system/issues/9) |

---


1、从需求条款生成领域模块

| 字段 | 内容 |
| --- | --- |
| 上下文 | `src/types.ts` 数据契约、`prompt_contract.md` 全局规范、`README.md` 中 3.8 节 Given-When-Then |
| 提示词 | 在 `src/` 下实现 `rubric.ts`：量表各维度权重之和必须为 100；按维度给 1–5 分并加权计算总分；`requireComment` 为真时评语不可为空。严格使用 `src/types.ts` 中 `Rubric`、`RubricScores`、`Review` 已有字段，不得新增字段；全部为纯函数、返回新对象、不使用 `any`。同时产出 `tests/rubric.test.ts`，覆盖正常路径、边界值（1 分 / 5 分 / 权重和 100）与异常输入（维度缺失、分值越界、空评语）。 |
| AI 输出摘要 | 生成权重校验、加权计分、评语必填校验三个函数，并给出对应测试用例 |
| 人工判断 | 逻辑基本正确，但 AI 自行假设 `Review` 存在 `comment` 字段（见案例三），要求先改契约再继续 |
| 结果与证据 | `src/rubric.ts`、`tests/rubric.test.ts`（16 例全通过） |

**经验**：把「契约文件」作为上下文显式喂给 AI，比只用自然语言描述需求可靠得多。


2、从验收标准生成测试用例

| 字段 | 内容 |
| --- | --- |
| 上下文 | `README.md` 3.6 节的三条 Gherkin 场景、`src/task.ts` 已有实现 |
| 提示词 | 以 `README.md` 3.6 节的三条 Given-When-Then 为准，为 `src/task.ts` 生成单元测试，覆盖 `addTask`、`detectCycle`、`unmetDependencies`、`canStartTask`、`updateTaskStatus`、`orderByDependency`。测试名用 Given…When…Then…；必须覆盖正常路径、边界值、异常输入三类；不得修改或删除已有断言。 |
| AI 输出摘要 | 生成 21 个用例，覆盖前置未完成、依赖成环、任务重复 ID、拓扑排序等场景 |
| 人工判断 | 采纳。人工补充了「依赖指向不存在的任务 ID」这一场景 |
| 结果与证据 | `tests/task.test.ts`（21 例全通过） |

**经验**：AI 擅长把已写清楚的规则翻译成用例，补充异常场景仍需人工判断。

3、AI 幻觉与契约修正
| 字段 | 内容 |
| --- | --- |
| 现象 | AI 生成的校验逻辑直接读取 `review.comment` 判断是否为空，但 `types.ts` 中的 `Review` 根本没有 `comment` 字段 |
| 报错 | `tsc --noEmit` 报 `Property 'comment' does not exist on type 'Review'` |
| 根因 | 我在描述需求时只说了「评语必填」，没有把「互评记录需要承载评语」这个隐含前提写进类型契约，AI 在局部生成时自行脑补了一个字段 |
| 处理方式 | 没有在 `rubric.ts` 里绕过检查，而是回到契约层：给 `Review` 增加可选字段 `comment?: string`，单独提交 `feat(types): 互评记录支持可选评语`（提交 `8d1c022`），再让 `rubric.ts`、`selfReview.ts` 与 Web 互评表单对齐到该契约 |
| 结果与证据 | 类型检查恢复通过；后续所有涉及评语的模块均引用同一字段 |

4、用 AI 定位一个真实质量缺陷

| 字段 | 内容 |
| --- | --- |
| 上下文 | 汇报材料目录被 ESLint 扫描，`npm run lint` 报 5303 个 error |
| 提示词 | 以下是本地 `npm run lint` 的完整输出：`✖ 5303 problems (5303 errors, 0 warnings)` 及逐行明细。任务：先复现并统计错误来源（按目录与规则归类），判断这是配置问题还是代码问题；再给出最小修复方案，并明确说明不该改动哪些范围，不要顺手重构无关代码。 |
| AI 输出摘要 | 定位到错误全部来自 `midterm-deck/_shared/` 下 7 个第三方或生成脚本，判断为 ESLint 忽略清单遗漏，给出两行配置修改建议 |
| 人工判断 | 采纳配置修改；但否决了 AI 建议的「同时把检查范围收窄到源码目录」，理由是改动面大于缺陷本身，转为后续改进项 |
| 结果与证据 | Issue [#7](https://github.com/HI56110/peer-review-system/issues/7) → PR [#8](https://github.com/HI56110/peer-review-system/pull/8) → 合并提交 `86781c1`；详见 [review-log.md](./review-log.md) |


### 可复用的提示词模式

以下是本项目总结出的三类有效指令结构，供后续复用：

**模式一：契约约束型（写代码）**

```text
角色：你是受约束的初级工程师，遵守 prompt_contract.md。
上下文：@src/types.ts（契约）、@src/xxx.ts（相邻模块）
任务：实现 <功能>，只允许使用契约中已定义的字段。
约束：纯函数、不可变、不使用 any、不新增依赖。
输出：代码 + 对应单元测试 + 说明改动了哪些文件及原因。
```

**模式二：验收驱动型（写测试）**

```text
上下文：@README.md 第 3.x 节 Given-When-Then 场景
任务：为 <模块> 生成单元测试。
要求：测试名用 Given…When…Then…；必须覆盖正常路径、边界值、异常输入三类；
      不得修改或删除已有断言。
```

**模式三：诊断优先型（修缺陷）**

```text
上下文：<报错输出原文>
任务：先复现并统计错误来源，判断是配置问题还是代码问题；
      再给出最小修复方案，明确不改动哪些范围。
要求：不要顺手重构无关代码。
```


###  AI 参与度统计

| 阶段 | AI 参与程度 | 说明 |
| --- | --- | --- |
| 需求分析 | 低 | 功能范围与「不做什么」由本人决定，AI 仅协助整理成 Gherkin 格式 |
| 软件设计 | 中 | 分层与契约设计由本人确定，AI 协助补全模块职责表 |
| 编码实现 | 高 | 领域模块与 Web 渲染代码大部分由 AI 生成 |
| 测试编写 | 高 | 用例骨架由 AI 生成，异常场景由人工补充 |
| 代码审查 | 低 | 审查意见与处理判断由本人完成 |
| 缺陷修复 | 中 | AI 提供诊断与方案，取舍由本人决定 |

综合估算：**AI 贡献约 65% 的代码与测试，人工投入约 35%，集中在需求定义、契约设计、审查与取舍判断**。

