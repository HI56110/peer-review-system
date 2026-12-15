import { Action, Role, RoleAssignment } from './types';

/** 权限业务异常 */
export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

/** 全部可授权动作 */
const ALL_ACTIONS: Action[] = [
  'edit-own-task',
  'edit-any-task',
  'submit-milestone',
  'review-peers',
  'manage-roles',
  'submit-team-deliverable',
];

/**
 * 角色 -> 动作白名单（最小权限原则）：
 * 只有组长能改他人任务与分配角色；记录员额外负责归档整套成果；其余成员只能编辑自己的任务。
 */
const ROLE_PERMISSIONS: Record<Role, Action[]> = {
  leader: ALL_ACTIONS,
  recorder: ['edit-own-task', 'submit-milestone', 'review-peers', 'submit-team-deliverable'],
  presenter: ['edit-own-task', 'submit-milestone', 'review-peers'],
  researcher: ['edit-own-task', 'submit-milestone', 'review-peers'],
  member: ['edit-own-task', 'submit-milestone', 'review-peers'],
};

/** 判断某角色是否拥有某动作权限 */
export function can(role: Role, action: Action): boolean {
  return ROLE_PERMISSIONS[role].includes(action);
}

/** 断言角色拥有某动作权限，否则抛出 PermissionError */
export function assertCan(role: Role, action: Action): void {
  if (!can(role, action)) {
    throw new PermissionError(`角色「${role}」无权执行动作「${action}」`);
  }
}

/** 查询成员在小组中的角色，未分配时视为普通成员 */
export function roleOf(assignments: RoleAssignment[], memberId: string): Role {
  return assignments.find((item) => item.memberId === memberId)?.role ?? 'member';
}

/**
 * 分配角色并返回新的角色列表（不修改入参）。
 * 同一角色只能由一人担任：若该角色已被他人占用，则自动解除原持有者，实现角色轮换。
 * 传入 'member' 表示收回该成员的特殊角色。
 */
export function assignRole(
  assignments: RoleAssignment[],
  memberId: string,
  role: Role,
): RoleAssignment[] {
  if (!memberId.trim()) {
    throw new PermissionError('成员 ID 不能为空');
  }
  const rest = assignments.filter(
    (item) => item.memberId !== memberId && item.role !== role,
  );
  if (role === 'member') {
    return rest;
  }
  return [...rest, { memberId, role }];
}
