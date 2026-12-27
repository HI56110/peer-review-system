# 小组作业协作与互评系统

> **现代软件工程课程大作业 ·AI 时代的软件开发工作流构建与实践**
> 
> 一套基于 **VS Code + Git + GitHub + Trae + Jest + GitHub Actions** 的 AI 原生开发工作流落地项目。

本项目在一套打通的工具链上完成了一个微型系统：**小组作业协作与互评系统**。它支持从组队分工到互评打分的全流程闭环——包括组队与角色权限、任务依赖看板、分阶段交付与迟交扣分、自定义量表互评、自评与互评对照、异常互评检测，以及可视化过程报告的生成与导出，全部核心逻辑均有单元测试覆盖，并由 GitHub Actions 持续集成守护。

---

## 一、工作流架构图与阶段说明

### 1.1 工作流架构图

![AI 原生软件工程工作流](./workflow_diagram.svg)

### 1.2 各阶段详细设计



#### 阶段一：需求分析与契约化（Prompt as Contract）

**核心目标**：将模糊的自然语言需求转化为 AI 可理解、可执行、可验证的任务契约。

| 维度 | 具体内容 |
| --- | --- |
| 输入 | 用户自然语言需求、业务场景、功能目标、技术约束 |
| 操作 | AI 拆解需求、识别功能模块、生成 Prompt、数据契约与验收标准（本项目以 TypeScript 类型替代 JSON Schema；无后端故无 API 规范）；人类审核需求边界和业务逻辑 |
| 输出 | 需求文档 `docs/spec.md`、Prompt Contract、数据契约 `src/types.ts`、功能清单、验收标准 |
| 验收条件 | 需求无明显歧义；功能范围明确；输入输出和异常情况有定义；每项核心功能均有可验证的验收标准 |

- **AI 角色**：需求分析师，将自然语言转化为结构化任务。
- **人类角色**：产品负责人，确认需求真实性、合理性和优先级。
- **阶段验收重点**：开发人员和 AI 对任务的理解是否一致。

#### 阶段二：原型与设计（AI-Assisted Prototyping）

**核心目标**：利用 AI 快速验证产品想法，降低设计和开发试错成本。

| 维度 | 具体内容 |
| --- | --- |
| 输入 | 需求文档、功能清单、数据结构、用户使用场景 |
| 操作 | AI 根据需求生成 UI 草图、页面布局、交互原型和初步代码；人类体验原型并调整设计 |
| 输出 | 线框原型、页面结构图、技术架构方案（本项目见 [docs/prototype.svg](./docs/prototype.svg) 与 [docs/design.md](./docs/design.md)） |
| 验收条件 | 核心页面完整；主要交互流程可运行；页面设计符合需求；技术方案具备可实现性 |

- **AI 角色**：原型设计助手，快速生成界面和交互方案。
- **人类角色**：设计决策者，确认页面布局、交互逻辑和用户体验。
- **可使用工具**：Figma、Excalidraw。
- **阶段验收重点**：原型能否完整呈现核心功能和用户操作流程。

#### 阶段三：实现阶段（核心开发）

**核心目标**：以 VS Code 为本地开发环境，建立 AI 结对编程模式。

| 维度 | 具体内容 |
| --- | --- |
| 输入 | 需求契约、UI 原型、技术架构、API 接口规范 |
| 操作 | 人类在 VS Code 中分解开发任务；AI 阅读项目上下文并生成代码、补全代码、解释代码和定位 Bug；人类审查代码并进行本地运行、调试 |
| 输出 | 界面代码、领域模块及可运行的初步版本（本项目为纯前端 + 命令行工具，无后端与数据库） |
| 验收条件 | 代码符合需求契约；核心功能可以运行；接口正常；无阻断性错误；代码通过人工审查 |

