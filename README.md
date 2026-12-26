# 小组作业协作与互评系统

> 现代软件技术课程大作业 · **AI 原生软件工程工作流实践**
> 一套基于 **VS Code + Git + GitHub + Trae + Jest + GitHub Actions** 的 AI 原生开发工作流落地项目。

本项目在一套打通的工具链上完成了一个微型命令行工具：**小组作业协作与互评系统**。它支持成员管理、组内互评、综合得分排名与 HTML 结果看板生成，并在此基础上扩展了**组队规则与角色权限、任务依赖看板、分阶段交付与迟交扣分、自定义互评量表、互评防刷检测、自评对照与可视化报告**六个模块，全部核心逻辑均有单元测试覆盖，并由 GitHub Actions 持续集成守护。

---

## 一、工作流架构图与七阶段说明

### 1.1 工作流架构图

![AI 原生软件工程工作流](./workflow_diagram.svg)

> 从需求契约、任务拆解到开发、测试、评审与交付的 AI 原生协作全流程。

### 1.2 七阶段说明

工作流架构图按**人机协作环节**划分为 5 个编号节点，课程要求按**工程阶段**划分为 7 个阶段，两者是同一流程的两种切分方式：

- 图中 `01` → 需求分析，`02` → 软件设计，`03` → 编码实现，`04` → 版本管理；
- 图中 `05 测试与质量保障` 在工程上拆为**软件测试**（用例编写与执行）与**质量保障**（CI 门禁与缺陷闭环）两个阶段；
- 图末端未编号的「质量验收与软件交付」对应**软件交付**阶段。

下表逐阶段说明**输入、操作、输出、验收条件**，并标注对应的图中节点。

| 阶段 | 输入 | 操作 | 输出 | 验收条件（不满足不得进入下一阶段） |
| --- | --- | --- | --- | --- |
| **1. 需求分析**<br/>图中 01 | 课程约束、组队与互评的真实痛点、已运行版本暴露的问题 | 编写 Spec 明确功能范围与**不做**的边界；把每条功能转成 Given-When-Then 验收标准；建立带验收标准的 Issue | `docs/spec.md`、GitHub Issue | 每条功能都有可执行的验收标准；边界（不做什么）明确；验收标准能被第三方按步骤复现 |
| **2. 软件设计**<br/>图中 02 | 已确认的 Spec | 划分表现层 / 领域层 / 契约层 / 基础设施层；确定模块职责与接口；**先定 `types.ts` 数据契约** | `docs/design.md`、`src/types.ts` | 每个模块职责唯一；接口写明输入、输出与异常；领域层不依赖 DOM 与文件系统 |
| **3. 编码实现**<br/>图中 03 | Spec + 设计 + Issue | AI 按契约生成领域函数与界面接线；人负责契约定义、审查与关键决策 | `src/`、`web/` 源码 | `typecheck` 通过；`lint` 零问题；新增函数有对应测试；不出现 `any` |
| **4. 版本管理**<br/>图中 04 | 可运行的改动 | 切功能分支 → 小步提交（Conventional Commits）→ 提 PR 并关联 Issue → 人工审查 → 合并 | 分支、提交、PR、审查意见与处理结果 | 每个 PR 关联 Issue 且写明 AI 贡献比例；CI 绿；审查意见已逐条回复；`main` 始终可构建 |
| **5. 软件测试**<br/>图中 05 上半 | 实现代码 + 验收标准 | 单元测试按 Given-When-Then 编写；功能测试按验收表逐项执行并截图留证 | `tests/`、`docs/test-report.md`、`docs/acceptance.md`、`docs/evidence/` | 183 个用例全部通过；语句覆盖率不低于 95%；19 项功能验收逐项有结论与证据 |
| **6. 质量保障**<br/>图中 05 下半 | PR + 测试结果 | CI 自动执行 typecheck → lint → test → coverage → build；缺陷登记 Issue → 修复 → 回归验证 | Actions 运行记录、缺陷 Issue、`docs/review-log.md` | CI 全绿；每个缺陷都有「复现 → 根因 → 修复 → 验证」闭环记录 |
| **7. 软件交付**<br/>图中末端 | 通过全部门禁的 `main` | 构建 Web 产物 → 发布到静态托管 → 补齐安装、部署与使用说明 | 线上地址、README 部署与使用章节 | 线上可访问且功能与本地一致；换环境打开数据互不影响 |

