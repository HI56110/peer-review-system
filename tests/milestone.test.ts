import {
  BASE_SCORE,
  MilestoneError,
  computePenalty,
  daysLate,
  submitMilestone,
  validateMilestone,
} from '../src/milestone';
import { Milestone, Submission } from '../src/types';

const milestone: Milestone = {
  id: 'ms1',
  stage: 'draft',
  dueAt: '2026-05-01T00:00:00Z',
  penaltyPerDay: 5,
};

describe('validateMilestone - 交付节点校验', () => {
  it('Given 合法节点，When 校验，Then 通过', () => {
    expect(() => validateMilestone(milestone)).not.toThrow();
  });

  it('Given 未知阶段，When 校验，Then 抛出 MilestoneError', () => {
    expect(() => validateMilestone({ ...milestone, stage: 'unknown' as never })).toThrow(
      MilestoneError,
    );
  });

  it('Given 截止时间非法，When 校验，Then 抛出 MilestoneError', () => {
    expect(() => validateMilestone({ ...milestone, dueAt: '2026-13-40' })).toThrow(
      '截止时间格式非法',
    );
  });

  it('Given 每日扣分为负数，When 校验，Then 抛出 MilestoneError', () => {
    expect(() => validateMilestone({ ...milestone, penaltyPerDay: -1 })).toThrow(
      '迟交扣分必须是非负数',
    );
  });
});

describe('daysLate - 迟交天数', () => {
  it('Given 提前提交，When 计算，Then 迟交 0 天', () => {
    expect(daysLate(milestone.dueAt, '2026-04-28T00:00:00Z')).toBe(0);
  });

  it('Given 恰好按时提交，When 计算，Then 迟交 0 天（边界值）', () => {
    expect(daysLate(milestone.dueAt, '2026-05-01T00:00:00Z')).toBe(0);
  });

  it('Given 迟交 1 小时，When 计算，Then 记为 1 天（向上取整）', () => {
    expect(daysLate(milestone.dueAt, '2026-05-01T01:00:00Z')).toBe(1);
  });

  it('Given 迟交两天半，When 计算，Then 记为 3 天', () => {
    expect(daysLate(milestone.dueAt, '2026-05-03T12:00:00Z')).toBe(3);
  });

  it('Given 提交时间非法，When 计算，Then 抛出 MilestoneError', () => {
    expect(() => daysLate(milestone.dueAt, 'yesterday')).toThrow('时间格式非法');
  });
});

describe('computePenalty - 迟交扣分', () => {
  it('Given 按时提交，When 计算，Then 满分不扣分', () => {
    expect(computePenalty(milestone, '2026-04-30T00:00:00Z')).toEqual({
      daysLate: 0,
      penalty: 0,
      score: BASE_SCORE,
    });
  });

  it('Given 迟交 2 天且每日扣 5 分，When 计算，Then 扣 10 分得 90 分', () => {
    expect(computePenalty(milestone, '2026-05-03T00:00:00Z')).toEqual({
      daysLate: 2,
      penalty: 10,
      score: 90,
    });
  });

  it('Given 扣分超过基准分，When 计算，Then 得分最低为 0（边界值）', () => {
    const strict: Milestone = { ...milestone, penaltyPerDay: 100 };
    expect(computePenalty(strict, '2026-05-04T00:00:00Z').score).toBe(0);
  });

  it('Given 节点定义非法，When 计算，Then 抛出 MilestoneError', () => {
    expect(() => computePenalty({ ...milestone, penaltyPerDay: -2 }, '2026-05-02T00:00:00Z')).toThrow(
      MilestoneError,
    );
  });
});

describe('submitMilestone - 阶段交付记录', () => {
  it('Given 节点存在且首次提交，When 提交，Then 返回新的交付列表', () => {
    const submissions: Submission[] = [];
    const next = submitMilestone([milestone], submissions, {
      milestoneId: 'ms1',
      memberId: 'm1',
      submittedAt: '2026-04-30T00:00:00Z',
    });

    expect(submissions).toHaveLength(0);
    expect(next).toHaveLength(1);
  });

  it('Given 交付节点不存在，When 提交，Then 抛出 MilestoneError', () => {
    expect(() =>
      submitMilestone([milestone], [], {
        milestoneId: 'ghost',
        memberId: 'm1',
        submittedAt: '2026-04-30T00:00:00Z',
      }),
    ).toThrow('交付节点不存在');
  });

  it('Given 同一成员对同一节点重复提交，When 提交，Then 抛出重复提交错误', () => {
    const existing: Submission[] = [
      { milestoneId: 'ms1', memberId: 'm1', submittedAt: '2026-04-30T00:00:00Z' },
    ];
    expect(() =>
      submitMilestone([milestone], existing, {
        milestoneId: 'ms1',
        memberId: 'm1',
        submittedAt: '2026-05-02T00:00:00Z',
      }),
    ).toThrow('已提交过');
  });

  it('Given 提交时间非法，When 提交，Then 抛出 MilestoneError', () => {
    expect(() =>
      submitMilestone([milestone], [], {
        milestoneId: 'ms1',
        memberId: 'm1',
        submittedAt: 'later',
      }),
    ).toThrow('提交时间格式非法');
  });
});