- **AI 角色**：结对编程助手，负责代码生成、补全、调试和重构建议。
- **人类角色**：软件工程师，负责架构决策、代码审查、运行验证和修改确认。
- **阶段验收重点**：不仅要看代码是否生成，还要看代码能否真正运行并实现需求。

**本地开发循环**：

1. 人类明确开发任务，向 AI 提供需求和项目上下文。
2. AI 生成代码或提出修改方案。
3. 人类审查 AI 修改内容，确认是否接受。
4. 在 VS Code 终端运行项目，进行本地调试。
5. 发现问题后，AI 辅助定位，人类确认修复方案。
6. 功能通过本地验证后，提交 Git。

#### 阶段四：版本控制与协作（Git / GitHub）

**核心目标**：利用 Git 和 GitHub 实现代码版本管理、团队协作和变更追踪。

| 维度 | 具体内容 |
| --- | --- |
| 输入 | 本地开发代码、功能模块、提交记录、团队协作任务 |
| 操作 | 使用 Git 创建 feature 分支、提交代码并推送 GitHub；AI 辅助生成 Commit Message、PR 描述和代码审查建议；人类审核 PR、解决冲突并决定合并 |
| 输出 | Git 版本记录、远程代码仓库、Pull Request、经过审核的代码版本 |
| 验收条件 | 提交记录清晰；分支管理规范；代码变更可追溯；PR 审核通过；合并不存在未解决的冲突 |

- **AI 角色**：协作助手，帮助总结代码变更、分析冲突和发现潜在问题。
- **人类角色**：代码管理者，负责分支策略、代码审核和最终合并决策。
- **阶段验收重点**：代码是否安全、规范、可追踪，团队成员是否能够协同开发。

**分支策略**：

| 分支 | 用途 |
| --- | --- |
| `main` | 稳定版本，只合并通过审核和测试的代码 |
| `develop` | 日常开发集成分支（本项目为单人作业，实际以 `main` + 功能分支为主，未启用 `develop`） |
| `feat/*` | 具体功能开发分支（本项目实际使用，如 `feat/3-peer-review-cli`） |
| `fix/*` | 问题修复分支 |

#### 阶段五：测试与质量保障（AI Testing + CI）

**核心目标**：利用 AI 辅助测试用例生成，并通过 CI 自动化流水线持续验证代码质量。

| 维度 | 具体内容 |
| --- | --- |
| 输入 | 功能代码、需求契约、验收标准、测试环境 |
| 操作 | AI 根据功能逻辑生成单元测试、边界测试和异常测试；人类检查测试覆盖情况；GitHub Actions 在 PR 创建或更新时自动运行类型检查、Lint、测试、覆盖率与构建（本项目未接入依赖安全扫描） |
| 输出 | 测试用例、测试报告、代码质量报告、CI 执行结果 |
| 验收条件 | 核心功能测试通过；关键边界情况得到覆盖；CI 检查全部通过；无未解决的严重缺陷 |

- **AI 角色**：测试辅助工程师，生成测试用例、分析错误和提供修复建议。
- **人类角色**：质量审核者，判断测试是否充分、修复是否正确、是否达到交付要求。
- **阶段验收重点**：软件不仅能够运行，而且能够通过系统化测试证明其主要功能符合预期。

**CI 介入时机**：

1. 本地开发阶段：每次功能修改后运行本地测试。
2. PR 阶段：提交或更新 Pull Request 时自动触发 CI。
3. 主分支合并阶段：再次执行完整测试和构建检查。

#### 阶段六：软件交付（Software Delivery）

**核心目标**：将经过开发和测试的软件转化为用户可以实际安装、部署和使用的完整产品。

| 维度 | 具体内容 |
| --- | --- |
| 输入 | 通过测试的代码版本、构建配置、部署环境、测试报告、软件需求文档 |
| 操作 | AI 辅助生成构建脚本、部署配置和使用说明；自动执行构建并产出部署产物（本项目产物为静态文件，不含安装包）；人类检查部署环境、配置参数，执行部署，并进行实际使用验证 |
| 输出 | 可运行的软件产品或可访问的部署版本（本项目为静态站点）、部署说明、使用说明 |
| 验收条件 | 软件可以成功构建；能够按照说明完成安装和部署；核心功能正常运行；用户能够根据使用手册完成基本操作；交付文档完整 |

