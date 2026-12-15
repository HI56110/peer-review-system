import { Member } from './types';

/** 成员管理业务异常 */
export class MemberError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MemberError';
  }
}

/**
 * 添加成员，返回新的成员列表（不修改入参）。
 * 规则：ID 不能为空且唯一；姓名不能为空且不重复。
 */
export function addMember(members: Member[], member: Member): Member[] {
  const id = member.id.trim();
  const name = member.name.trim();

  if (!id) {
    throw new MemberError('成员 ID 不能为空');
  }
  if (!name) {
    throw new MemberError('成员姓名不能为空');
  }
  if (members.some((item) => item.id === id)) {
    throw new MemberError(`成员 ID 已存在：${id}`);
  }
  if (members.some((item) => item.name === name)) {
    throw new MemberError(`成员姓名重复：${name}`);
  }

  return [...members, { id, name }];
}

/** 列出成员（返回副本，避免外部直接修改内部数组） */
export function listMembers(members: Member[]): Member[] {
  return members.map((item) => ({ ...item }));
}

/** 按 ID 或姓名查找成员 */
export function findMember(members: Member[], idOrName: string): Member | undefined {
  return members.find((item) => item.id === idOrName || item.name === idOrName);
}

/** 校验一组成员 ID 是否都存在于成员列表 */
export function assertMembersExist(members: Member[], ids: string[]): void {
  for (const id of ids) {
    if (!members.some((item) => item.id === id)) {
      throw new MemberError(`成员不存在：${id}`);
    }
  }
}
