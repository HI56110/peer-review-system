# 小组作业协作与互评系统

> 现代软件技术课程大作业 · **AI 原生软件工程工作流实践**
> 一套基于 **VS Code + Git + GitHub + 通义灵码 + Jest + GitHub Actions** 的 AI 原生开发工作流落地项目。

本项目在一套打通的工具链上完成了一个微型命令行工具：**小组作业协作与互评系统**。它支持成员管理、组内互评、综合得分排名与 HTML 结果看板生成，全部核心逻辑均有单元测试覆盖，并由 GitHub Actions 持续集成守护。

---

## 一、工作流架构

![AI 原生软件工程工作流](./workflow_diagram.svg)

> 完整工作流设计说明见 [workflow.md](./workflow.md)。

---

## 二、工具链清单

| 能力 | 选型 | 说明 |
| --- | --- | --- |
| 需求与任务管理 | **GitHub Issues** | Issue 模板内置 Given-When-Then 验收标准 |
| 开发环境 | **VS Code + Git + GitHub** | 必选基础环境 |
| AI 编程助手 | **通义灵码** | 免费，VS Code 插件 |
| 语言与运行时 | **TypeScript + Node.js** | `strict` 模式，禁止 `any` |
| 测试框架 | **Jest + ts-jest** | 单元测试与覆盖率 |
| 代码检查 | **ESLint 9（flat config）+ tsc** | 静态检查与类型校验 |
| CI 流水线 | **GitHub Actions** | PR 触发：typecheck → lint → test |
| 全局 AI 规范 | [prompt_contract.md](./prompt_contract.md) | 约束 AI 的行为边界 |

---

## 三、快速开始

要求：Node.js ≥ 18。

```bash
npm install          # 安装依赖
npm run typecheck    # 类型检查
npm run lint         # 代码检查
npm test             # 单元测试
npm run test:coverage
```

全部通过即代表本地环境配置成功。

---

## 四、命令行使用说明（CLI）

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

## 五、目录结构

```
.
├── src/
│   ├── types.ts          # 领域数据契约（类型定义）
│   ├── peerReview.ts     # 互评分值校验与综合得分
│   ├── member.ts         # 成员管理（添加 / 查找 / 存在性校验）
│   ├── groupReview.ts    # 组内互评提交（校验成员存在）
│   ├── score.ts          # 排名与小组统计
│   ├── store.ts          # JSON 文件持久化
│   ├── report.ts         # HTML 结果看板生成
│   └── cli.ts            # 命令行入口
├── tests/                # 单元测试（Given-When-Then）
├── .github/
│   ├── workflows/ci.yml  # GitHub Actions 流水线
│   ├── ISSUE_TEMPLATE/   # 需求 Issue 模板（含验收标准）
│   └── pull_request_template.md
├── .vscode/              # 推荐插件与编辑器设置
├── prompt_contract.md    # 全局 AI 协作规范
├── CONTRIBUTING.md       # 分支策略与提交规范
├── workflow.md           # 工作流设计说明（任务一）
├── workflow_diagram.svg  # 工作流架构图（任务一）
├── jest.config.js
├── eslint.config.js
├── tsconfig.json
└── package.json
```

---

## 六、开发流程（人机协作闭环）

```
GitHub Issue（含验收标准）
   → 切特性分支 feat/<id>-<desc>
   → VS Code + 通义灵码（以 prompt_contract.md 为上下文）生成代码与测试
   → 本地 typecheck / lint / test 通过
   → Conventional Commits 提交并 push
   → 发起 PR（填写 AI 贡献比例）
   → GitHub Actions 自动校验（绿灯）
   → 人工 Review 通过 → 合并回 main
```

详见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

---

## 七、质量门禁

| 检查 | 命令 | 触发时机 |
| --- | --- | --- |
| 类型检查 | `npm run typecheck` | 每次 push / PR |
| 代码检查 | `npm run lint` | 每次 push / PR |
| 单元测试 | `npm test` | 每次 push / PR |
| CI 状态 | GitHub Actions | PR 合并前必须为绿 |
