import { computeMemberScore, DIMENSIONS, validateReviewScore } from './peerReview';
import { Member, Review, ReviewScore, SelfReview } from './types';

/** 自评业务异常 */
export class SelfReviewError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SelfReviewError';
  }
}

/** 单份自评的三维平均分（保留两位小数） */
function averageScore(scores: ReviewScore): number {
  const sum = DIMENSIONS.reduce((total, dimension) => total + scores[dimension], 0);
  return Math.round((sum / DIMENSIONS.length) * 100) / 100;
}

/**
 * 提交自评，返回新的自评列表（不修改入参）。
 * 规则：分值复用互评分值契约（1-5 整数）；每人只能自评一次。
 */
export function submitSelfReview(
  selfReviews: SelfReview[],
  record: SelfReview,
): SelfReview[] {
  if (selfReviews.some((item) => item.memberId === record.memberId)) {
    throw new SelfReviewError(`成员 ${record.memberId} 已提交过自评`);
  }
  validateReviewScore(record.scores);
  return [...selfReviews, { ...record }];
}

/** 自评与互评的对照结果 */
export interface SelfPeerComparison {
  memberId: string;
  name: string;
  selfScore: number | null;
  peerScore: number | null;
  /** 自评 - 互评：正数表示高估自己，负数表示低估 */
  gap: number | null;
  /** 是否为匿名自评（报告中对姓名做脱敏展示） */
  anonymous: boolean;
}

/**
 * 生成「自评 + 互评」双对照：同一成员的自评分与互评综合分并排展示，
 * 任一侧缺失时对应字段为 null，便于报告区分「未自评」与「暂无互评」。
 */
export function compareSelfWithPeer(
  members: Member[],
  reviews: Review[],
  selfReviews: SelfReview[],
): SelfPeerComparison[] {
  return members.map((member) => {
    const self = selfReviews.find((item) => item.memberId === member.id);
    const selfScore = self ? averageScore(self.scores) : null;
    const peerScore = computeMemberScore(reviews, member.id);
    const gap =
      selfScore === null || peerScore === null
        ? null
        : Math.round((selfScore - peerScore) * 100) / 100;

    return {
      memberId: member.id,
      name: member.name,
      selfScore,
      peerScore,
      gap,
      anonymous: self?.anonymous ?? true,
    };
  });
}
