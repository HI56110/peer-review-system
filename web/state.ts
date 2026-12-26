import { submitReviewForGroup } from '../src/groupReview';
import { addMember } from '../src/member';
import { submitMilestone } from '../src/milestone';
import { assignRole } from '../src/permission';
import { submitSelfReview } from '../src/selfReview';
import { assertCanAddMember, DEFAULT_TEAM_CONFIG } from '../src/team';
import { addTask, updateTaskStatus } from '../src/task';
import {
  Member,
  Milestone,
  Review,
  ReviewScore,
  Role,
  RoleAssignment,
  Rubric,
  SelfReview,
  Submission,
  Task,
  TaskStatus,
  TeamConfig,
} from '../src/types';

/** 界面所需的完整应用状态（领域数据 + 量表与组队规则） */
export interface AppState {
  members: Member[];
  roles: RoleAssignment[];
  tasks: Task[];
  milestones: Milestone[];
  submissions: Submission[];
  reviews: Review[];
  selfReviews: SelfReview[];
  rubric: Rubric;
  teamConfig: TeamConfig;
}

/** localStorage 键名，用于界面状态持久化 */
export const STORAGE_KEY = 'peer-review-web:v1';

/** 界面使用的量表：三维与互评分值一一对应，评语必填 */
export const WEB_RUBRIC: Rubric = {
  dimensions: [
    { key: 'contribution', label: '贡献度', weight: 40 },
    { key: 'collaboration', label: '协作度', weight: 30 },
    { key: 'quality', label: '产出质量', weight: 30 },
  ],
  requireComment: true,
};

/** 相对今天生成 ISO 时间，保证演示数据在任何时间打开都合理 */
function isoDaysFromNow(days: number, hour = 23): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 59, 0, 0);
  return date.toISOString();
}

function makeMilestone(
  id: string,
  stage: Milestone['stage'],
  dueInDays: number,
  penaltyPerDay: number,
): Milestone {
  return { id, stage, dueAt: isoDaysFromNow(dueInDays), penaltyPerDay };
}

/** 内置演示数据：一个组、四个成员、带依赖的看板、四个交付节点与部分互评 */
export function createDemoState(): AppState {
  const members: Member[] = [
    { id: 'm1', name: '张三' },
    { id: 'm2', name: '李四' },
    { id: 'm3', name: '王五' },
    { id: 'm4', name: '赵六' },
  ];

  const roles: RoleAssignment[] = [
    { memberId: 'm1', role: 'leader' },
    { memberId: 'm2', role: 'recorder' },
    { memberId: 'm3', role: 'presenter' },
    { memberId: 'm4', role: 'researcher' },
  ];

  const tasks: Task[] = [
    { id: 'k1', title: '选题调研与资料收集', status: 'done', assigneeId: 'm1', dependsOn: [] },
    { id: 'k2', title: '文献综述', status: 'done', assigneeId: 'm2', dependsOn: ['k1'] },
    { id: 'k3', title: '撰写初稿', status: 'doing', assigneeId: 'm3', dependsOn: ['k2'] },
    { id: 'k3-1', title: '子任务：系统设计章节', status: 'doing', assigneeId: 'm3', parentId: 'k3' },
    { id: 'k4', title: '初稿组内互审', status: 'todo', assigneeId: 'm4', dependsOn: ['k3'] },
    { id: 'k5', title: '终稿排版与查漏', status: 'todo', assigneeId: 'm4', dependsOn: ['k4'] },
    { id: 'k6', title: '答辩 PPT 制作', status: 'todo', assigneeId: 'm3', dependsOn: ['k5'] },
  ];

  const milestones: Milestone[] = [
    makeMilestone('ms1', 'draft', -10, 5),
    makeMilestone('ms2', 'midterm', -3, 8),
    makeMilestone('ms3', 'final', 5, 10),
    makeMilestone('ms4', 'slides', 12, 5),
  ];

  const submissions: Submission[] = [
    { milestoneId: 'ms1', memberId: 'm1', submittedAt: isoDaysFromNow(-10, 18) },
    { milestoneId: 'ms1', memberId: 'm2', submittedAt: isoDaysFromNow(-9, 20) },
    { milestoneId: 'ms1', memberId: 'm3', submittedAt: isoDaysFromNow(-8, 12) },
    { milestoneId: 'ms2', memberId: 'm1', submittedAt: isoDaysFromNow(-3, 15) },
    { milestoneId: 'ms2', memberId: 'm2', submittedAt: isoDaysFromNow(-2, 10) },
  ];

  const reviews: Review[] = [
    { reviewerId: 'm1', revieweeId: 'm2', scores: { contribution: 5, collaboration: 5, quality: 4 } },
    { reviewerId: 'm1', revieweeId: 'm3', scores: { contribution: 4, collaboration: 4, quality: 3 } },
    { reviewerId: 'm1', revieweeId: 'm4', scores: { contribution: 4, collaboration: 3, quality: 4 } },
    { reviewerId: 'm2', revieweeId: 'm1', scores: { contribution: 4, collaboration: 5, quality: 4 } },
    { reviewerId: 'm2', revieweeId: 'm3', scores: { contribution: 4, collaboration: 3, quality: 4 } },
    { reviewerId: 'm3', revieweeId: 'm1', scores: { contribution: 5, collaboration: 4, quality: 5 } },
    { reviewerId: 'm3', revieweeId: 'm2', scores: { contribution: 5, collaboration: 4, quality: 4 } },
    { reviewerId: 'm4', revieweeId: 'm1', scores: { contribution: 5, collaboration: 5, quality: 5 } },
    { reviewerId: 'm4', revieweeId: 'm2', scores: { contribution: 5, collaboration: 5, quality: 5 } },
    { reviewerId: 'm4', revieweeId: 'm3', scores: { contribution: 5, collaboration: 5, quality: 5 } },
  ];

  const selfReviews: SelfReview[] = [
    { memberId: 'm1', scores: { contribution: 5, collaboration: 5, quality: 5 }, anonymous: true },
    { memberId: 'm2', scores: { contribution: 4, collaboration: 4, quality: 4 }, anonymous: false },
    { memberId: 'm3', scores: { contribution: 3, collaboration: 4, quality: 3 }, anonymous: false },
  ];

  return {
    members,
    roles,
    tasks,
    milestones,
    submissions,
    reviews,
    selfReviews,
    rubric: WEB_RUBRIC,
    teamConfig: { ...DEFAULT_TEAM_CONFIG, deadline: isoDaysFromNow(7) },
  };
}

