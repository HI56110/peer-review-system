import { Task, TaskStatus } from './types';

/** 任务看板业务异常 */
export class TaskError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TaskError';
  }
}

/** 按 ID 查找任务 */
export function findTask(tasks: Task[], taskId: string): Task | undefined {
  return tasks.find((task) => task.id === taskId);
}

/**
 * 检测任务依赖图中的环，返回一条环路径（如 ['a','b','a']），无环时返回 null。
 * 使用深度优先遍历 + 访问状态标记，避免递归处理重复子图。
 */
export function detectCycle(tasks: Task[]): string[] | null {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];

  const walk = (id: string): string[] | null => {
    if (visiting.has(id)) {
      return [...stack.slice(stack.indexOf(id)), id];
    }
    if (visited.has(id)) {
      return null;
    }
    visiting.add(id);
    stack.push(id);
    for (const dependency of byId.get(id)?.dependsOn ?? []) {
      const cycle = walk(dependency);
      if (cycle) {
        return cycle;
      }
    }
    stack.pop();
    visiting.delete(id);
    visited.add(id);
    return null;
  };

  for (const task of tasks) {
    const cycle = walk(task.id);
    if (cycle) {
      return cycle;
    }
  }
  return null;
}

/**
 * 新增任务（含子任务），返回新任务列表。
 * 规则：ID 唯一非空、标题非空、前置任务必须已存在、不能依赖自己、不能形成环。
 */
export function addTask(tasks: Task[], task: Task): Task[] {
  const id = task.id.trim();
  const title = task.title.trim();
  if (!id) {
    throw new TaskError('任务 ID 不能为空');
  }
  if (!title) {
    throw new TaskError('任务标题不能为空');
  }
  if (tasks.some((item) => item.id === id)) {
    throw new TaskError(`任务 ID 已存在：${id}`);
  }

  const dependsOn = task.dependsOn ?? [];
  if (dependsOn.includes(id)) {
    throw new TaskError(`任务不能依赖自己：${id}`);
  }
  for (const dependency of dependsOn) {
    if (!tasks.some((item) => item.id === dependency)) {
      throw new TaskError(`前置任务不存在：${dependency}`);
    }
  }

  const next = [...tasks, { ...task, id, title, dependsOn: [...dependsOn] }];
  const cycle = detectCycle(next);
  if (cycle) {
    throw new TaskError(`任务依赖存在循环：${cycle.join(' -> ')}`);
  }
  return next;
}

/** 列出尚未完成的前置任务 ID */
export function unmetDependencies(tasks: Task[], taskId: string): string[] {
  const task = findTask(tasks, taskId);
  if (!task) {
    throw new TaskError(`任务不存在：${taskId}`);
  }
  return (task.dependsOn ?? []).filter(
    (dependency) => findTask(tasks, dependency)?.status !== 'done',
  );
}

/** 判断任务是否可以开工：全部前置任务已完成 */
export function canStartTask(tasks: Task[], taskId: string): boolean {
  return unmetDependencies(tasks, taskId).length === 0;
}

/** 变更任务状态；进入「进行中 / 已完成」前必须满足全部前置依赖 */
export function updateTaskStatus(
  tasks: Task[],
  taskId: string,
  status: TaskStatus,
): Task[] {
  if (!findTask(tasks, taskId)) {
    throw new TaskError(`任务不存在：${taskId}`);
  }
  const unmet = unmetDependencies(tasks, taskId);
  if (status !== 'todo' && unmet.length > 0) {
    throw new TaskError(`前置任务未完成，无法推进任务 ${taskId}：${unmet.join(', ')}`);
  }
  return tasks.map((item) => (item.id === taskId ? { ...item, status } : item));
}

/** 指派任务负责人（组长移交任务用的基础操作） */
export function assignTask(tasks: Task[], taskId: string, assigneeId: string): Task[] {
  if (!findTask(tasks, taskId)) {
    throw new TaskError(`任务不存在：${taskId}`);
  }
  return tasks.map((item) => (item.id === taskId ? { ...item, assigneeId } : item));
}

/** 列出某任务的直接子任务 */
export function childTasks(tasks: Task[], parentId: string): Task[] {
  return tasks.filter((task) => task.parentId === parentId);
}

/** 按依赖关系输出拓扑序（前置任务在前）；存在环时抛错 */
export function orderByDependency(tasks: Task[]): Task[] {
  const cycle = detectCycle(tasks);
  if (cycle) {
    throw new TaskError(`任务依赖存在循环：${cycle.join(' -> ')}`);
  }

  const ordered: Task[] = [];
  const finished = new Set<string>();
  let remaining = [...tasks];

  while (remaining.length > 0) {
    const ready = remaining.filter((task) =>
      (task.dependsOn ?? []).every(
        (dependency) => !findTask(tasks, dependency) || finished.has(dependency),
      ),
    );
    if (ready.length === 0) {
      break;
    }
    ordered.push(...ready);
    for (const task of ready) {
      finished.add(task.id);
    }
    remaining = remaining.filter((task) => !ready.includes(task));
  }
  return ordered;
}
