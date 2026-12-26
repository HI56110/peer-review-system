# 测试报告

| 项目 | 内容 |
| --- | --- |
| 项目名称 | 小组作业协作与互评系统 |
| 报告版本 | v1.0 |
| 测试日期 | 2026-12-26 |
| 对应规格 | [spec.md](./spec.md) |
| 对应设计 | [design.md](./design.md) |
| 执行人 | 本人（含 AI 辅助生成用例） |

---

## 1. 测试策略

| 层次 | 手段 | 覆盖对象 | 执行方式 |
| --- | --- | --- | --- |
| 单元测试 | Jest + ts-jest，Given-When-Then 命名 | 领域层纯函数、Web 状态迁移与渲染 | `npm test` |
| 类型校验 | `tsc --noEmit` | `src/` 与 `web/` 全部 .ts | `npm run typecheck` |
| 静态检查 | ESLint 9 flat config | 全部源码与测试 | `npm run lint` |
| 构建校验 | `tsc -p tsconfig.web.json` | Web 界面可编译 | `npm run build:web` |
| 持续集成 | GitHub Actions | 上述四步在 PR 与 main 上自动执行 | 见第 4 章 |
| 功能验收 | 人工按步骤操作并记录 | 命令行与 Web 页面 | 见 [acceptance.md](./acceptance.md) |

设计原则：**能用自动化断言的不靠人工**，人工只负责验证「界面是否真的可用、规则是否真的可感知」。

---

## 2. 测试环境

| 项 | 本地环境 | CI 环境 |
| --- | --- | --- |
| 操作系统 | Windows | ubuntu-latest |
| Node.js | v26.13.0 | 20.x |
| npm | 11.20.0 | 随 Node 20 提供 |
| Git | 2.56.0 | — |
| TypeScript | 5.6.3 | 5.6.3 |
| Jest / ts-jest | 29.7.0 / 29.2.5 | 同左 |
| ESLint | 9.17.0 | 9.17.0 |


---

## 3. 单元测试结果

### 3.1 汇总

```text
Test Suites: 17 passed, 17 total
Tests:       187 passed, 187 total
Snapshots:   0 total
```

执行命令：`npm test`，结果：**全部通过，0 失败，0 跳过**。

### 3.2 分套件明细

| 测试套件 | 用例数 | 结果 | 覆盖模块 |
| --- | --- | --- | --- |
| `tests/task.test.ts` | 21 | 通过 | 任务依赖 DAG、环检测、可开工判定、状态流转 |
| `tests/webState.test.ts` | 21 | 通过 | Web 状态迁移与持久化序列化 |
| `tests/webRender.test.ts` | 19 | 通过 | 排名、图表、看板、交付、互评面板渲染 |
| `tests/milestone.test.ts` | 17 | 通过 | 迟交天数、扣分计算、阶段校验 |
| `tests/team.test.ts` | 16 | 通过 | 人数上下限、截止时间、建组校验 |
| `tests/rubric.test.ts` | 16 | 通过 | 权重校验、加权计分、评语必填 |
| `tests/permission.test.ts` | 13 | 通过 | 角色分配唯一性、动作权限 |
| `tests/peerReview.test.ts` | 12 | 通过 | 分值边界、禁止自评、重复评价、综合得分 |
| `tests/selfReview.test.ts` | 9 | 通过 | 自评提交、自评与互评差值 |
| `tests/member.test.ts` | 8 | 通过 | 成员添加、去重、查找 |
| `tests/anomaly.test.ts` | 7 | 通过 | 全满分、全最低分、分数雷同检测 |
| `tests/report.test.ts` | 7 | 通过 | HTML 报告生成、姓名转义 |
| `tests/score.test.ts` | 4 | 通过 | 排名、平均分、无评价成员处理 |
| `tests/groupReview.test.ts` | 4 | 通过 | 组内互评提交前置校验 |
| `tests/store.test.ts` | 3 | 通过 | 文件不存在、空文件、持久化往返 |
| `tests/teamSize.test.ts` | 6 | 通过 | 组队人数上限校验与界面添加成员接线 |
| `tests/cli.test.ts` | 4 | 通过 | CLI 冒烟：添加成员落盘、重复姓名报错、分数越界报错、无参数打印帮助 |
| **合计** | **187** | **全部通过** | 13 个领域模块 + 3 个 Web / 接线套件 + 1 个 CLI 冒烟套件 |

