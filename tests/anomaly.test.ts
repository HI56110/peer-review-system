import { MIN_REVIEWS_FOR_ANOMALY, detectAnomalies } from '../src/anomaly';
import { Member, Review } from '../src/types';

const members: Member[] = [
  { id: 'm1', name: '张三' },
  { id: 'm2', name: '李四' },
  { id: 'm3', name: '王五' },
];

function review(reviewerId: string, revieweeId: string, score: number): Review {
  return {
    reviewerId,
    revieweeId,
    scores: { contribution: score, collaboration: score, quality: score },
  };
}

describe('detectAnomalies - 互评防刷检测', () => {
  it('Given 某成员给两位队友都打满分，When 检测，Then 标记 all-max', () => {
    const reviews = [review('m1', 'm2', 5), review('m1', 'm3', 5)];
    const flags = detectAnomalies(members, reviews);

    expect(flags).toHaveLength(1);
    expect(flags[0]).toMatchObject({ reviewerId: 'm1', type: 'all-max' });
    expect(flags[0].detail).toContain('张三');
  });

  it('Given 某成员给两位队友都打最低分，When 检测，Then 标记 all-min', () => {
    const reviews = [review('m1', 'm2', 1), review('m1', 'm3', 1)];
    const flags = detectAnomalies(members, reviews);

    expect(flags).toHaveLength(1);
    expect(flags[0].type).toBe('all-min');
  });

  it('Given 某成员给多位队友打的分数完全雷同，When 检测，Then 标记 identical', () => {
    const reviews = [review('m1', 'm2', 3), review('m1', 'm3', 3)];
    const flags = detectAnomalies(members, reviews);

    expect(flags).toHaveLength(1);
    expect(flags[0].type).toBe('identical');
  });

  it('Given 分数存在差异，When 检测，Then 不产生标记（正常互评）', () => {
    const reviews = [review('m1', 'm2', 5), review('m1', 'm3', 3)];
    expect(detectAnomalies(members, reviews)).toEqual([]);
  });

  it('Given 仅有一条互评，When 检测，Then 不判定异常（阈值保护）', () => {
    expect(MIN_REVIEWS_FOR_ANOMALY).toBe(2);
    expect(detectAnomalies(members, [review('m1', 'm2', 5)])).toEqual([]);
  });

  it('Given 没有任何互评，When 检测，Then 返回空标记列表', () => {
    expect(detectAnomalies(members, [])).toEqual([]);
  });

  it('Given 多个评价人分别异常，When 检测，Then 逐人输出标记', () => {
    const reviews = [
      review('m1', 'm2', 5),
      review('m1', 'm3', 5),
      review('m2', 'm1', 1),
      review('m2', 'm3', 1),
    ];
    const flags = detectAnomalies(members, reviews);

    expect(flags.map((flag) => flag.reviewerId)).toEqual(['m1', 'm2']);
    expect(flags.map((flag) => flag.type)).toEqual(['all-max', 'all-min']);
  });
});