- **AI 角色**：交付辅助工程师，负责生成构建配置、部署脚本、环境配置模板和技术文档。
- **人类角色**：发布负责人，负责部署决策、环境检查、实际运行验证和最终交付验收。

**交付流程**：

1. **软件构建**：AI 辅助生成构建脚本，执行打包，形成可运行的软件版本。
2. **安装与部署**：配置运行环境、依赖和数据库，完成本地或服务器部署。
3. **编写交付文档**：AI 辅助生成安装说明、部署指南、用户操作手册和版本说明。
4. **人工验收与正式交付**：在目标环境中实际安装和运行，验证功能，并检查交付文档是否完整、准确。

> **本项目落点**：阶段一对应 `docs/spec.md` 与 Issue 模板；阶段二对应 `docs/design.md` 的架构图与接口；阶段三对应 `src/`、`web/`；阶段四对应 6 个分支与 9 个 PR；阶段五对应 `tests/`、`.github/workflows/ci.yml` 与 `docs/test-report.md`；阶段六对应 [第七节](#七部署与线上访问) 的线上地址与部署说明。


### 1.3 阶段推进规则

- **门禁式推进**：当前阶段的验收条件未满足，不进入下一阶段；验收失败则回到本阶段修正。
- **契约先行**：设计阶段先冻结 `types.ts`，编码阶段不得擅自新增字段；确需变更时先改契约并同步测试。
- **缺陷回灌**：验收或线上暴露的缺陷，先登记 Issue，修复后补测试用例，避免同类问题复发。
- **记录留痕**：不补造历史记录；没有真实发生的过程不写入文档，文档中的每个结论都能在提交、PR 或 CI 记录中复核。

---

## 二、工具链清单

| 阶段 | 能力与选型 | 自动化 / 人工分界 | 仓库中的落点 |
| --- | --- | --- | --- |
| ① 需求分析<br>（1.2 阶段一） | 需求与任务管理：**GitHub Issues**，Issue 模板内置 Given-When-Then 验收标准；需求拆解与改写：**Trae** | 人工决定需求范围、优先级与业务规则；AI 辅助查漏、补边界场景并改写为可验证契约 | `docs/spec.md`、`.github/ISSUE_TEMPLATE/` |
| ② 软件设计<br>（1.2 阶段二） | 架构与接口草稿：**Trae**；类型契约：**TypeScript**（以类型定义替代 JSON Schema，无后端故无 API 规范）；图稿：绘图工具 + SVG | 人工定架构、模块边界与取舍，并冻结契约；AI 生成架构图、接口草稿与界面原型 | `docs/design.md`、`src/types.ts`、`workflow_diagram.svg`、`docs/prototype.svg` |
| ③ 编码实现<br>（1.2 阶段三） | 开发环境：**VS Code / Trae IDE**；AI 结对编程：**Trae**（AI 原生 IDE，上下文含 `prompt_contract.md`）；语言与运行时：**TypeScript（`strict`，禁 `any`）+ Node.js ≥ 18**；静态检查：**ESLint 9（flat config）+ tsc**；界面层：**原生 TypeScript + ES Module（零依赖）** | AI 生成代码、补全与重构建议；人工审契约、审实现、拒绝不合理改动，并在本地运行调试 | `src/`、`web/`、`tsconfig.json`、`tsconfig.web.json`、`eslint.config.js`、[CONTRIBUTING.md](./CONTRIBUTING.md) |
| ④ 版本管理<br>（1.2 阶段四） | **Git + GitHub PR**（Merge commit 保留细粒度历史）；规范：**Conventional Commits** + PR 模板 + 分支策略 | 人工审查、批准合并并解决冲突；AI 只产出提交信息与 PR 描述草稿，**不执行 push、不合并** | 6 个分支（`feat/*`、`docs/*`）、8 个 PR、2 个 tag、`.github/pull_request_template.md`、`CONTRIBUTING.md`、`docs/review-log.md` |
| ⑤ 软件测试<br>（1.2 阶段五） | 测试框架：**Jest + ts-jest**，用例位于 `tests/*.test.ts` 并按 Given-When-Then 命名；覆盖率：`jest --coverage`（text + lcov） | 单元测试与覆盖率数据由命令自动产出；测试是否充分、边界与异常是否覆盖，由人工判定 | `tests/`、`jest.config.js`、`docs/test-report.md`、`docs/acceptance.md` |
| ⑥ 质量保障<br>（1.2 阶段五） | CI 流水线：**GitHub Actions**，PR 触发 `typecheck → lint → test --coverage → build:web`；门禁规则见第十节 | CI 全自动执行并以红灯阻断合并；缺陷定级、修复决策与是否放行由人工做 | `.github/workflows/ci.yml`、`docs/review-log.md`、第十节质量门禁 |
| ⑦ 软件交付<br>（1.2 阶段六） | 构建：`npm run build:web`（`tsc -p tsconfig.web.json` + ESM 后缀修正脚本）；本地预览：`scripts/serve.js`（Node 原生 `http`）；托管：静态站点平台 | 构建与产物生成可脚本化、可重复执行；发布动作、环境检查与线上功能验收由人工触发 | 第七节线上地址与部署步骤、`web/build/`（构建产物，不入库） |

**两项横跨全阶段的约束**：

| 类别 | 选型 | 作用范围 |
| --- | --- | --- |
| 开发环境 | VS Code + Git + GitHub | ①–⑦ 全流程的基础环境，本地编辑、版本控制与远程协作均依赖于此 |
| 全局 AI 规范 | [prompt_contract.md](./prompt_contract.md) | 约束 ①–④、⑥ 中 AI 的行为边界：技术栈不可擅改、契约不可绕过、禁止刷绿测试、禁止伪造 CI 结果 |

**自动化分界的总体原则**：凡是**可判定、可重复**的检查（类型、格式、测试、构建、CI 状态）一律交给工具自动执行并让其失败即阻断；凡是**需要取舍**的判断（需求范围、架构选型、测试充分性、缺陷严重度、是否发布）一律保留在人工。AI 在每一阶段只做"生成与建议"，写操作与合入决策始终由人完成。

---
## 三、需求契约（Given-When-Then）

本项目采用**契约驱动**：每个功能在实现前先明确验收标准，单元测试与之一一对应。

### 功能模块一览

| 模块 | 源文件 | 关键能力 |
| --- | --- | --- |
| 成员管理 | `member.ts` | 添加、查找、存在性校验 |
| 组内互评 | `peerReview.ts`、`groupReview.ts` | 禁止自评、禁止重复评价、分值 1-5 |
| 综合得分与排名 | `score.ts` | 排名、平均分、互评完成率 |
| 组队与角色权限 | `team.ts`、`permission.ts` | 人数上下限、组队截止时间、角色轮换与最小权限 |
| 任务依赖看板 | `task.ts` | 子任务层级、前置依赖、环检测、可开工判定 |
| 分阶段交付 | `milestone.ts` | 初稿/中期/终稿/答辩 PPT、迟交按天扣分 |
| 自定义互评量表 | `rubric.ts` | 自定义维度与权重、加权计分、评语必填 |
| 互评防刷 | `anomaly.ts` | 全满分 / 全最低分 / 分数雷同标记 |
| 自评对照 | `selfReview.ts` | 自评提交、自评与互评差值 |
| 可视化报告 | `report.ts` | 排名表、内联 SVG 柱状图、自评对照表 |

### 3.1 成员管理

```gherkin
Scenario: 添加合法成员
  Given 小组中尚无同名成员
  When  执行 add-member 添加「李四」
  Then  成员列表新增一条记录，并持久化到 data/group.json

Scenario: 拒绝重复姓名
  Given 已存在名为「张三」的成员
  When  再次添加姓名「张三」
  Then  返回「成员姓名重复」错误，且不写入数据
```

### 3.2 提交互评

```gherkin
Scenario: 正常提交互评
  Given 张三(m1) 与 李四(m2) 均在本组
  When  张三对李四提交互评，三维度均为 4 分
  Then  记录一条互评并持久化

Scenario: 禁止自评
  Given 成员 m1 存在
  When  m1 对 m1 提交互评
  Then  返回「禁止自评」错误

Scenario: 分值越界
  Given 合法成员
  When  提交 contribution=6 的互评
  Then  返回「分数必须为 1-5」错误
```

### 3.3 综合得分与排名

```gherkin
Scenario: 计算综合得分
  Given 李四收到两条互评，各自平均分分别为 5 与 3
  When  执行 report
  Then  李四综合得分为 4，排名第一

Scenario: 暂无评价者
  Given 张三尚未收到任何互评
  When  执行 report
  Then  张三显示「暂无评价」，排名记为「-」
```

### 3.4 结果看板

```gherkin
Scenario: 生成看板
  Given 已有成员与互评数据
  When  执行 report
  Then  生成 report.html，包含排名表与统计信息
  And   成员姓名中的 HTML 标签被转义，不会被注入执行
```

### 3.5 组队与角色权限

```gherkin
Scenario: 人数越界拒绝建组
  Given 组队规则为 2-6 人
  When  试图用 1 名成员创建小组
  Then  返回「小组人数必须在 2-6 人之间」错误

Scenario: 超过组队截止时间
  Given 组队截止时间为 2026-10-01T00:00:00Z
  When  在 2026-10-02 提交组队
  Then  返回「已超过组队截止时间」错误

Scenario: 角色轮换
  Given 张三(m1) 担任组长
  When  将组长转给李四(m2)
  Then  角色表中组长只保留 m2

Scenario: 最小权限
  Given 一名普通成员
  When  尝试分配角色或修改他人任务
  Then  返回 PermissionError
```

### 3.6 任务依赖看板

```gherkin
Scenario: 前置任务未完成不能开工
  Given 任务 t2 依赖 t1，且 t1 未完成
  When  将 t2 置为进行中
  Then  返回「前置任务未完成」错误

Scenario: 完成前置任务后推进
  Given t1 已完成
  When  将 t2 置为已完成
  Then  t2 状态更新成功

Scenario: 依赖成环被拒绝
  Given a 依赖 b 且 b 依赖 a
  When  新增任务或执行拓扑排序
  Then  返回「任务依赖存在循环」错误
```

### 3.7 分阶段交付与迟交扣分

```gherkin
Scenario: 按时提交不扣分
  Given 初稿截止 2026-05-01，每日扣 5 分
  When  在 2026-04-30 提交
  Then  交付得分 100

Scenario: 迟交按天扣分
  Given 同一节点，迟交不足一天按一天计
  When  在 2026-05-03 提交（迟交 2 天）
  Then  扣 10 分，得分 90，且得分下限为 0

Scenario: 重复提交同一节点
  Given 某成员已提交过初稿
  When  再次提交初稿
  Then  返回「已提交过」错误
```

### 3.8 自定义互评量表

```gherkin
Scenario: 权重必须合计 100
  Given 量表维度权重合计为 90
  When  校验量表
  Then  返回「维度权重之和必须为 100」

Scenario: 加权计分
  Given 默认量表（态度 20 / 质量 40 / 沟通 20 / 准时 20）
  When  各维度依次打 5、4、3、2 分
  Then  加权总分为 72

Scenario: 评语必填
  Given 量表开启评语必填
  When  提交空评语
  Then  返回「要求填写评语」错误
```

### 3.9 互评防刷与自评对照

```gherkin
Scenario: 全部满分被标记
  Given 张三给两位队友都打 5 分
  When  执行异常检测
  Then  产生 all-max 标记，仅供教师复核，不改变得分

Scenario: 单条互评不判定异常
  Given 仅有一条互评
  When  执行异常检测
  Then  不产生任何标记

Scenario: 自评与互评对照
  Given 李四自评 5 分，队友互评 4 分
  When  生成对照
  Then  差值为 +1，且自评默认匿名展示
```

### 3.10 可视化报告

```gherkin
Scenario: 得分柱状图
  Given 已有成员与互评数据
  When  执行 report
  Then  输出内联 SVG 柱状图与排名表

Scenario: 自评对照表
  Given 传入自评数据
  When  渲染报告
  Then  追加「自评与互评对照」表，匿名自评显示为「匿名成员」
```

---

## 四、快速开始

### 4.1 环境要求

| 项 | 版本 / 要求 | 说明 |
| --- | --- | --- |
| 运行环境 | Node.js ≥ 18（实际验证 v26.13.0）、npm ≥ 9 | 无其他运行时依赖，不需要数据库与服务器 |
| 操作系统 | Windows / macOS / Linux | 本项目在 Windows 上开发与验收 |
| 编辑器 | VS Code 或 Trae IDE | 推荐编辑器设置见仓库内 `.vscode/` |
| Git | ≥ 2.30 | 分支策略与提交规范见 [CONTRIBUTING.md](./CONTRIBUTING.md) |
| AI 助手 | Trae | 以 [prompt_contract.md](./prompt_contract.md) 作为全局协作规范 |
| CI | GitHub Actions（`ubuntu-latest` + Node 20.x） | 云端运行，本地无需额外安装 |

### 4.2 本地验证

```bash
npm install          # 安装依赖
npm run typecheck    # 类型检查
npm run lint         # 代码检查
npm test             # 单元测试
npm run test:coverage
npm run web          # 编译并启动 Web 界面（http://localhost:5173）
```

全部通过即代表本地环境配置成功。

---

## 五、命令行使用说明（CLI）

系统以命令行工具形式运行：数据保存在 `data/group.json`，结果看板输出到 `report.html`。

```bash
# 添加成员（ID 省略时自动生成，如 m1、m2）
npm run cli -- add-member 张三
npm run cli -- add-member 李四

# 列出全部成员
npm run cli -- members

# 提交互评：三个维度（贡献度 / 协作度 / 产出质量）各 1-5 分
npm run cli -- review --reviewer m1 --reviewee m2 \
  --contribution 5 --collaboration 4 --quality 5

# 生成 HTML 结果看板并打印排名
npm run cli -- report
```

一次完整的演示：

```bash
npm run cli -- add-member 张三
npm run cli -- add-member 李四
npm run cli -- add-member 王五
npm run cli -- review --reviewer m1 --reviewee m2 --contribution 5 --collaboration 5 --quality 4
npm run cli -- review --reviewer m3 --reviewee m2 --contribution 4 --collaboration 4 --quality 4
npm run cli -- report   # 打开生成的 report.html 查看看板
```

---

## 六、Web 界面（可交互演示）

命令行之外，系统还提供一套浏览器界面，不引入任何前端框架或第三方库。执行`npm run web` 会编译`web/` 下的 TypeScript，并由`scripts/serve.js` 启动本地静态服务，访问`http://localhost:5173` 即可使用。

界面共七个页签，全部直接调用 `src/` 下的领域模块，不存在第二套业务逻辑：

| 页签 | 演示内容 | 调用的模块 |
| --- | --- | --- |
| 总览 | 统计卡片、贡献度排名、得分柱状图、自评/互评雷达图、异常互评提示 | `score.ts`、`report.ts`、`anomaly.ts`、`selfReview.ts` |
| 组队与角色 | 人数与截止时间规则、角色下拉即时轮换、权限说明 | `team.ts`、`permission.ts` |
| 任务看板 | 三列看板、前置任务未完成时卡片置灰且按钮禁用、新增带依赖任务 | `task.ts` |
| 阶段交付 | 成员 × 节点矩阵、点击提交后自动计算迟交天数与扣分 | `milestone.ts` |
| 互评 | 量表三维滑块、加权总分实时预览、评语必填、最近互评记录 | `rubric.ts`、`groupReview.ts` |
| 自评对照 | 自评表单（可匿名）、自评 vs 互评差值表 | `selfReview.ts` |
| 过程报告 | 内联 iframe 预览、一键导出独立 HTML 报告 | `report.ts` |

界面状态保存在浏览器 `localStorage`（键 `peer-review-web:v1`），首次打开加载内置演示数据，右上角可一键重置。`web/state.ts`（状态迁移）与 `web/render.ts`（渲染）均为纯函数并有单元测试覆盖，`web/main.ts` 只负责 DOM 事件绑定。

### 界面截图

以下截图来自实际运行的线上版本（<https://37s37qtdifl2rsyv1aw.traesite.cn>），验收过程记录见 [docs/acceptance.md](./docs/acceptance.md)。

| 总览页：统计卡片、排名、柱状图、雷达图 | 组队与角色：人数上限拦截 |
| :---: | :---: |
| <img src="./docs/evidence/A-05-overview.png" width="520" alt="总览页"> | <img src="./docs/evidence/A-06-team-fixed.png" width="520" alt="组队与角色"> |

| 互评：三维量表与加权总分 | 过程报告：导出独立 HTML |
| :---: | :---: |
| <img src="./docs/evidence/A-11-review.png" width="520" alt="互评页"> | <img src="./docs/evidence/A-14-report.png" width="520" alt="过程报告"> |


---

## 七、部署与线上访问

### 7.1 线上演示地址

| 项 | 值 |
| --- | --- |
| 访问地址 | <https://37s37qtdifl2rsyv1aw.traesite.cn> |
| 可见性 | 所有人可见 |
| 部署方式 | 静态托管，无服务端进程 |
| 站点根目录 | `web/` |
| 首次发布时间 | 2026-12-26 |

### 7.2 重新部署步骤

```bash
npm ci              # 安装依赖
npm run build:web   # 编译 web/ 与 src/ 到 web/build/
# 然后把下列内容作为站点根目录上传：
#   web/index.html
#   web/styles.css
#   web/build/
```

注意事项：

- `web/build/` 已写入 `.gitignore`，托管平台必须**自行执行构建命令**，只上传仓库文件会缺少编译产物；
- 站点根目录必须是 `web/`，不能是 `web/build/`，因为 `index.html` 内部引用 `./build/web/main.js`；
- 部署不需要环境变量、不需要服务端进程、不需要数据库。

### 7.3 已知限制

| 限制 | 说明 |
| --- | --- |
| 数据不共享 | 数据保存在访问者浏览器的 `localStorage`（键 `peer-review-web:v1`），不同访问者互相独立；首次打开会加载内置演示数据，右上角可一键重置 |
| 无账号体系 | 任何人获得链接即可访问，请勿在演示数据中录入真实个人信息 |
| 无服务端 | 不支持多人实时协同与消息通知，也不承担数据备份职责 |

---

## 八、目录结构

```
.
├── src/
│   ├── types.ts          # 领域数据契约（类型定义）
│   ├── peerReview.ts     # 互评分值校验与综合得分
│   ├── member.ts         # 成员管理（添加 / 查找 / 存在性校验）
│   ├── groupReview.ts    # 组内互评提交（校验成员存在）
│   ├── score.ts          # 排名与小组统计
│   ├── team.ts           # 组队规则（人数上下限 / 截止时间）
│   ├── permission.ts     # 角色分配与动作权限判定
│   ├── task.ts           # 子任务依赖 DAG 与状态流转
│   ├── milestone.ts      # 分阶段交付与迟交扣分
│   ├── rubric.ts         # 自定义互评量表与加权计分
│   ├── anomaly.ts        # 互评防刷异常检测
│   ├── selfReview.ts     # 自评提交与自评/互评对照
│   ├── store.ts          # JSON 文件持久化
│   ├── report.ts         # HTML 结果看板生成
│   └── cli.ts            # 命令行入口
├── tests/                # 单元测试（Given-When-Then）
├── web/                  # 浏览器界面（零依赖 ES Module）
│   ├── index.html        # 页面骨架与七个页签
│   ├── styles.css        # 深色仪表盘样式
│   ├── state.ts          # 应用状态、演示数据与状态迁移
│   ├── render.ts         # 各面板渲染（纯函数，可测试）
│   └── main.ts           # DOM 事件绑定与持久化
├── scripts/
│   └── serve.js          # 零依赖静态服务器
├── .github/
│   ├── workflows/ci.yml  # GitHub Actions 流水线
│   ├── ISSUE_TEMPLATE/   # 需求 Issue 模板（含验收标准）
│   └── pull_request_template.md
├── .vscode/              # 推荐插件与编辑器设置
├── prompt_contract.md    # 全局 AI 协作规范
├── CONTRIBUTING.md       # 分支策略与提交规范
├── docs/                 # 文档（反思报告等）
├── workflow_diagram.svg  # 工作流架构图
├── jest.config.js
├── eslint.config.js
├── tsconfig.json
├── tsconfig.web.json     # Web 界面构建配置（ES Module）
└── package.json
```

---

## 九、开发流程（人机协作闭环）

```
GitHub Issue（含验收标准）
   → 切特性分支 feat/<id>-<desc>
   → Trae（以 prompt_contract.md 为上下文）生成代码与测试
   → 本地 typecheck / lint / test 通过
   → Conventional Commits 提交并 push
   → 发起 PR（填写 AI 贡献比例）
   → GitHub Actions 自动校验（绿灯）
   → 人工 Review 通过 → 合并回 main
```

详见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

---

## 十、质量门禁

| 检查 | 命令 | 触发时机 |
| --- | --- | --- |
| 类型检查 | `npm run typecheck` | 每次 push / PR |
| 代码检查 | `npm run lint` | 每次 push / PR |
| 单元测试 | `npm test` | 每次 push / PR |
| Web 构建 | `npm run build:web` | 每次 push / PR |
| CI 状态 | GitHub Actions | PR 合并前必须为绿 |

---

## 十一、过程性文件

| 文件 | 内容 |
| --- | --- |
| [workflow_diagram.svg](./workflow_diagram.svg) | 工作流架构图 |
| [prompt_contract.md](./prompt_contract.md) | AI 协作规范（全局 Prompt 契约） |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | 分支策略、提交规范与质量门禁 |
| [docs/spec.md](./docs/spec.md) | 需求规格说明书与验收标准 |
| [docs/design.md](./docs/design.md) | 软件设计文档与系统架构图 |
| [docs/test-report.md](./docs/test-report.md) | 测试报告（用例、覆盖率、CI 记录） |
| [docs/acceptance.md](./docs/acceptance.md) | 功能验收记录 |
| [docs/ai-log.md](./docs/ai-log.md) | AI 协作关键提示词与交互记录 |
| [docs/review-log.md](./docs/review-log.md) | 代码审查与缺陷闭环记录 |
| [docs/reflection.md](./docs/reflection.md) | 实践总结与个人反思 |

#### 未来，AI 将逐渐成为软件开发流程中的重要协作者，但软件工程不会因此失去价值，而是会更加重视需求契约、系统设计、代码审查和自动化测试；人类开发者将从重复性编码工作转向更高层次的决策、验证与质量治理。
