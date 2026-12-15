---
name: 功能需求（Feature）
about: 描述一个带 Given-When-Then 验收标准的功能需求
title: "[feat] "
labels: enhancement
assignees: ''
---

## 背景 / 目标

<!-- 用一两句话说明这个需求要解决什么问题、给谁用 -->

## 功能描述

<!-- 期望的行为；若涉及数据结构，请对照 src/types.ts 说明 -->

## 验收标准（Given-When-Then）

```gherkin
Scenario: 正常场景
  Given 前置条件
  When  用户操作
  Then  预期结果
```

```gherkin
Scenario: 边界 / 异常场景
  Given 前置条件
  When  异常操作
  Then  预期错误提示
```

## 技术约束 / 契约

- [ ] 数据结构符合 `src/types.ts` 中的契约定义
- [ ] 核心逻辑为纯函数，便于单元测试
- [ ] 已覆盖边界与异常场景

## 完成定义（DoD）

- [ ] 单元测试通过（`npm test`）
- [ ] 类型检查与 Lint 通过（`npm run typecheck` / `npm run lint`）
- [ ] 已提 PR 并关联本 Issue