### 3.3 用例设计方法

每个功能按三类场景组织，与 [spec.md](./spec.md) 第 5 章的业务规则一一对应：

1. **正常路径**：合法输入得到预期结果；
2. **边界值**：分值 1 / 5、人数下限上限、迟交 0 天 / 1 天、权重和 100 / 非 100；
3. **异常输入**：自评、重复评价、越界分值、依赖成环、空评语、非法时间格式。

---

## 4. 覆盖率

执行命令：`npm run test:coverage`（2026-12-26）

| 范围 | 语句 | 分支 | 函数 | 行 |
| --- | --- | --- | --- | --- |
| 全部 | **94.55%** | **83.16%** | **100%** | **94.19%** |
| `src/` | 92.35% | 82.99% | 100% | 91.81% |
| `web/` | 99.55% | 83.49% | 100% | 99.53% |

### 4.1 未完全覆盖的文件

| 文件 | 语句 | 分支 | 未覆盖位置 | 说明 |
| --- | --- | --- | --- | --- |
| `src/task.ts` | 95.87% | 81.25% | 64、86、114、154 行 | 依赖不存在等防御性分支 |
| `src/team.ts` | 94.59% | 89.47% | 51、76 行 | 建组时的次要异常分支 |
| `src/member.ts` | 96.42% | 71.42% | 20 行 | 空姓名等边界分支 |
| `src/rubric.ts` | 97.61% | 93.75% | 32 行 | 权重非法类型的防御分支 |
| `src/store.ts` | 100% | 66.66% | 32–33 行 | 文件读写异常分支 |
| `web/render.ts` | 99.39% | 79.26% | 60 行 | 空数据渲染分支 |
| `web/state.ts` | 100% | 96.29% | 148 行 | 反序列化异常分支 |

说明：`jest.config.js` 的 `collectCoverageFrom` 排除了 `src/types.ts`（纯类型声明）与 `web/main.ts`（DOM 事件绑定）。
覆盖率报告中未出现 `src/cli.ts`，说明该入口尚未被任何测试加载，属于待改进项（见第 7 章 L-01）。

### 4.2 未覆盖分支的评估

未覆盖的主要是**防御性分支**与**IO 异常分支**：

- 防御性分支的输入在正常调用路径中不会出现，保留它们是为了让错误信息更明确；
- IO 异常分支需要 mock 文件系统才能覆盖，收益低于成本。

结论：当前覆盖率足以支撑「业务规则全部被验证」的判断，但**不能据此认为不存在缺陷**——分支覆盖 83.16% 意味着仍有约 17% 的分支组合未被验证。

> 数字变化说明：补充 CLI 冒烟测试后，`src/cli.ts` 首次被纳入覆盖率统计（此前该文件未被任何测试引用，属「未统计文件」），因此整体覆盖率由 98.63% 下降为 94.55%。**分母变大而非质量下降**：同时新增了 4 个用例，测试总数由 183 增至 187。

---

## 5. 持续集成记录

工作流：[`.github/workflows/ci.yml`](../.github/workflows/ci.yml)，job 名称 `质量门禁（Node 20.x）`，触发条件为 `pull_request` 与 `push` 到 `main`。

执行步骤：`npm ci` → `npm run typecheck` → `npm run lint` → `npm test -- --coverage` → `npm run build:web` → 上传覆盖率产物。

