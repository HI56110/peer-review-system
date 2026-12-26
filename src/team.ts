import { Team, TeamConfig } from './types';

/** 组队业务异常 */
export class TeamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TeamError';
  }
}

/** 默认组队规则：2-6 人，不限制截止时间 */
export const DEFAULT_TEAM_CONFIG: TeamConfig = { minSize: 2, maxSize: 6 };

/** 校验组队规则本身是否合法 */
export function validateTeamConfig(config: TeamConfig): void {
  if (!Number.isInteger(config.minSize) || config.minSize < 1) {
    throw new TeamError(`组队人数下限必须是正整数，收到：${config.minSize}`);
  }
  if (!Number.isInteger(config.maxSize) || config.maxSize < config.minSize) {
    throw new TeamError(
      `组队人数上限不能小于下限（下限 ${config.minSize}，上限 ${config.maxSize}）`,
    );
  }
  if (config.deadline !== undefined && Number.isNaN(Date.parse(config.deadline))) {
    throw new TeamError(`组队截止时间格式非法：${config.deadline}`);
  }
}

/** 校验小组人数是否落在上下限区间内（闭区间） */
export function assertTeamSize(memberIds: string[], config: TeamConfig): void {
  validateTeamConfig(config);
  if (memberIds.length < config.minSize || memberIds.length > config.maxSize) {
    throw new TeamError(
      `小组人数必须在 ${config.minSize}-${config.maxSize} 人之间，当前 ${memberIds.length} 人`,
    );
  }
}

/**
 * 校验是否还能再添加一名成员。
 * 只检查上限：添加过程中人数可能低于下限，此时不应阻止继续添加。
 */
export function assertCanAddMember(currentCount: number, config: TeamConfig): void {
  validateTeamConfig(config);
  if (currentCount + 1 > config.maxSize) {
    throw new TeamError(
      `小组人数已达上限 ${config.maxSize} 人，无法继续添加：${currentCount} 人 → ${currentCount + 1} 人`,
    );
  }
}

/**
 * 校验当前是否仍可组队：人数合法、未超过截止时间、成员不重复且无空 ID。
 * now 由调用方传入，保证函数可测试（不依赖系统时钟）。
 */
export function assertTeamFormable(
  memberIds: string[],
  config: TeamConfig,
  now: string,
): void {
  assertTeamSize(memberIds, config);

  if (memberIds.some((id) => id.trim() === '')) {
    throw new TeamError('小组成员 ID 不能为空');
  }
  if (new Set(memberIds).size !== memberIds.length) {
    throw new TeamError('同一位成员不能重复加入同一小组');
  }
  if (config.deadline !== undefined) {
    const current = Date.parse(now);
    if (Number.isNaN(current)) {
      throw new TeamError(`当前时间格式非法：${now}`);
    }
    if (current > Date.parse(config.deadline)) {
      throw new TeamError(`已超过组队截止时间：${config.deadline}`);
    }
  }
}

/** 创建小组：通过全部组队规则校验后返回新小组对象（角色为空，待分配） */
export function createTeam(
  input: { id: string; name: string; memberIds: string[] },
  config: TeamConfig,
  now: string,
): Team {
  const id = input.id.trim();
  const name = input.name.trim();
  if (!id) {
    throw new TeamError('小组 ID 不能为空');
  }
  if (!name) {
    throw new TeamError('小组名称不能为空');
  }

  assertTeamFormable(input.memberIds, config, now);

  return { id, name, memberIds: [...input.memberIds], roles: [] };
}
