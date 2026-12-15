import { PeerReviewError } from '../src/peerReview';
import { SelfReviewError, compareSelfWithPeer, submitSelfReview } from '../src/selfReview';
import { Member, Review, SelfReview } from '../src/types';

const members: Member[] = [
  { id: 'm1', name: '张三' },
  { id: 'm2', name: '李四' },
];

const selfReview: SelfReview = {
  memberId: 'm1',
  scores: { contribution: 5, collaboration: 5, quality: 5 },
};

describe('submitSelfReview - 提交自评', () => {
  it('Given 首次自评，When 提交，Then 返回新数组且不修改入参', () => {
    const original: SelfReview[] = [];
    const next = submitSelfReview(original, selfReview);

    expect(original).toHaveLength(0);
    expect(next).toHaveLength(1);
  });

  it('Given 同一成员重复自评，When 提交，Then 抛出 SelfReviewError', () => {
    expect(() => submitSelfReview([selfReview], selfReview)).toThrow(SelfReviewError);
  });

  it('Given 自评分值越界，When 提交，Then 抛出 PeerReviewError', () => {
    const invalid: SelfReview = {
      memberId: 'm2',
      scores: { contribution: 6, collaboration: 5, quality: 5 },
    };
    expect(() => submitSelfReview([], invalid)).toThrow(PeerReviewError);
  });
});

describe('compareSelfWithPeer - 自评与互评对照', () => {
  const peerReviews: Review[] = [
    {
      reviewerId: 'm2',
      revieweeId: 'm1',
      scores: { contribution: 4, collaboration: 4, quality: 4 },
    },
  ];

  it('Given 自评 5 分且互评 4 分，When 对照，Then 差值为 +1（高估自己）', () => {
    const [row] = compareSelfWithPeer(members, peerReviews, [selfReview]);

    expect(row.selfScore).toBe(5);
    expect(row.peerScore).toBe(4);
    expect(row.gap).toBe(1);
  });

  it('Given 成员未提交自评，When 对照，Then 自评分与差值均为 null', () => {
    const rows = compareSelfWithPeer(members, peerReviews, []);
    const target = rows.find((row) => row.memberId === 'm1');

    expect(target?.selfScore).toBeNull();
    expect(target?.gap).toBeNull();
  });

  it('Given 成员暂无互评，When 对照，Then 互评分与差值均为 null', () => {
    const [row] = compareSelfWithPeer(members, [], [selfReview]);

    expect(row.peerScore).toBeNull();
    expect(row.gap).toBeNull();
  });

  it('Given 未显式声明匿名，When 对照，Then 默认按匿名处理', () => {
    const [row] = compareSelfWithPeer(members, [], [selfReview]);

    expect(row.anonymous).toBe(true);
  });

  it('Given 显式声明非匿名，When 对照，Then anonymous 为 false', () => {
    const [row] = compareSelfWithPeer(members, [], [{ ...selfReview, anonymous: false }]);

    expect(row.anonymous).toBe(false);
  });

  it('Given 多名成员，When 对照，Then 按成员列表顺序返回且数量一致', () => {
    const rows = compareSelfWithPeer(members, peerReviews, [selfReview]);

    expect(rows.map((row) => row.memberId)).toEqual(['m1', 'm2']);
    expect(rows).toHaveLength(members.length);
  });
});
