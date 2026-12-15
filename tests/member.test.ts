import { addMember, assertMembersExist, findMember, listMembers, MemberError } from '../src/member';
import { Member } from '../src/types';

const base: Member[] = [{ id: 'm1', name: '张三' }];

describe('addMember - 成员添加与校验', () => {
  it('Given 合法成员，When 添加，Then 返回新数组且不修改原数组', () => {
    const next = addMember(base, { id: 'm2', name: '李四' });
    expect(base).toHaveLength(1);
    expect(next).toHaveLength(2);
    expect(next[1]).toEqual({ id: 'm2', name: '李四' });
  });

  it('Given 姓名为空白，When 添加，Then 抛出 MemberError', () => {
    expect(() => addMember(base, { id: 'm2', name: '   ' })).toThrow(MemberError);
  });

  it('Given ID 已存在，When 添加，Then 抛出「已存在」错误', () => {
    expect(() => addMember(base, { id: 'm1', name: '李四' })).toThrow('已存在');
  });

  it('Given 姓名重复，When 添加，Then 抛出「重复」错误', () => {
    expect(() => addMember(base, { id: 'm2', name: '张三' })).toThrow('重复');
  });
});

describe('findMember / assertMembersExist - 成员查找与存在性校验', () => {
  it('Given 已存在成员，When 按 ID 查找，Then 返回该成员', () => {
    expect(findMember(base, 'm1')?.name).toBe('张三');
  });

  it('Given 不存在的 ID，When 校验存在性，Then 抛出 MemberError', () => {
    expect(() => assertMembersExist(base, ['m9'])).toThrow(MemberError);
  });

  it('Given 全部存在的 ID，When 校验存在性，Then 不抛错', () => {
    expect(() => assertMembersExist(base, ['m1'])).not.toThrow();
  });
});

describe('listMembers - 列出成员', () => {
  it('Given 成员列表，When 列出，Then 返回内容相同但引用不同的副本', () => {
    const copy = listMembers(base);
    expect(copy).toEqual(base);
    expect(copy).not.toBe(base);
  });
});
