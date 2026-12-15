import {
  TaskError,
  addTask,
  assignTask,
  canStartTask,
  childTasks,
  detectCycle,
  orderByDependency,
  unmetDependencies,
  updateTaskStatus,
} from '../src/task';
import { Task } from '../src/types';

function makeTask(id: string, dependsOn: string[] = [], parentId?: string): Task {
  return { id, title: `任务 ${id}`, status: 'todo', dependsOn, parentId };
}

describe('addTask - 新增任务与依赖校验', () => {
  it('Given 空看板，When 新增任务，Then 返回新数组且不修改入参', () => {
    const original: Task[] = [];
    const next = addTask(original, makeTask('t1'));

    expect(original).toHaveLength(0);
    expect(next.map((task) => task.id)).toEqual(['t1']);
  });

  it('Given 已存在任务 t1，When 新增依赖 t1 的 t2，Then 依赖关系被保留', () => {
    const tasks = addTask([], makeTask('t1'));
    const next = addTask(tasks, makeTask('t2', ['t1']));

    expect(next[1].dependsOn).toEqual(['t1']);
  });

  it('Given 任务 ID 重复，When 新增，Then 抛出 TaskError', () => {
    const tasks = addTask([], makeTask('t1'));
    expect(() => addTask(tasks, makeTask('t1'))).toThrow('任务 ID 已存在');
  });

  it('Given 任务标题为空，When 新增，Then 抛出 TaskError', () => {
    expect(() => addTask([], { id: 't1', title: '  ', status: 'todo' })).toThrow(
      '任务标题不能为空',
    );
  });

  it('Given 依赖不存在的前置任务，When 新增，Then 抛出 TaskError', () => {
    expect(() => addTask([], makeTask('t2', ['ghost']))).toThrow('前置任务不存在');
  });

  it('Given 任务依赖自己，When 新增，Then 抛出 TaskError', () => {
    expect(() => addTask([], makeTask('t1', ['t1']))).toThrow('不能依赖自己');
  });
});

describe('detectCycle - 依赖环检测', () => {
  it('Given 链式依赖 a<-b<-c，When 检测，Then 返回 null', () => {
    const tasks = [makeTask('a'), makeTask('b', ['a']), makeTask('c', ['b'])];
    expect(detectCycle(tasks)).toBeNull();
  });

  it('Given a 依赖 b 且 b 依赖 a，When 检测，Then 返回环路径', () => {
    const tasks = [makeTask('a', ['b']), makeTask('b', ['a'])];
    expect(detectCycle(tasks)).toEqual(['a', 'b', 'a']);
  });

  it('Given 三任务构成闭环，When 检测，Then 返回包含三个节点的环', () => {
    const tasks = [makeTask('a', ['c']), makeTask('b', ['a']), makeTask('c', ['b'])];
    expect(detectCycle(tasks)).toHaveLength(4);
  });
});

describe('canStartTask / unmetDependencies - 前置任务约束', () => {
  const tasks = [makeTask('t1'), makeTask('t2', ['t1'])];

  it('Given 前置任务未完成，When 判断 t2 能否开工，Then 不能且返回未完成依赖', () => {
    expect(canStartTask(tasks, 't2')).toBe(false);
    expect(unmetDependencies(tasks, 't2')).toEqual(['t1']);
  });

  it('Given 前置任务已完成，When 判断 t2 能否开工，Then 可以开工', () => {
    const done = updateTaskStatus(tasks, 't1', 'done');
    expect(canStartTask(done, 't2')).toBe(true);
    expect(unmetDependencies(done, 't2')).toEqual([]);
  });

  it('Given 任务不存在，When 查询依赖，Then 抛出 TaskError', () => {
    expect(() => unmetDependencies(tasks, 'ghost')).toThrow(TaskError);
  });
});

describe('updateTaskStatus - 状态流转', () => {
  const tasks = [makeTask('t1'), makeTask('t2', ['t1'])];

  it('Given 前置任务未完成，When 将 t2 置为进行中，Then 抛出 TaskError', () => {
    expect(() => updateTaskStatus(tasks, 't2', 'doing')).toThrow('前置任务未完成');
  });

  it('Given 前置任务未完成，When 将 t2 置为已完成，Then 抛出 TaskError', () => {
    expect(() => updateTaskStatus(tasks, 't2', 'done')).toThrow(TaskError);
  });

  it('Given 前置任务已完成，When 将 t2 置为已完成，Then 返回新的任务列表', () => {
    const afterT1 = updateTaskStatus(tasks, 't1', 'done');
    const afterT2 = updateTaskStatus(afterT1, 't2', 'done');

    expect(afterT2.map((task) => task.status)).toEqual(['done', 'done']);
    expect(tasks[1].status).toBe('todo');
  });

  it('Given 任意状态，When 回退为待办，Then 不受依赖限制', () => {
    expect(() => updateTaskStatus(tasks, 't2', 'todo')).not.toThrow();
  });
});

describe('orderByDependency - 拓扑排序', () => {
  it('Given 乱序的依赖任务，When 排序，Then 前置任务排在前', () => {
    const tasks = [makeTask('c', ['b']), makeTask('b', ['a']), makeTask('a')];
    expect(orderByDependency(tasks).map((task) => task.id)).toEqual(['a', 'b', 'c']);
  });

  it('Given 存在循环依赖，When 排序，Then 抛出 TaskError', () => {
    const tasks = [makeTask('a', ['b']), makeTask('b', ['a'])];
    expect(() => orderByDependency(tasks)).toThrow('循环');
  });
});

describe('childTasks / assignTask - 子任务与任务移交', () => {
  const tasks = [makeTask('t1'), makeTask('t1-1', [], 't1'), makeTask('t1-2', [], 't1')];

  it('Given 任务有两个子任务，When 查询子任务，Then 返回两个子任务', () => {
    expect(childTasks(tasks, 't1').map((task) => task.id)).toEqual(['t1-1', 't1-2']);
  });

  it('Given 组长移交任务，When 指派成员 m2，Then 任务负责人变更（不修改入参）', () => {
    const next = assignTask(tasks, 't1-1', 'm2');

    expect(next[1].assigneeId).toBe('m2');
    expect(tasks[1].assigneeId).toBeUndefined();
  });

  it('Given 任务不存在，When 指派负责人，Then 抛出 TaskError', () => {
    expect(() => assignTask(tasks, 'ghost', 'm2')).toThrow(TaskError);
  });
});
