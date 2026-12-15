import {
  computeMemberScore,
  MAX_SCORE,
  MIN_SCORE,
  PeerReviewError,
  submitReview,
  summarize,
  validateScore,
} from '../src/peerReview';
import { Member, Review } from '../src/types';

/** 构造一条合法互评的便捷函数 */
function makeReview(
  reviewerId: string,
  revieweeId: string,
  contribution: number,
  collaboration: number,
  quality: number,
): Review {
  return {
    reviewerId,
    revieweeId,
    scores: { contribution, collaboration, quality },
  };
}

describe('validateScore - 分值边界校验', () => {
  it('Given 分值为 1，When 校验，Then 通过', () => {
    expect(() => validateScore(MIN_SCORE)).not.toThrow();
  });

  it('Given 分值为 5，When 校验，Then 通过', () => {
    expect(() => validateScore(MAX_SCORE)).not.toThrow();
  });

  it('Given 分值为 0 或 6，When 校验，Then 抛出 PeerReviewError', () => {
    expect(() => validateScore(0)).toThrow(PeerReviewError);
    expect(() => validateScore(6)).toThrow(PeerReviewError);
  });

  it('Given 分值为小数 3.5，When 校验，Then 抛出 PeerReviewError', () => {
    expect(() => validateScore(3.5)).toThrow(PeerReviewError);
  });
});

describe('submitReview - 提交互评', () => {
  it('Given 合法互评，When 提交，Then 返回新数组且长度 +1（不修改原数组）', () => {
    const original: Review[] = [];
    const review = makeReview('A', 'B', 4, 4, 5);

    const next = submitReview(original, review);

    expect(original).toHaveLength(0);
    expect(next).toHaveLength(1);
    expect(next[0]).toEqual(review);
  });

  it('Given 评价人等于被评人，When 提交，Then 抛出「禁止自评」', () => {
    const review = makeReview('A', 'A', 5, 5, 5);
    expect(() => submitReview([], review)).toThrow('禁止自评');
  });

  it('Given 同一人对同一队友重复评价，When 提交，Then 抛出重复评价错误', () => {
    const first = makeReview('A', 'B', 4, 4, 4);
    const duplicated = makeReview('A', 'B', 5, 5, 5);
    expect(() => submitReview([first], duplicated)).toThrow('重复评价');
  });

  it('Given 分值越界的互评，When 提交，Then 抛出 PeerReviewError', () => {
    const invalid = makeReview('A', 'B', 6, 4, 4);
    expect(() => submitReview([], invalid)).toThrow(PeerReviewError);
  });
});

describe('computeMemberScore - 综合得分', () => {
  it('Given 无任何评价，When 计算，Then 返回 null', () => {
    expect(computeMemberScore([], 'B')).toBeNull();
  });

  it('Given 两位队友分别给 B 打分，When 计算，Then 返回平均分的平均值', () => {
    const reviews: Review[] = [
      makeReview('A', 'B', 4, 4, 4), // 平均 4
      makeReview('C', 'B', 5, 5, 5), // 平均 5
    ];
    // (4 + 5) / 2 = 4.5
    expect(computeMemberScore(reviews, 'B')).toBe(4.5);
  });

  it('Given 存在对 B 的小数结果，When 计算，Then 保留两位小数', () => {
    const reviews: Review[] = [
      makeReview('A', 'B', 4, 5, 5), // 平均 4.666...
      makeReview('C', 'B', 5, 4, 4), // 平均 4.333...
    ];
    // 两人平均：(4.6667 + 4.3333) / 2 = 4.5
    expect(computeMemberScore(reviews, 'B')).toBe(4.5);
  });
});

describe('summarize - 全组汇总', () => {
  it('Given 三名成员且仅部分收到评价，When 汇总，Then 未收到评价者为 null', () => {
    const members: Member[] = [
      { id: 'A', name: '张三' },
      { id: 'B', name: '李四' },
      { id: 'C', name: '王五' },
    ];
    const reviews: Review[] = [makeReview('A', 'B', 4, 4, 4)];

    expect(summarize(members, reviews)).toEqual({
      A: null,
      B: 4,
      C: null,
    });
  });
});