| 运行编号 | 触发方式 | 分支 | 结果 | 时间（UTC） |
| --- | --- | --- | --- | --- |
| #16 | push | main | success | 2026-12-26 09:46 |
| #15 | pull_request | fix/7-eslint-ignore-build-artifacts | success | 2026-12-26 09:19 |
| #14 | push | main | success | 2026-12-16 12:39 |
| #13 | pull_request | docs/ai-assistant-trae | success | 2026-12-16 12:38 |
| #12 | push | main | success | 2026-12-16 12:08 |
| #11 | pull_request | docs/task4-reflection | success | 2026-12-16 12:07 |
| #10 | push | main | success | 2026-12-16 11:45 |
| #9 | pull_request | docs/task4-reflection | success | 2026-12-16 11:42 |
| #8 | pull_request | docs/task4-reflection | success | 2026-12-16 11:26 |
| #7 | push | main | success | 2026-12-16 11:12 |
| #6 | pull_request | docs/remove-workflow-toolchain | success | 2026-12-16 11:10 |
| #5 | push | main | success | 2026-12-15 14:04 |

仓库累计 21 次 CI 运行（统计时间：2026-12-26，含 PR 校验与 main 合并后触发），上表列出可核对的最近 12 次，状态均为成功。

### 5.1 线上部署验证

| 项 | 结果 |
| --- | --- |
| 部署方式 | 静态托管，无服务端进程 |
| 站点根目录 | `web/`（含 `index.html`、`styles.css`、`build/`） |
| 上传文件数 | 18 个 |
| 上传体积 | 77.02 KB / 1 GB 上限 |
| 发布状态 | 成功（终态），共发布 2 次 |
| 首次部署 ID | `dep_6b2f932dbddf4ae5441d5eea`（产物缺少 ESM 扩展名，模块链失效） |
| 修复后部署 ID | `dep_6b2fa6f4e9e796a813a74e1f` |
| 可见性 | 所有人可见 |
| 线上地址 | <https://37s37qtdifl2rsyv1aw.traesite.cn> |

**部署后发现的缺陷**：首次发布后页面只有样式与骨架、数据面板空白。原因是 `tsc` 产出的 ES Module
保留了无扩展名的相对引用（`from './render'`），浏览器解析时 404，本地 `scripts/serve.js`
有无扩展名回退所以未暴露。修复方式是在 `build:web` 中追加 `scripts/fix-esm-ext.mjs`
自动补全 `.js` 扩展名，重新构建后二次发布验证通过。

说明：本次发布验证了「构建产物可被平台接收、模块链在线上可正常加载」，
**功能层面的线上人工验收仍需执行**，记录见 [acceptance.md](./acceptance.md) 的 A-18、A-19。

---

## 6. 缺陷回归验证

| 缺陷 | 验证方式 | 结果 |
| --- | --- | --- |
| [#7](https://github.com/HI56110/peer-review-system/issues/7) 本地 ESLint 门禁失效 | 修复前后分别执行 `npm run lint` | 修复前 5303 error / 退出码 1 → 修复后 0 问题 / 退出码 0；PR [#8](https://github.com/HI56110/peer-review-system/pull/8) 的 CI 检查通过 |

完整闭环过程（含审查意见与处理结果）见 [review-log.md](./review-log.md)。

---

## 7. 遗留问题

| 编号 | 问题 | 影响 | 计划 |
| --- | --- | --- | --- |
| L-01 | `src/cli.ts` 已补冒烟测试，但只覆盖 4 条主路径，其余命令分支（`task`、`milestone`、`report` 等）仍未覆盖 | 参数解析与命令分发大部分路径缺少自动化保护 | 逐步补齐其余子命令的冒烟用例 |
| L-02 | 执行 `npm test` 时 Jest 偶发提示 `A worker process has failed to exit gracefully` | 存在未释放的句柄或定时器，不影响用例结果，但会导致测试进程被强制退出 | 用 `npm test -- --detectOpenHandles` 定位并修复（本轮全量运行未复现） |
| L-03 | 分支覆盖率 83.16%，仍有约 17% 分支组合未验证 | 极端组合场景可能未被覆盖 | 针对 `task.ts`、`team.ts`、`cli.ts` 的防御分支补充用例 |
| L-04 | 未做性能测试 | 规格中「1000 条互评 200ms 内」无实测支撑 | 补一次基准测试或下调该非功能要求 |

