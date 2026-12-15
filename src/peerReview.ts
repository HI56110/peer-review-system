import { Dimension, Member, Review, ReviewScore } from './types';

/** 单维度合法分值区间（闭区间） */
export const MIN_SCORE = 1;
export const MAX_SCORE = 5;

/** 参与计算的评分维度 */
export const DIMENSIONS: Dimension[] = ['contribution', 'collaboration', 'quality'];

/** 互评业务异常：用于区分「可预期的业务错误」与「程序缺陷」 */
export class PeerReviewError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PeerReviewError';
  }
}

/** 校验单个分值：必须是 1-5 的整数 */
export function validateScore(score: number): void {
  if (!Number.isInteger(score) || score < MIN_SCORE || score > MAX_SCORE) {
    throw new PeerReviewError(
      `分数必须是 ${MIN_SCORE}-${MAX_SCORE} 之间的整数，收到：${score}`,
    );
  }
}

/** 校验一组三维分值 */
export function validateReviewScore(scores: ReviewScore): void {
  for (const dimension of DIMENSIONS) {
    validateScore(scores[dimension]);
  }
}

/**
 * 提交一条互评，返回新的互评列表（不修改入参，保持不可变性）。
 * 规则：禁止自评；同一评价人对同一被评人只能评价一次；分值必须合法。
 */
export function submitReview(reviews: Review[], review: Review): Review[] {
  if (review.reviewerId === review.revieweeId) {
    throw new PeerReviewError('不能给自己打分（禁止自评）');
  }

  validateReviewScore(review.scores);

  const duplicated = reviews.some(
    (item) =>
      item.reviewerId === review.reviewerId && item.revieweeId === review.revieweeId,
  );
  if (duplicated) {
    throw new PeerReviewError('同一评价人不能重复评价同一队友');
  }

  return [...reviews, review];
}

/** 单条互评的三维平均分 */
function averageOfReview(scores: ReviewScore): number {
  const sum = DIMENSIONS.reduce((total, dimension) => total + scores[dimension], 0);
  return sum / DIMENSIONS.length;
}

/**
 * 计算某成员收到的互评综合得分（各评价人平均分的平均值，保留两位小数）。
 * 若无任何有效评价，返回 null（表示「暂无评价」，而非 0 分）。
 */
export function computeMemberScore(reviews: Review[], memberId: string): number | null {
  const received = reviews.filter((review) => review.revieweeId === memberId);
  if (received.length === 0) {
    return null;
  }

  const total = received.reduce((sum, review) => sum + averageOfReview(review.scores), 0);
  return Math.round((total / received.length) * 100) / 100;
}

/** 汇总全组成员得分：成员 id -> 综合得分（无评价为 null） */
export function summarize(
  members: Member[],
  reviews: Review[],
): Record<string, number | null> {
  const result: Record<string, number | null> = {};
  for (const member of members) {
    result[member.id] = computeMemberScore(reviews, member.id);
  }
  return result;
}
