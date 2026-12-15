import { PermissionError, assignRole, assertCan, can, roleOf } from '../src/permission';
import { RoleAssignment } from '../src/types';

describe('can - 角色权限判定', () => {
  it('Given 组长，When 判定管理角色与修改他人任务，Then 均有权限', () => {
    expect(can('leader', 'manage-roles')).toBe(true);
    expect(can('leader', 'edit-any-task')).toBe(true);
  });

  it('Given 普通成员，When 判定管理角色，Then 无权限', () => {
    expect(can('member', 'manage-roles')).toBe(false);
    expect(can('member', 'edit-any-task')).toBe(false);
  });

  it('Given 普通成员，When 判定编辑自己任务与互评，Then 有权限', () => {
    expect(can('member', 'edit-own-task')).toBe(true);
    expect(can('member', 'review-peers')).toBe(true);
  });

  it('Given 记录员，When 判定归档整套成果，Then 有权限（其他普通角色无）', () => {
    expect(can('recorder', 'submit-team-deliverable')).toBe(true);
    expect(can('presenter', 'submit-team-deliverable')).toBe(false);
  });
});

describe('assertCan - 权限断言', () => {
  it('Given 普通成员尝试分配角色，When 断言，Then 抛出 PermissionError', () => {
    expect(() => assertCan('member', 'manage-roles')).toThrow(PermissionError);
  });

  it('Given 组长执行管理角色，When 断言，Then 通过', () => {
    expect(() => assertCan('leader', 'manage-roles')).not.toThrow();
  });
});

describe('roleOf - 查询成员角色', () => {
  const assignments: RoleAssignment[] = [{ memberId: 'm1', role: 'leader' }];

  it('Given 已分配组长的成员，When 查询，Then 返回 leader', () => {
    expect(roleOf(assignments, 'm1')).toBe('leader');
  });

  it('Given 未分配角色的成员，When 查询，Then 默认视为普通成员', () => {
    expect(roleOf(assignments, 'm2')).toBe('member');
  });
});

describe('assignRole - 角色分配与轮换', () => {
  it('Given 空角色表，When 分配组长，Then 返回新数组且含该分配（不修改入参）', () => {
    const original: RoleAssignment[] = [];
    const next = assignRole(original, 'm1', 'leader');

    expect(original).toHaveLength(0);
    expect(next).toEqual([{ memberId: 'm1', role: 'leader' }]);
  });

  it('Given m1 已是组长，When 将组长转给 m2，Then 同一角色只保留 m2（角色轮换）', () => {
    const next = assignRole([{ memberId: 'm1', role: 'leader' }], 'm2', 'leader');

    expect(next).toEqual([{ memberId: 'm2', role: 'leader' }]);
  });

  it('Given m1 同时是组长与被分配记录员，When 改任记录员，Then 只保留新角色', () => {
    const next = assignRole([{ memberId: 'm1', role: 'leader' }], 'm1', 'recorder');

    expect(next).toEqual([{ memberId: 'm1', role: 'recorder' }]);
  });

  it('Given m1 是汇报人，When 收回为普通成员，Then 角色表中不再有 m1', () => {
    const next = assignRole([{ memberId: 'm1', role: 'presenter' }], 'm1', 'member');

    expect(next).toEqual([]);
  });

  it('Given 成员 ID 为空，When 分配角色，Then 抛出 PermissionError', () => {
    expect(() => assignRole([], '  ', 'leader')).toThrow(PermissionError);
  });
});
