# 协作指南（CONTRIBUTING）

## 分支策略

采用简化版 GitHub Flow：**主干保护 + 特性分支 + Pull Request 合并**。

```
main（受保护，始终可发布）
  └── feat/<issue-id>-<short-desc>   功能分支
  └── fix/<issue-id>-<short-desc>    修复分支
        │
        └── git push → 发起 PR → CI 通过 + Review 通过 → Merge commit 合并回 main
```

- `main` 分支受保护：**禁止直接 push**，必须通过 PR 合入，且 CI 必须为绿。
- 分支命名：`feat/12-peer-score`、`fix/18-self-review`。
- 合并方式：Merge commit（保留特性分支上的细粒度提交历史），便于追溯每一步开发。

## 提交规范（Conventional Commits）

```
<type>(<scope>): <subject>

[optional body]
```

| type | 含义 |
| --- | --- |
| feat | 新功能 |
| fix | 修复缺陷 |
| docs | 文档 |
| test | 测试 |
| refactor | 重构（不改功能） |
| chore | 构建 / 工具 / 依赖 |

示例：

```
feat(peer-review): 禁止成员给自己打分
test(peer-review): 补充分值边界与重复评价用例
ci: 在 PR 时运行 typecheck + lint + test
```

## 标准工作流（人机协作）

1. 在 GitHub Issues 用「功能需求」模板登记需求（含 Given-When-Then）。
2. 从 `main` 切出特性分支：`git checkout -b feat/<issue-id>-<desc>`。
3. 在 Trae 中向 AI 编程助手提供 `prompt_contract.md` 作为上下文，生成代码与测试。
4. 本地自测：`npm run typecheck && npm run lint && npm test`。
5. 提交（Conventional Commits）并 push，发起 PR（填写 AI 贡献比例）。
6. CI 通过 + 人工 Review 通过后合并回 `main`。

## 质量门禁

| 检查 | 命令 | 何时执行 |
| --- | --- | --- |
| 类型检查 | `npm run typecheck` | 本地 + 每次 PR |
| 代码检查 | `npm run lint` | 本地 + 每次 PR |
| 单元测试 | `npm test` | 本地 + 每次 PR |
| 覆盖率 | `npm run test:coverage` | 每次 PR（CI 上传报告） |
