import { listReviewsFor, submitReviewForGroup } from '../src/groupReview';
import { Member, Review } from '../src/types';

const members: Member[] = [
  { id: 'm1', name: '张三' },
  { id: 'm2', name: '李四' },
];

function makeReview(reviewerId: string, revieweeId: string): Review {
  return {
    reviewerId,
    revieweeId,
    scores: { contribution: 4, collaboration: 5, quality: 4 },
  };
}

describe('submitReviewForGroup - 组内互评提交', () => {
  it('Given 评价双方都存在，When 提交互评，Then 记录成功', () => {
    const next = submitReviewForGroup(members, [], makeReview('m1', 'm2'));
    expect(next).toHaveLength(1);
  });

  it('Given 被评人不存在，When 提交互评，Then 抛出「成员不存在」', () => {
    expect(() => submitReviewForGroup(members, [], makeReview('m1', 'm9'))).toThrow('不存在');
  });

  it('Given 评价人给自己打分，When 提交互评，Then 抛出「禁止自评」', () => {
    expect(() => submitReviewForGroup(members, [], makeReview('m1', 'm1'))).toThrow('自评');
  });
});

describe('listReviewsFor - 查询某成员收到的评价', () => {
  it('Given 多条互评，When 查询某成员，Then 只返回针对他的评价', () => {
    const reviews = [makeReview('m1', 'm2'), makeReview('m2', 'm1')];
    expect(listReviewsFor(reviews, 'm2')).toHaveLength(1);
  });
});
