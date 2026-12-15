# 小组作业协作与互评系统

> 现代软件技术课程大作业 · **任务二：工具链组合与环境配置**
> 一套基于 **VS Code + Git + GitHub + 通义灵码 + Jest + GitHub Actions** 的 AI 原生开发工作流落地项目。

本项目当前完成了工具链与工程骨架的搭建（任务二）：需求管理、开发环境、AI 助手、测试框架、CI 流水线与全局 AI 规范已全链路打通。核心业务将在**任务三**中按工作流迭代开发。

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

## 四、目录结构

```
.
├── src/
│   ├── types.ts            # 领域数据契约（类型定义）
│   └── peerReview.ts       # 互评核心逻辑
├── tests/
│   └── peerReview.test.ts  # 单元测试（Given-When-Then）
├── .github/
│   ├── workflows/ci.yml    # GitHub Actions 流水线
│   ├── ISSUE_TEMPLATE/     # 需求 Issue 模板（含验收标准）
│   └── pull_request_template.md
├── .vscode/                # 推荐插件与编辑器设置
├── prompt_contract.md      # 全局 AI 协作规范
├── CONTRIBUTING.md         # 分支策略与提交规范
├── workflow.md             # 工作流设计说明（任务一）
├── workflow_diagram.svg    # 工作流架构图（任务一）
├── jest.config.js
├── eslint.config.js
├── tsconfig.json
└── package.json
```

---

## 五、开发流程（人机协作闭环）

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

## 六、质量门禁

| 检查 | 命令 | 触发时机 |
| --- | --- | --- |
| 类型检查 | `npm run typecheck` | 每次 push / PR |
| 代码检查 | `npm run lint` | 每次 push / PR |
| 单元测试 | `npm test` | 每次 push / PR |
| CI 状态 | GitHub Actions | PR 合并前必须为绿 |
