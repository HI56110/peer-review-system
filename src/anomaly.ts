import { DIMENSIONS, MAX_SCORE, MIN_SCORE } from './peerReview';
import { AnomalyFlag, Member, Review, ReviewScore } from './types';

/** 至少给出这么多条互评才判定「异常」，避免单人一次评价被误伤 */
export const MIN_REVIEWS_FOR_ANOMALY = 2;

function isAll(scores: ReviewScore, value: number): boolean {
  return DIMENSIONS.every((dimension) => scores[dimension] === value);
}

function sameScores(a: ReviewScore, b: ReviewScore): boolean {
  return DIMENSIONS.every((dimension) => a[dimension] === b[dimension]);
}

/**
 * 静态检测异常互评：全部满分、全部最低分、给所有队友分数完全雷同。
 * 仅产出「提示教师复核」的标记，不参与得分计算，避免误判。
 */
export function detectAnomalies(members: Member[], reviews: Review[]): AnomalyFlag[] {
  const flags: AnomalyFlag[] = [];

  for (const member of members) {
    const given = reviews.filter((review) => review.reviewerId === member.id);
    if (given.length < MIN_REVIEWS_FOR_ANOMALY) {
      continue;
    }

    if (given.every((review) => isAll(review.scores, MAX_SCORE))) {
      flags.push({
        reviewerId: member.id,
        type: 'all-max',
        detail: `${member.name} 给全部 ${given.length} 位队友都打了满分，建议教师复核`,
      });
      continue;
    }

    if (given.every((review) => isAll(review.scores, MIN_SCORE))) {
      flags.push({
        reviewerId: member.id,
        type: 'all-min',
        detail: `${member.name} 给全部 ${given.length} 位队友都打了最低分，建议教师复核`,
      });
      continue;
    }

    const first = given[0];
    if (given.every((review) => sameScores(review.scores, first.scores))) {
      flags.push({
        reviewerId: member.id,
        type: 'identical',
        detail: `${member.name} 给 ${given.length} 位队友的分数完全雷同，建议教师复核`,
      });
    }
  }

  return flags;
}