/** 解析持久化数据；损坏或缺失时回退到演示数据，保证界面总能打开 */
export function parseState(raw: string | null): AppState {
  const base = createDemoState();
  if (raw === null || raw.trim() === '') {
    return base;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      members: parsed.members ?? base.members,
      roles: parsed.roles ?? [],
      tasks: parsed.tasks ?? [],
      milestones: parsed.milestones ?? base.milestones,
      submissions: parsed.submissions ?? [],
      reviews: parsed.reviews ?? [],
      selfReviews: parsed.selfReviews ?? [],
      rubric: parsed.rubric ?? base.rubric,
      teamConfig: parsed.teamConfig ?? base.teamConfig,
    };
  } catch {
    return base;
  }
}

export function serializeState(state: AppState): string {
  return JSON.stringify(state);
}

function nextId(prefix: string, ids: string[]): string {
  const max = ids.reduce((acc, id) => {
    const value = Number(id.replace(/^[a-z]+-?/, ''));
    return Number.isFinite(value) ? Math.max(acc, value) : acc;
  }, 0);
  return `${prefix}${max + 1}`;
}

/** 新增成员（校验规则复用 member.ts，重复姓名会抛错） */
export function withMember(state: AppState, name: string): AppState {
  assertCanAddMember(state.members.length, state.teamConfig);
  const id = nextId('m', state.members.map((member) => member.id));
  return { ...state, members: addMember(state.members, { id, name }) };
}

/** 新增任务，可指定前置依赖与父任务 */
export function withTask(
  state: AppState,
  input: { title: string; dependsOn: string[]; parentId?: string },
): AppState {
  const id = nextId('k', state.tasks.map((task) => task.id));
  const task: Task = {
    id,
    title: input.title,
    status: 'todo',
    dependsOn: input.dependsOn,
    parentId: input.parentId,
  };
  return { ...state, tasks: addTask(state.tasks, task) };
}

/** 推进任务状态（依赖未完成会被 task.ts 拦截） */
export function withTaskStatus(
  state: AppState,
  taskId: string,
  status: TaskStatus,
): AppState {
  return { ...state, tasks: updateTaskStatus(state.tasks, taskId, status) };
}

/** 分配/轮换角色 */
export function withRole(state: AppState, memberId: string, role: Role): AppState {
  return { ...state, roles: assignRole(state.roles, memberId, role) };
}

/** 提交一条互评，评语会随记录一起留存 */
export function withReview(
  state: AppState,
  reviewerId: string,
  revieweeId: string,
  scores: ReviewScore,
  comment = '',
): AppState {
  return {
    ...state,
    reviews: submitReviewForGroup(state.members, state.reviews, {
      reviewerId,
      revieweeId,
      scores,
      comment,
    }),
  };
}

/** 提交自评（可匿名） */
export function withSelfReview(
  state: AppState,
  memberId: string,
  scores: ReviewScore,
  anonymous: boolean,
): AppState {
  return {
    ...state,
    selfReviews: submitSelfReview(state.selfReviews, { memberId, scores, anonymous }),
  };
}

/** 记录一次阶段交付 */
export function withSubmission(
  state: AppState,
  milestoneId: string,
  memberId: string,
  submittedAt: string,
): AppState {
  return {
    ...state,
    submissions: submitMilestone(state.milestones, state.submissions, {
      milestoneId,
      memberId,
      submittedAt,
    }),
  };
}

/** 判断某成员是否已提交某交付节点 */
export function hasSubmitted(state: AppState, milestoneId: string, memberId: string): boolean {
  return state.submissions.some(
    (item) => item.milestoneId === milestoneId && item.memberId === memberId,
  );
}