### 1.3 工具衔接与自动化分界

| 阶段 | 使用工具 | 自动化 / 人工 | 仓库中的产物 |
| --- | --- | --- | --- |
| 1. 需求分析 | GitHub Issues、Trae | 人决定范围与优先级；AI 辅助查漏与改写 | `docs/spec.md`、`.github/ISSUE_TEMPLATE/` |
| 2. 软件设计 | Trae、TypeScript、绘图工具 | 人定架构与取舍；AI 生成架构图与接口草稿 | `docs/design.md`、`src/types.ts` |
| 3. 编码实现 | Trae、tsc、ESLint | AI 生成代码；人审契约、审实现、拒绝不合理改动 | `src/`、`web/`、[CONTRIBUTING.md](./CONTRIBUTING.md) |
| 4. 版本管理 | Git、GitHub PR | 人审查并批准合并；AI 不推送、不合并 | 6 个功能分支、10 个 PR、`docs/review-log.md` |
| 5. 软件测试 | Jest + ts-jest、浏览器 | 单元测试与覆盖率自动；功能验收人工执行 | `tests/`、`docs/test-report.md`、`docs/acceptance.md` |
| 6. 质量保障 | GitHub Actions、ESLint、Jest | CI 全自动；缺陷定级与修复决策由人做 | `.github/workflows/ci.yml`、`docs/review-log.md` |
| 7. 软件交付 | `npm run build:web`、静态托管平台 | 构建可脚本化；发布与线上验收由人触发 | 线上地址、README 第七节 |

### 1.4 阶段推进规则

- **门禁式推进**：当前阶段的验收条件未满足，不进入下一阶段；验收失败则回到本阶段修正。
- **契约先行**：设计阶段先冻结 `types.ts`，编码阶段不得擅自新增字段；确需变更时先改契约并同步测试。
- **缺陷回灌**：验收或线上暴露的缺陷，先登记 Issue，修复后补测试用例，避免同类问题复发。
- **记录留痕**：不补造历史记录；没有真实发生的过程不写入文档，文档中的每个结论都能在提交、PR 或 CI 记录中复核。

---

## 二、工具链清单

| 能力 | 选型 | 说明 |
| --- | --- | --- |
| 需求与任务管理 | **GitHub Issues** | Issue 模板内置 Given-When-Then 验收标准 |
| 开发环境 | **VS Code + Git + GitHub** | 必选基础环境 |
| AI 编程助手 | **Trae** | AI 原生 IDE，内置 AI 编程助手 |
| 语言与运行时 | **TypeScript + Node.js** | `strict` 模式，禁止 `any` |
| 测试框架 | **Jest + ts-jest** | 单元测试与覆盖率 |
| 代码检查 | **ESLint 9（flat config）+ tsc** | 静态检查与类型校验 |
| CI 流水线 | **GitHub Actions** | PR 触发：typecheck → lint → test → build |
| 前端界面 | **原生 TypeScript + ES Module（零依赖）** | 独立 `tsconfig.web.json` 编译，浏览器直接运行 |
| 全局 AI 规范 | [prompt_contract.md](./prompt_contract.md) | 约束 AI 的行为边界 |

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

> 六个扩展模块以**纯函数库**形式实现（可直接被任何上层界面或未来的 Web 端复用），CLI 目前暴露成员、互评、报告三条主链路。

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

> 不传自评数据时报告与旧版保持一致，扩参通过可选 `options` 实现，属向后兼容变更。

---

## 四、快速开始

要求：Node.js ≥ 18。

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

命令行之外，系统还提供一套**零依赖的浏览器界面**：`npm run web` 会先用 `tsconfig.web.json` 把 `web/` 编译为 ES Module，再由 `scripts/serve.js`（Node 原生 `http`）托管到 `http://localhost:5173`。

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


