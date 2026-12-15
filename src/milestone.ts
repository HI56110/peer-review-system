import { Milestone, MilestoneStage, Submission } from './types';

/** 交付节点业务异常 */
export class MilestoneError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MilestoneError';
  }
}

/** 合法交付阶段（顺序即交付顺序） */
export const STAGES: MilestoneStage[] = ['draft', 'midterm', 'final', 'slides'];

/** 阶段中文名，用于错误提示与报告展示 */
export const STAGE_LABELS: Record<MilestoneStage, string> = {
  draft: '初稿',
  midterm: '中期报告',
  final: '终稿',
  slides: '答辩 PPT',
};

/** 交付基准分（未迟交满分） */
export const BASE_SCORE = 100;

const DAY_MS = 24 * 60 * 60 * 1000;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** 校验交付节点定义：阶段合法、截止时间可解析、扣分非负 */
export function validateMilestone(milestone: Milestone): void {
  if (!STAGES.includes(milestone.stage)) {
    throw new MilestoneError(`未知交付阶段：${milestone.stage}`);
  }
  if (Number.isNaN(Date.parse(milestone.dueAt))) {
    throw new MilestoneError(`截止时间格式非法：${milestone.dueAt}`);
  }
  if (!Number.isFinite(milestone.penaltyPerDay) || milestone.penaltyPerDay < 0) {
    throw new MilestoneError(`迟交扣分必须是非负数，收到：${milestone.penaltyPerDay}`);
  }
}

/** 计算迟交天数：按时或提前为 0，迟交不足一天按一天计（向上取整） */
export function daysLate(dueAt: string, submittedAt: string): number {
  const due = Date.parse(dueAt);
  const actual = Date.parse(submittedAt);
  if (Number.isNaN(due) || Number.isNaN(actual)) {
    throw new MilestoneError('时间格式非法，无法计算迟交天数');
  }
  if (actual <= due) {
    return 0;
  }
  return Math.ceil((actual - due) / DAY_MS);
}

/** 迟交扣分结果 */
export interface PenaltyResult {
  daysLate: number;
  /** 扣除分数 */
  penalty: number;
  /** 扣分后的交付得分，最低为 0 */
  score: number;
}

/** 计算某次迟交提交的扣分与得分 */
export function computePenalty(milestone: Milestone, submittedAt: string): PenaltyResult {
  validateMilestone(milestone);
  const late = daysLate(milestone.dueAt, submittedAt);
  const penalty = round2(late * milestone.penaltyPerDay);
  return { daysLate: late, penalty, score: Math.max(0, round2(BASE_SCORE - penalty)) };
}

/**
 * 记录一次阶段交付，返回新的交付列表。
 * 规则：交付节点必须存在；同一成员对同一节点只能提交一次（防重复覆盖）。
 */
export function submitMilestone(
  milestones: Milestone[],
  submissions: Submission[],
  submission: Submission,
): Submission[] {
  const milestone = milestones.find((item) => item.id === submission.milestoneId);
  if (!milestone) {
    throw new MilestoneError(`交付节点不存在：${submission.milestoneId}`);
  }
  if (Number.isNaN(Date.parse(submission.submittedAt))) {
    throw new MilestoneError(`提交时间格式非法：${submission.submittedAt}`);
  }
  const duplicated = submissions.some(
    (item) =>
      item.milestoneId === submission.milestoneId && item.memberId === submission.memberId,
  );
  if (duplicated) {
    throw new MilestoneError(
      `成员 ${submission.memberId} 已提交过「${STAGE_LABELS[milestone.stage]}」阶段的成果`,
    );
  }
  return [...submissions, { ...submission }];
}
