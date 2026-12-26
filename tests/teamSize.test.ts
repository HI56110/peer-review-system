import { TeamError } from '../src/team';
import { assertCanAddMember } from '../src/team';
import { createDemoState, withMember } from '../web/state';

describe('assertCanAddMember - 成员上限校验', () => {
  const config = { minSize: 2, maxSize: 6 };

  it('Given 当前 5 人、上限 6 人，When 再添加一名，Then 不抛异常', () => {
    expect(() => assertCanAddMember(5, config)).not.toThrow();
  });

  it('Given 当前 6 人、上限 6 人，When 再添加一名，Then 抛出 TeamError 并提示已达上限', () => {
    expect(() => assertCanAddMember(6, config)).toThrow(TeamError);
    expect(() => assertCanAddMember(6, config)).toThrow(/已达上限 6 人/);
  });

  it('Given 当前 1 人、下限 2 人，When 继续添加，Then 不因未达下限而被阻止', () => {
    expect(() => assertCanAddMember(1, config)).not.toThrow();
  });

  it('Given 上限小于下限的非法规则，When 校验，Then 抛出 TeamError', () => {
    expect(() => assertCanAddMember(1, { minSize: 5, maxSize: 2 })).toThrow(TeamError);
  });
});

describe('withMember - 界面添加成员接入人数规则', () => {
  it('Given 演示数据有 4 名成员，When 连续添加 2 名，Then 人数达到 6 人上限', () => {
    let state = createDemoState();
    state = withMember(state, '测试甲');
    state = withMember(state, '测试乙');

    expect(state.members).toHaveLength(6);
  });

  it('Given 成员已达 6 人上限，When 再添加第 7 名，Then 抛出 TeamError 且成员数不变', () => {
    let state = createDemoState();
    state = withMember(state, '测试甲');
    state = withMember(state, '测试乙');

    const before = state.members.length;
    expect(() => withMember(state, '测试丙')).toThrow(TeamError);
    expect(state.members).toHaveLength(before);
  });
});
