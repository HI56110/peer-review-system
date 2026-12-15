import { MemberError } from '../src/member';
import { MilestoneError } from '../src/milestone';
import { can, roleOf } from '../src/permission';
import { PeerReviewError } from '../src/peerReview';
import { validateRubric } from '../src/rubric';
import { TaskError } from '../src/task';
import { Member } from '../src/types';
import {
  STORAGE_KEY,
  createDemoState,
  hasSubmitted,
  parseState,
  serializeState,
  withMember,
  withReview,
  withRole,
  withSelfReview,
  withSubmission,
  withTask,
  withTaskStatus,
} from '../web/state';

describe('createDemoState - 演示数据', () => {
  it('Given 首次打开，When 生成演示数据，Then 含四名成员与完整角色分配', () => {
    const state = createDemoState();

    expect(state.members).toHaveLength(4);
    expect(state.roles).toHaveLength(4);
    expect(roleOf(state.roles, 'm1')).toBe('leader');
    expect(STORAGE_KEY).toBe('peer-review-web:v1');
  });

  it('Given 演示数据，When 校验量表与任务看板，Then 量表合法且存在被依赖阻塞的任务', () => {
    const state = createDemoState();

    expect(() => validateRubric(state.rubric)).not.toThrow();
    expect(state.tasks.length).toBeGreaterThanOrEqual(6);
    expect(state.tasks.some((task) => task.status === 'todo')).toBe(true);
    expect(state.milestones).toHaveLength(4);
  });
});

describe('parseState - 持久化读取', () => {
  it('Given 无本地数据，When 解析，Then 返回演示数据', () => {
    expect(parseState(null).members).toHaveLength(4);
  });

  it('Given 空字符串，When 解析，Then 返回演示数据', () => {
    expect(parseState('   ').members).toHaveLength(4);
  });

  it('Given 损坏的 JSON，When 解析，Then 回退到演示数据而不是抛错', () => {
    expect(parseState('{不是合法 JSON').members).toHaveLength(4);
  });

  it('Given 仅含成员的部分数据，When 解析，Then 其余字段回落默认值', () => {
    const members: Member[] = [{ id: 'm1', name: '独苗' }];
    const state = parseState(JSON.stringify({ members }));

    expect(state.members).toEqual(members);
    expect(state.reviews).toEqual([]);
    expect(state.roles).toEqual([]);
    expect(state.rubric.dimensions).toHaveLength(3);
  });

  it('Given 一份状态，When 序列化后再解析，Then 内容保持一致', () => {
    const state = createDemoState();
    const restored = parseState(serializeState(state));

    expect(restored.members).toEqual(state.members);
    expect(restored.tasks).toEqual(state.tasks);
    expect(restored.reviews).toEqual(state.reviews);
  });
});

describe('withMember - 添加成员', () => {
  it('Given 四名成员，When 添加孙七，Then 新成员 ID 为 m5', () => {
    const next = withMember(createDemoState(), '孙七');

    expect(next.members).toHaveLength(5);
    expect(next.members[4]).toEqual({ id: 'm5', name: '孙七' });
  });

  it('Given 已存在同名成员，When 再次添加，Then 抛出 MemberError', () => {
    expect(() => withMember(createDemoState(), '张三')).toThrow(MemberError);
  });
});

describe('withTask / withTaskStatus - 任务看板', () => {
  it('Given 看板已有 k1-k6，When 新增任务，Then ID 递增为 k7', () => {
    const next = withTask(createDemoState(), { title: '答辩彩排', dependsOn: ['k6'] });

    expect(next.tasks[next.tasks.length - 1]).toMatchObject({ id: 'k7', status: 'todo' });
  });

  it('Given 前置任务不存在，When 新增任务，Then 抛出 TaskError', () => {
    expect(() => withTask(createDemoState(), { title: '孤立任务', dependsOn: ['k99'] })).toThrow(
      TaskError,
    );
  });

  it('Given k4 依赖仍在进行中的 k3，When 开始 k4，Then 抛出依赖未完成错误', () => {
    expect(() => withTaskStatus(createDemoState(), 'k4', 'doing')).toThrow(TaskError);
  });

  it('Given k3 已完成，When 开始 k4，Then 状态变为进行中', () => {
    const done = withTaskStatus(createDemoState(), 'k3', 'done');
    const next = withTaskStatus(done, 'k4', 'doing');

    expect(next.tasks.find((task) => task.id === 'k4')?.status).toBe('doing');
  });
});

describe('withRole - 角色轮换', () => {
  it('Given 张三为组长，When 将组长转给王五，Then 王五拥有管理角色权限', () => {
    const next = withRole(createDemoState(), 'm3', 'leader');

    expect(roleOf(next.roles, 'm3')).toBe('leader');
    expect(roleOf(next.roles, 'm1')).toBe('member');
    expect(can(roleOf(next.roles, 'm3'), 'manage-roles')).toBe(true);
  });
});

describe('withReview - 提交互评', () => {
  it('Given 孙七加入，When 张三评价孙七，Then 互评记录 +1 且保留评语', () => {
    const withNewMember = withMember(createDemoState(), '孙七');
    const before = withNewMember.reviews.length;
    const next = withReview(withNewMember, 'm1', 'm5', { contribution: 4, collaboration: 4, quality: 4 }, '配合顺利');

    expect(next.reviews).toHaveLength(before + 1);
    expect(next.reviews[next.reviews.length - 1].comment).toBe('配合顺利');
  });

  it('Given 评价人等于被评人，When 提交，Then 抛出「禁止自评」', () => {
    expect(() =>
      withReview(createDemoState(), 'm1', 'm1', { contribution: 5, collaboration: 5, quality: 5 }),
    ).toThrow(PeerReviewError);
  });

  it('Given 张三已评价过李四，When 重复评价，Then 抛出重复评价错误', () => {
    expect(() =>
      withReview(createDemoState(), 'm1', 'm2', { contribution: 4, collaboration: 4, quality: 4 }),
    ).toThrow('重复评价');
  });
});

describe('withSelfReview - 自评', () => {
  it('Given 赵六未自评，When 提交自评，Then 自评记录 +1', () => {
    const next = withSelfReview(
      createDemoState(),
      'm4',
      { contribution: 4, collaboration: 4, quality: 4 },
      false,
    );

    expect(next.selfReviews).toHaveLength(4);
    expect(next.selfReviews[3]).toMatchObject({ memberId: 'm4', anonymous: false });
  });

  it('Given 张三已自评，When 再次自评，Then 抛出 SelfReviewError', () => {
    expect(() =>
      withSelfReview(createDemoState(), 'm1', { contribution: 5, collaboration: 5, quality: 5 }, true),
    ).toThrow('已提交过自评');
  });
});

describe('withSubmission / hasSubmitted - 阶段交付', () => {
  it('Given 赵六未交初稿，When 提交，Then 交付记录 +1', () => {
    const next = withSubmission(createDemoState(), 'ms1', 'm4', new Date().toISOString());

    expect(hasSubmitted(next, 'ms1', 'm4')).toBe(true);
    expect(hasSubmitted(createDemoState(), 'ms1', 'm4')).toBe(false);
  });

  it('Given 张三已交初稿，When 重复提交，Then 抛出 MilestoneError', () => {
    expect(() =>
      withSubmission(createDemoState(), 'ms1', 'm1', new Date().toISOString()),
    ).toThrow(MilestoneError);
  });
});
