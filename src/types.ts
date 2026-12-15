/**
 * 领域类型定义 —— 作为「数据契约」被 AI 与测试共同引用。
 * 修改本文件视为修改契约，需同步更新 prompt_contract.md 与相关测试。
 */

/** 互评的三个评分维度：贡献度 / 协作度 / 产出质量 */
export type Dimension = 'contribution' | 'collaboration' | 'quality';

/** 小组成员 */
export interface Member {
  id: string;
  name: string;
}

/** 一次互评的三维打分 */
export interface ReviewScore {
  contribution: number;
  collaboration: number;
  quality: number;
}

/** 一条互评记录 */
export interface Review {
  reviewerId: string;
  revieweeId: string;
  scores: ReviewScore;
  /** 评语（可选，量表要求评语必填时由上层校验） */
  comment?: string;
}

/** 组内角色：组长 / 记录员 / 汇报人 / 资料员 / 普通成员 */
export type Role = 'leader' | 'recorder' | 'presenter' | 'researcher' | 'member';

/** 角色分配（同一角色在同一小组内只能由一人担任） */
export interface RoleAssignment {
  memberId: string;
  role: Role;
}

/** 小组 */
export interface Team {
  id: string;
  name: string;
  memberIds: string[];
  roles: RoleAssignment[];
}

/** 组队规则：人数上下限 + 组队截止时间 */
export interface TeamConfig {
  minSize: number;
  maxSize: number;
  /** 组队截止时间（ISO 8601），省略表示不限制 */
  deadline?: string;
}

/** 可被授权的动作 */
export type Action =
  | 'edit-own-task'
  | 'edit-any-task'
  | 'submit-milestone'
  | 'review-peers'
  | 'manage-roles'
  | 'submit-team-deliverable';

/** 任务状态 */
export type TaskStatus = 'todo' | 'doing' | 'done';

/** 看板任务：parentId 表达子任务层级，dependsOn 表达前置依赖 */
export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  assigneeId?: string;
  parentId?: string;
  /** 前置任务 ID：全部完成后本任务才可开工 */
  dependsOn?: string[];
}

/** 分阶段交付节点：初稿 / 中期 / 终稿 / 答辩 PPT */
export type MilestoneStage = 'draft' | 'midterm' | 'final' | 'slides';

/** 交付节点定义 */
export interface Milestone {
  id: string;
  stage: MilestoneStage;
  /** 截止时间（ISO 8601） */
  dueAt: string;
  /** 迟交每天扣分（0 表示不扣分） */
  penaltyPerDay: number;
}

/** 一次交付记录 */
export interface Submission {
  milestoneId: string;
  memberId: string;
  /** 实际提交时间（ISO 8601） */
  submittedAt: string;
}

/** 互评量表维度（教师自定义） */
export interface RubricDimension {
  key: string;
  label: string;
  /** 权重（百分比），全部维度之和必须为 100 */
  weight: number;
}

/** 互评量表 */
export interface Rubric {
  dimensions: RubricDimension[];
  /** 评语是否必填 */
  requireComment: boolean;
}

/** 按量表维度打分：维度 key -> 1-5 分 */
export type RubricScores = Record<string, number>;

/** 一条自评记录 */
export interface SelfReview {
  memberId: string;
  scores: ReviewScore;
  /** 是否匿名展示，默认匿名 */
  anonymous?: boolean;
}

/** 互评异常类型：全部满分 / 全部最低分 / 分数雷同 */
export type AnomalyType = 'all-max' | 'all-min' | 'identical';

/** 一条异常互评标记，仅提示教师复核，不直接判分 */
export interface AnomalyFlag {
  reviewerId: string;
  type: AnomalyType;
  /** 人类可读说明，便于教师复核 */
  detail: string;
}
