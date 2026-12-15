import {
  DEFAULT_TEAM_CONFIG,
  TeamError,
  assertTeamFormable,
  assertTeamSize,
  createTeam,
  validateTeamConfig,
} from '../src/team';

describe('validateTeamConfig - 组队规则校验', () => {
  it('Given 默认规则 2-6 人，When 校验，Then 通过', () => {
    expect(() => validateTeamConfig(DEFAULT_TEAM_CONFIG)).not.toThrow();
  });

  it('Given 人数下限为 0，When 校验，Then 抛出 TeamError', () => {
    expect(() => validateTeamConfig({ minSize: 0, maxSize: 6 })).toThrow(TeamError);
  });

  it('Given 人数上限小于下限，When 校验，Then 抛出 TeamError', () => {
    expect(() => validateTeamConfig({ minSize: 4, maxSize: 2 })).toThrow('上限不能小于下限');
  });

  it('Given 截止时间格式非法，When 校验，Then 抛出 TeamError', () => {
    expect(() =>
      validateTeamConfig({ minSize: 2, maxSize: 6, deadline: 'not-a-date' }),
    ).toThrow(TeamError);
  });
});

describe('assertTeamSize - 人数上下限', () => {
  it('Given 人数等于下限 2，When 校验，Then 通过（边界值）', () => {
    expect(() => assertTeamSize(['m1', 'm2'], DEFAULT_TEAM_CONFIG)).not.toThrow();
  });

  it('Given 人数等于上限 6，When 校验，Then 通过（边界值）', () => {
    const ids = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
    expect(() => assertTeamSize(ids, DEFAULT_TEAM_CONFIG)).not.toThrow();
  });

  it('Given 人数只有 1 人，When 校验，Then 抛出「人数必须在 2-6 人之间」', () => {
    expect(() => assertTeamSize(['m1'], DEFAULT_TEAM_CONFIG)).toThrow('2-6 人之间');
  });

  it('Given 人数超过上限 7 人，When 校验，Then 抛出人数越界错误', () => {
    const ids = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'];
    expect(() => assertTeamSize(ids, DEFAULT_TEAM_CONFIG)).toThrow(TeamError);
  });
});

describe('assertTeamFormable - 组队截止时间与成员去重', () => {
  const config = { minSize: 2, maxSize: 4, deadline: '2026-10-01T00:00:00Z' };

  it('Given 截止时间之前组队，When 校验，Then 通过', () => {
    expect(() =>
      assertTeamFormable(['m1', 'm2'], config, '2026-09-30T12:00:00Z'),
    ).not.toThrow();
  });

  it('Given 恰好等于截止时间，When 校验，Then 通过（边界值）', () => {
    expect(() =>
      assertTeamFormable(['m1', 'm2'], config, '2026-10-01T00:00:00Z'),
    ).not.toThrow();
  });

  it('Given 超过截止时间，When 校验，Then 抛出「已超过组队截止时间」', () => {
    expect(() =>
      assertTeamFormable(['m1', 'm2'], config, '2026-10-02T00:00:00Z'),
    ).toThrow('已超过组队截止时间');
  });

  it('Given 同一成员重复入组，When 校验，Then 抛出重复错误', () => {
    expect(() =>
      assertTeamFormable(['m1', 'm1'], config, '2026-09-01T00:00:00Z'),
    ).toThrow('不能重复加入');
  });

  it('Given 当前时间格式非法，When 校验，Then 抛出 TeamError', () => {
    expect(() => assertTeamFormable(['m1', 'm2'], config, 'bad-time')).toThrow(
      '当前时间格式非法',
    );
  });
});

describe('createTeam - 创建小组', () => {
  it('Given 合法输入，When 创建，Then 返回带回显字段且角色为空的小组', () => {
    const team = createTeam(
      { id: 't1', name: '第一组', memberIds: ['m1', 'm2'] },
      DEFAULT_TEAM_CONFIG,
      '2026-09-01T00:00:00Z',
    );

    expect(team).toEqual({
      id: 't1',
      name: '第一组',
      memberIds: ['m1', 'm2'],
      roles: [],
    });
  });

  it('Given 小组名称为空，When 创建，Then 抛出 TeamError', () => {
    expect(() =>
      createTeam(
        { id: 't1', name: '  ', memberIds: ['m1', 'm2'] },
        DEFAULT_TEAM_CONFIG,
        '2026-09-01T00:00:00Z',
      ),
    ).toThrow('小组名称不能为空');
  });

  it('Given 人数不足下限，When 创建，Then 抛出人数越界错误', () => {
    expect(() =>
      createTeam(
        { id: 't1', name: '第一组', memberIds: ['m1'] },
        DEFAULT_TEAM_CONFIG,
        '2026-09-01T00:00:00Z',
      ),
    ).toThrow(TeamError);
  });
});
