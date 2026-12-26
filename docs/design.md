# 软件设计文档

| 项目 | 内容 |
| --- | --- |
| 项目名称 | 小组作业协作与互评系统 |
| 文档版本 | v1.0 |
| 编写日期 | 2026-12-26 |
| 对应规格 | [spec.md](./spec.md) |
| 关联 Issue | [#9](https://github.com/HI56110/peer-review-system/issues/9) |
| 技术栈 | TypeScript 5.6（strict）、Node.js ≥ 18、Jest 29、ESLint 9 |

---

## 1. 设计目标与约束

| 目标 | 落地方式 |
| --- | --- |
| 业务规则可验证 | 每条规则实现为纯函数，配套 Given-When-Then 测试 |
| 一次实现、两处复用 | CLI 与 Web 共用 `src/` 领域层，不复制业务逻辑 |
| 零运行时依赖 | 只用 Node 原生模块与浏览器原生 API，不引第三方运行时库 |
| 可被 AI 安全修改 | 数据契约集中在 `types.ts`，AI 只能在契约内生成代码 |
| 可离线演示 | 数据落 JSON 文件；Web 用原生 `http` 托管，无需外网 |

---

## 2. 系统架构

### 2.1 分层架构图

```mermaid
flowchart TD
    U["用户"]

    subgraph P["表现层"]
        CLI["src/cli.ts<br/>命令行入口<br/>4 个命令"]
        WEBM["web/main.ts<br/>DOM 事件绑定"]
        WEBR["web/render.ts<br/>纯函数渲染<br/>返回 HTML 字符串"]
        WEBS["web/state.ts<br/>应用状态与迁移<br/>localStorage 持久化"]
    end

    subgraph D["领域层（纯函数，无副作用）"]
        MEM["member.ts"]
        PR["peerReview.ts / groupReview.ts"]
        SC["score.ts"]
        TM["team.ts / permission.ts"]
        TK["task.ts"]
        MS["milestone.ts"]
        RB["rubric.ts"]
        AN["anomaly.ts"]
        SR["selfReview.ts"]
        RP["report.ts"]
    end

    subgraph C["契约层"]
        T["types.ts<br/>数据契约（唯一事实来源）"]
    end

    subgraph I["基础设施与运行环境"]
        ST["store.ts<br/>JSON 读写"]
        SV["scripts/serve.js<br/>本地开发服务器"]
        HOST["静态托管平台<br/>HTTPS 公网访问<br/>站点根目录 = web/"]
    end

    U --> CLI
    U --> WEBM
    CLI --> D
    CLI --> ST
    WEBM --> WEBS
    WEBM --> WEBR
    WEBR --> D
    WEBS --> D
    D --> T
    WEBM --> SV
    WEBM --> HOST
```

### 2.2 分层职责

| 层 | 职责 | 禁止事项 |
| --- | --- | --- |
| 表现层 | 解析输入、调用领域函数、渲染输出、持久化界面状态 | 不得编写业务规则，不得重复实现校验 |
| 领域层 | 校验、计算、状态流转，全部为纯函数 | 不得读写文件、不得访问 DOM、不得打印日志 |
| 契约层 | 定义实体与字段约束 | 不得包含任何逻辑 |
| 基础设施层 | 文件读写与静态资源托管 | 不得包含业务规则 |

这条边界是可测试性的前提：因为领域层不碰文件与 DOM，才可能在不启动界面的情况下用 177 个用例覆盖全部业务规则。

### 2.3 部署架构

```text
tsc -p tsconfig.web.json          npm run build:web
        │
        ▼
web/build/**  +  web/index.html  +  web/styles.css
        │
        ▼
静态托管平台（HTTPS、公网可见）
        │
        ▼
访问者浏览器 ──► localStorage（键 peer-review-web:v1，各访问者独立）
```

| 项 | 说明 |
| --- | --- |
| 站点根目录 | `web/`（不是 `web/build/`，因为 `index.html` 内部引用 `./build/web/main.js`） |
| 构建产物 | `web/build/` 已被 `.gitignore` 忽略，部署前必须执行 `npm run build:web` |
| 服务端 | 无。`scripts/serve.js` 仅用于本地开发，线上不部署 |
| 数据存储 | 浏览器 `localStorage`，无共享后端 |
| 资源引用 | 全部为相对路径，编译产物 import 均带 `.js` 扩展名，可直接静态托管 |
| 线上地址 | `https://37s37qtdifl2rsyv1aw.traesite.cn` |

---

## 3. 模块职责

| 源文件 | 职责 | 对外关键函数 |
| --- | --- | --- |
| `types.ts` | 数据契约 | 19 个类型 / 接口定义 |
| `member.ts` | 成员添加、查找、去重、存在性校验 | `addMember`、`listMembers`、`findMember`、`assertMembersExist` |
| `peerReview.ts` | 分值校验、禁止自评、重复评价拦截、单人得分 | `validateScore`、`validateReviewScore`、`submitReview`、`computeMemberScore`、`summarize` |
| `groupReview.ts` | 在成员存在的前提下提交组内互评 | `submitReviewForGroup`、`listReviewsFor` |
| `score.ts` | 排名、小组统计、完成率 | `rankMembers`、`groupStatistics` |
| `team.ts` | 组队人数与截止时间规则 | `validateTeamConfig`、`assertTeamSize`、`assertTeamFormable`、`createTeam` |
| `permission.ts` | 角色分配与动作权限判定 | `can`、`assertCan`、`roleOf`、`assignRole` |
| `task.ts` | 任务 DAG、环检测、可开工判定、状态流转 | `addTask`、`detectCycle`、`unmetDependencies`、`canStartTask`、`updateTaskStatus`、`orderByDependency` |
| `milestone.ts` | 阶段交付、迟交天数与扣分 | `validateMilestone`、`daysLate`、`computePenalty`、`submitMilestone` |
| `rubric.ts` | 量表权重校验、加权计分、评语必填 | `validateRubric`、`validateRubricScores`、`weightedScore`、`assertComment` |
| `anomaly.ts` | 异常互评检测（全满分 / 全最低分 / 雷同） | `detectAnomalies` |
| `selfReview.ts` | 自评提交与自评-互评对照 | `submitSelfReview`、`compareSelfWithPeer` |
| `store.ts` | JSON 数据读写 | `loadData`、`saveData` |
| `report.ts` | 生成 HTML 结果看板（含内联 SVG 柱状图） | `renderReportHtml` |
| `cli.ts` | 命令行入口与参数解析 | `add-member` / `members` / `review` / `report` |
| `web/state.ts` | 界面状态、演示数据、状态迁移 | `createDemoState`、`parseState`、`serializeState`、`with*` 系列 |
| `web/render.ts` | 各面板渲染，纯函数返回 HTML 字符串 | `renderRanking`、`renderBarChart`、`renderRadarChart`、`renderBoard`、`renderMilestones`、`renderReviewPanel`、`renderSelfPanel`、`buildReportHtml` |
| `web/main.ts` | DOM 事件绑定、toast 提示 | — |

---

## 4. 核心接口设计

### 4.1 领域层（节选）

| 函数 | 输入 | 输出 | 异常 |
| --- | --- | --- | --- |
| `submitReview(reviews, review)` | 已有互评数组、待提交互评 | **新数组**（不改入参） | `PeerReviewError`：自评、重复评价、分值越界 |
| `computeMemberScore(reviews, memberId)` | 互评数组、成员 ID | 综合得分；无评价时返回 `null` | — |
| `rankMembers(members, reviews)` | 成员、互评 | 带名次的 `RankedMember[]` | — |
| `addTask(tasks, task)` | 任务数组、新任务 | 新任务数组 | `TaskError`：ID 重复、依赖成环、依赖不存在 |
| `canStartTask(tasks, taskId)` | 任务数组、任务 ID | `boolean` | — |
| `updateTaskStatus(tasks, taskId, status)` | 任务数组、ID、目标状态 | 新任务数组 | `TaskError`：前置任务未完成 |
| `detectCycle(tasks)` | 任务数组 | 成环路径或 `null` | — |
| `computePenalty(milestone, submittedAt)` | 交付节点、实际提交时间 | `{ daysLate, penalty, score }` | `MilestoneError`：时间格式非法 |
| `weightedScore(rubric, scores)` | 量表、各维度得分 | 加权总分 | `RubricError`：维度缺失或越界 |
| `assertComment(rubric, comment)` | 量表、评语 | —— | `RubricError`：评语必填但为空 |
| `detectAnomalies(members, reviews)` | 成员、互评 | `AnomalyFlag[]` | — |
| `can(role, action)` | 角色、动作 | `boolean` | — |
| `loadData(path)` / `saveData(path, data)` | 文件路径、数据 | `GroupData` / —— | 文件不存在时返回空结构 |

### 4.2 统一错误处理

每个领域模块定义自己的错误类，均继承 `Error`，消息为中文，便于界面直接 toast 展示：

```text
MemberError、PeerReviewError、TaskError、TeamError、PermissionError、
MilestoneError、RubricError、SelfReviewError
```

设计意图：**用异常表达「违反业务规则」，用返回值表达「正常但无数据」**（例如无人评价时返回 `null` 而非 0 分，避免把「没被评价」误算成「得了 0 分」）。

### 4.3 数据流

**CLI 链路：**

```text
npm run cli -- review --reviewer m1 --reviewee m2 --contribution 5 ...
  → cli.ts 解析 --key value
  → store.loadData('data/group.json')
  → groupReview.submitReviewForGroup() 校验成员存在与互评规则
  → store.saveData()
  → 打印结果
```

**Web 链路：**

```text
浏览器表单事件
  → main.ts 读取表单值
  → state.ts 的状态迁移函数（withReview / withTask …）产出新 state
  → localStorage 持久化
  → render.ts 纯函数把 state 渲染为 HTML 字符串
  → main.ts 写入 DOM
```

两条链路都只在**入口处**处理副作用，中间全部是纯函数，因此测试可以完全脱离浏览器和文件系统。

---

## 5. 关键设计决策与权衡

| 编号 | 决策 | 备选方案 | 取舍理由 |
| --- | --- | --- | --- |
| D-01 | 领域层全部实现为纯函数、返回新对象 | 面向对象 + 可变实体 | 纯函数便于断言输入输出，测试无需构造复杂对象；也降低 AI 修改时引入隐式状态的风险 |
| D-02 | 数据契约集中在单一 `types.ts` | 每个模块自带类型 | 单一契约让 AI 与测试引用同一份定义，是抑制「跨模块幻觉」的关键手段（案例见 [reflection.md](./reflection.md) 第二章） |
| D-03 | Web 端零依赖，用原生 ES Module + Node `http` | React / Vite + 前端框架 | 【待你补充】 |
| D-04 | CLI 与 Web 共用领域层，表现层各自独立 | 只做 Web，或只做 CLI | 领域层一次实现即可同时获得命令行与可交互演示，评审时可现场操作 |
| D-05 | 用异常类表达业务规则违反 | 统一返回 `{ ok, error }` 结果对象 | 【待你补充】 |
| D-06 | 异常互评只标记、不自动改分 | 直接按异常分数折算惩罚 | 自动改分难以解释且易误伤；标记后由教师复核更符合真实评分场景 |
| D-07 | 采用纯静态部署，不引入后端与共享存储 | 增加极简 Node 服务端，让所有访问者共享同一份数据 | 静态部署零运维、零成本，且领域层与表现层已完全解耦，无需改动即可上线；代价是数据不共享，因此内置了完整演示数据，保证首次打开即可看到有数据的界面 |

---

## 6. 可测试性设计

| 手段 | 效果 |
| --- | --- |
| 纯函数 + 不可变返回 | 断言直接比较返回值，无需 mock |
| 契约先行（`types.ts`） | 测试与实现共享类型，编译期即可发现契约不一致 |
| 表现层渲染函数返回 HTML 字符串 | `webRender.test.ts` 可在 Node 环境断言渲染结果，无需真实浏览器 |
| 状态迁移与渲染分离 | `webState.test.ts` 单独验证状态变化，19 + 21 例覆盖 Web 逻辑 |
| CI 强制门禁 | 类型检查、Lint、测试、覆盖率、构建五道关卡，任一失败即阻断合并 |

---

## 7. 目录结构与构建

```text
src/            领域层 + 契约 + CLI（CommonJS，tsconfig.json）
web/            浏览器界面（ES Module，tsconfig.web.json）
tests/          单元测试（Jest + ts-jest）
scripts/        零依赖静态服务器
docs/           规格、设计、测试、验收、AI 协作与审查记录
.github/        CI 流水线、Issue 与 PR 模板
```

| 命令 | 作用 |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit`，覆盖 `src` 与 `web` |
| `npm run lint` | ESLint 9 flat config 检查 |
| `npm test` | 运行 15 个测试套件 |
| `npm run build:web` | 用 `tsconfig.web.json` 编译 `web/` |
| `npm run web` | 编译后启动静态服务器（`http://localhost:5173`） |
| `npm run cli -- <命令>` | 执行命令行功能 |

---

## 8. 待补充事项

| 编号 | 内容 |
| --- | --- |
| T-01 | 【待你补充】D-03 选择零依赖原生实现而非前端框架的真实理由（如「不想为一个演示界面引入构建链」「希望评审时直接看源码」） |
| T-02 | 【待你补充】D-05 选择异常而非结果对象的理由，以及如果重做一次是否会改变 |
| T-03 | 【待你补充】原型/界面设计说明：七个页签的信息层级是怎么定的 |
