import { assertMembersExist } from './member';
import { submitReview } from './peerReview';
import { Member, Review } from './types';

/**
 * 组内互评提交：先校验评价人与被评人都属于本小组，再复用基础校验提交。
 * 相比底层 submitReview，这里多了「成员存在性」这一层业务约束。
 */
export function submitReviewForGroup(
  members: Member[],
  reviews: Review[],
  review: Review,
): Review[] {
  assertMembersExist(members, [review.reviewerId, review.revieweeId]);
  return submitReview(reviews, review);
}

/** 列出某成员收到的全部评价 */
export function listReviewsFor(reviews: Review[], memberId: string): Review[] {
  return reviews.filter((review) => review.revieweeId === memberId);
}
