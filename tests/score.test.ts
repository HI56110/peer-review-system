import { groupStatistics, rankMembers } from '../src/score';
import { Member, Review } from '../src/types';

function makeReview(
  reviewerId: string,
  revieweeId: string,
  contribution: number,
  collaboration: number,
  quality: number,
): Review {
  return { reviewerId, revieweeId, scores: { contribution, collaboration, quality } };
}

const members: Member[] = [
  { id: 'm1', name: '张三' },
  { id: 'm2', name: '李四' },
  { id: 'm3', name: '王五' },
];

describe('rankMembers - 成员排名', () => {
  it('Given 仅李四收到评价，When 排名，Then 李四排第一且暂无评价者 rank 为 0', () => {
    const reviews: Review[] = [
      makeReview('m1', 'm2', 5, 5, 5), // 平均 5
      makeReview('m3', 'm2', 3, 3, 3), // 平均 3
    ];
    const ranking = rankMembers(members, reviews);

    expect(ranking[0].id).toBe('m2');
    expect(ranking[0].rank).toBe(1);
    expect(ranking[0].score).toBe(4);

    const unscored = ranking.filter((item) => item.id !== 'm2');
    expect(unscored.every((item) => item.rank === 0)).toBe(true);
  });

  it('Given 全员无评价，When 排名，Then 所有人 rank 均为 0', () => {
    const ranking = rankMembers(members, []);
    expect(ranking.every((item) => item.rank === 0 && item.score === null)).toBe(true);
  });
});

describe('groupStatistics - 小组统计', () => {
  it('Given 3 名成员 2 条互评，When 统计，Then 计数、平均分与完成率正确', () => {
    const reviews: Review[] = [
      makeReview('m1', 'm2', 5, 5, 5), // 5
      makeReview('m3', 'm2', 3, 3, 3), // 3
    ];
    const stats = groupStatistics(members, reviews);

    expect(stats.memberCount).toBe(3);
    expect(stats.reviewCount).toBe(2);
    expect(stats.average).toBe(4);
    expect(stats.highest).toBe(4);
    expect(stats.lowest).toBe(4);
    // 理论上应提交 3 * 2 = 6 条，实际 2 条
    expect(stats.completionRate).toBe(0.33);
  });

  it('Given 空小组，When 统计，Then 各项为 0 或 null', () => {
    const stats = groupStatistics([], []);
    expect(stats.memberCount).toBe(0);
    expect(stats.average).toBeNull();
    expect(stats.completionRate).toBe(0);
  });
});
