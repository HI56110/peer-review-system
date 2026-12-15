import { detectAnomalies } from '../src/anomaly';
import { STAGE_LABELS, computePenalty } from '../src/milestone';
import { DIMENSIONS, MAX_SCORE, MIN_SCORE } from '../src/peerReview';
import { roleOf } from '../src/permission';
import { renderReportHtml } from '../src/report';
import { weightedScore } from '../src/rubric';
import { groupStatistics, rankMembers } from '../src/score';
import { compareSelfWithPeer } from '../src/selfReview';
import { findTask, unmetDependencies } from '../src/task';
import { Dimension, ReviewScore, Role, RubricScores, Task, TaskStatus } from '../src/types';
import { AppState } from './state';

/** 角色中文名 */
export const ROLE_LABELS: Record<Role, string> = {
  leader: '组长',
  recorder: '记录员',
  presenter: '汇报人',
  researcher: '资料员',
  member: '普通成员',
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: '待办',
  doing: '进行中',
  done: '已完成',
};

/** 互评维度中文名 */
export const DIMENSION_LABELS: Record<Dimension, string> = {
  contribution: '贡献度',
  collaboration: '协作度',
  quality: '产出质量',
};

/** 转义 HTML，防止用户输入被当作标签执行 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** ISO 时间格式化为 YYYY-MM-DD */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function percent(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

function memberName(state: AppState, memberId: string | undefined): string {
  if (!memberId) {
    return '未指派';
  }
  return state.members.find((member) => member.id === memberId)?.name ?? memberId;
}

/** 把三维互评分转换为量表打分（key 与量表维度一致） */
export function toRubricScores(scores: ReviewScore): RubricScores {
  return {
    contribution: scores.contribution,
    collaboration: scores.collaboration,
    quality: scores.quality,
  };
}

/** 顶部统计卡片 */
export function renderTopStats(state: AppState): string {
  const stats = groupStatistics(state.members, state.reviews);
  const done = state.tasks.filter((task) => task.status === 'done').length;
  const anomalies = detectAnomalies(state.members, state.reviews);
  const overdue = state.milestones.filter(
    (milestone) => Date.parse(milestone.dueAt) < Date.now(),
  ).length;

  const cards = [
    { label: '小组成员', value: `${state.members.length} 人`, hint: `组队上限 ${state.teamConfig.maxSize} 人` },
    { label: '任务进度', value: `${done}/${state.tasks.length}`, hint: `完成率 ${percent(done, state.tasks.length)}%` },
    { label: '互评完成率', value: `${Math.round(stats.completionRate * 100)}%`, hint: `已收 ${stats.reviewCount} 条互评` },
    { label: '风险提示', value: `${anomalies.length + overdue} 项`, hint: `异常互评 ${anomalies.length} ｜ 逾期节点 ${overdue}` },
  ];

  return cards
    .map(
      (card) => `<div class="stat-card">
  <span class="stat-label">${card.label}</span>
  <strong class="stat-value">${card.value}</strong>
  <span class="stat-hint">${card.hint}</span>
</div>`,
    )
    .join('');
}

/** 排名表 */
export function renderRanking(state: AppState): string {
  const ranking = rankMembers(state.members, state.reviews);
  const rows = ranking
    .map((item) => {
      const score = item.score === null ? '暂无评价' : item.score.toFixed(2);
      const rank = item.rank === 0 ? '-' : `#${item.rank}`;
      const role = ROLE_LABELS[roleOf(state.roles, item.id)];
      return `<tr><td class="mono">${rank}</td><td>${escapeHtml(item.name)}</td><td><span class="chip">${role}</span></td><td class="mono strong">${score}</td></tr>`;
    })
    .join('');

  return `<table class="table">
<thead><tr><th>排名</th><th>成员</th><th>角色</th><th>综合得分</th></tr></thead>
<tbody>${rows}</tbody>
</table>`;
}

/** 横向柱状图（内联 SVG） */
export function renderBarChart(state: AppState): string {
  const ranking = rankMembers(state.members, state.reviews);
  const rowHeight = 34;
  const height = Math.max(ranking.length * rowHeight + 16, 60);
  const bars = ranking
    .map((item, index) => {
      const y = index * rowHeight + 10;
      const score = item.score ?? 0;
      const width = Math.round((score / MAX_SCORE) * 290);
      const fill = item.score === null ? '#334155' : 'url(#barGradient)';
      const label = item.score === null ? '暂无评价' : item.score.toFixed(2);
      return `<text x="0" y="${y + 16}" class="svg-label">${escapeHtml(item.name)}</text>
<rect x="92" y="${y + 4}" width="${width}" height="18" rx="4" fill="${fill}" />
<text x="${92 + width + 8}" y="${y + 18}" class="svg-value">${label}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 480 ${height}" class="chart" role="img" aria-label="成员综合得分柱状图">
<defs><linearGradient id="barGradient" x1="0" x2="1"><stop offset="0" stop-color="#38bdf8" /><stop offset="1" stop-color="#6366f1" /></linearGradient></defs>
${bars}
</svg>`;
}

/** 全组各维度均值：自评 vs 互评 */
export interface GroupAverages {
  self: Record<Dimension, number | null>;
  peer: Record<Dimension, number | null>;
}

export function groupAverages(state: AppState): GroupAverages {
  const mean = (values: number[]): number | null =>
    values.length === 0
      ? null
      : Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100) / 100;

  const self = {} as Record<Dimension, number | null>;
  const peer = {} as Record<Dimension, number | null>;
  for (const dimension of DIMENSIONS) {
    self[dimension] = mean(state.selfReviews.map((item) => item.scores[dimension]));
    peer[dimension] = mean(state.reviews.map((item) => item.scores[dimension]));
  }
  return { self, peer };
}

function radarPolygon(values: Array<number | null>, radius: number): string {
  return values
    .map((value, index) => {
      const ratio = (value ?? 0) / MAX_SCORE;
      const angle = ((-90 + index * 120) * Math.PI) / 180;
      const x = 150 + Math.cos(angle) * radius * ratio;
      const y = 130 + Math.sin(angle) * radius * ratio;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

/** 雷达图：自评与互评在三个维度上的均值对照 */
export function renderRadarChart(state: AppState): string {
  const averages = groupAverages(state);
  const rings = [1 / 3, 2 / 3, 1]
    .map((ratio) => `<polygon points="${radarPolygon([MAX_SCORE, MAX_SCORE, MAX_SCORE], 95 * ratio)}" class="radar-ring" />`)
    .join('');
  const axes = DIMENSIONS.map((dimension, index) => {
    const angle = ((-90 + index * 120) * Math.PI) / 180;
    const x = 150 + Math.cos(angle) * 95;
    const y = 130 + Math.sin(angle) * 95;
    const labelX = 150 + Math.cos(angle) * 112;
    const labelY = 130 + Math.sin(angle) * 112;
    return `<line x1="150" y1="130" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="radar-axis" />
<text x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" class="svg-axis" text-anchor="middle">${DIMENSION_LABELS[dimension]}</text>`;
  }).join('');

  const selfValues = DIMENSIONS.map((dimension) => averages.self[dimension]);
  const peerValues = DIMENSIONS.map((dimension) => averages.peer[dimension]);

  return `<svg viewBox="0 0 300 260" class="chart radar" role="img" aria-label="自评与互评雷达图">
${rings}${axes}
<polygon points="${radarPolygon(selfValues, 95)}" class="radar-self" />
<polygon points="${radarPolygon(peerValues, 95)}" class="radar-peer" />
<g class="legend">
  <rect x="24" y="232" width="12" height="12" class="radar-self" /><text x="42" y="243" class="svg-axis">自评均值</text>
  <rect x="150" y="232" width="12" height="12" class="radar-peer" /><text x="168" y="243" class="svg-axis">互评均值</text>
</g>
</svg>`;
}

/** 异常互评标记列表 */
export function renderAnomalies(state: AppState): string {
  const flags = detectAnomalies(state.members, state.reviews);
  if (flags.length === 0) {
    return '<p class="empty">暂无异常互评，系统未检测到刷分行为。</p>';
  }
  return `<ul class="flag-list">${flags
    .map((flag) => `<li><span class="chip chip-warn">${flag.type}</span>${escapeHtml(flag.detail)}</li>`)
    .join('')}</ul>`;
}

/** 组队与角色面板 */
export function renderTeam(state: AppState): string {
  const options = (current: Role): string =>
    (['leader', 'recorder', 'presenter', 'researcher', 'member'] as Role[])
      .map(
        (role) =>
          `<option value="${role}" ${role === current ? 'selected' : ''}>${ROLE_LABELS[role]}</option>`,
      )
      .join('');

  const rows = state.members
    .map((member) => {
      const role = roleOf(state.roles, member.id);
      return `<tr><td>${escapeHtml(member.name)}<span class="mono muted"> ${member.id}</span></td>
<td><select class="select" data-action="role" data-member="${member.id}">${options(role)}</select></td>
<td>${role === 'leader' ? '审核提交、分配角色、改他人任务' : role === 'recorder' ? '整理归档、提交成果' : '编辑自己任务、参与互评'}</td></tr>`;
    })
    .join('');

  return `<div class="rule-row">
  <span class="chip">人数 ${state.members.length}/${state.teamConfig.maxSize}</span>
  <span class="chip">下限 ${state.teamConfig.minSize} 人</span>
  <span class="chip">组队截止 ${formatDate(state.teamConfig.deadline ?? '')}</span>
  <span class="chip chip-warn">同一角色仅一人担任，改选即轮换</span>
</div>
<form class="inline-form" data-form="member">
  <input class="input" name="name" placeholder="输入成员姓名，如：孙七" autocomplete="off" />
  <button class="btn btn-primary" type="submit">添加成员</button>
</form>
<table class="table">
<thead><tr><th>成员</th><th>角色</th><th>该角色权限</th></tr></thead>
<tbody>${rows}</tbody>
</table>`;
}

function renderTaskCard(state: AppState, task: Task): string {
  const blocked = unmetDependencies(state.tasks, task.id);
  const blockedNames = blocked.map((id) => findTask(state.tasks, id)?.title ?? id);
  const parent = task.parentId ? findTask(state.tasks, task.parentId) : undefined;

  const startButton =
    task.status === 'todo'
      ? `<button class="btn btn-ghost" data-action="task-status" data-task="${task.id}" data-status="doing" ${blocked.length > 0 ? 'disabled' : ''}>开始</button>`
      : '';
  const doneButton =
    task.status === 'doing'
      ? `<button class="btn btn-ghost" data-action="task-status" data-task="${task.id}" data-status="done" ${blocked.length > 0 ? 'disabled' : ''}>完成</button>`
      : '';
  const resetButton =
    task.status !== 'todo'
      ? `<button class="btn btn-ghost" data-action="task-status" data-task="${task.id}" data-status="todo">退回</button>`
      : '';

  return `<article class="task-card ${blocked.length > 0 ? 'is-blocked' : ''}">
  <header>
    <h4>${parent ? '<span class="muted">↳ </span>' : ''}${escapeHtml(task.title)}</h4>
    <span class="chip chip-${task.status}">${STATUS_LABELS[task.status]}</span>
  </header>
  <p class="task-meta">负责人：${escapeHtml(memberName(state, task.assigneeId))} ｜ ${task.id}</p>
  ${parent ? `<p class="task-meta">父任务：${escapeHtml(parent.title)}</p>` : ''}
  ${blocked.length > 0 ? `<p class="task-blocked">等待前置：${blockedNames.map(escapeHtml).join('、')}</p>` : ''}
  <footer>${startButton}${doneButton}${resetButton}</footer>
</article>`;
}

/** 任务看板：三列，依赖未完成的任务置灰 */
export function renderBoard(state: AppState): string {
  const columns: TaskStatus[] = ['todo', 'doing', 'done'];
  const board = columns
    .map((status) => {
      const tasks = state.tasks.filter((task) => task.status === status);
      return `<div class="column">
  <h3>${STATUS_LABELS[status]}<span class="count">${tasks.length}</span></h3>
  ${tasks.length === 0 ? '<p class="empty">暂无任务</p>' : tasks.map((task) => renderTaskCard(state, task)).join('')}
</div>`;
    })
    .join('');

  const dependencyOptions = state.tasks
    .map((task) => `<option value="${task.id}">${escapeHtml(task.title)}</option>`)
    .join('');

  return `<div class="board">${board}</div>
<form class="inline-form" data-form="task">
  <input class="input" name="title" placeholder="新任务标题" autocomplete="off" />
  <select class="select" name="dependsOn"><option value="">无前置任务</option>${dependencyOptions}</select>
  <button class="btn btn-primary" type="submit">添加任务</button>
</form>`;
}

/** 分阶段交付面板：成员 × 节点矩阵，展示迟交扣分 */
export function renderMilestones(state: AppState): string {
  const head = state.milestones
    .map(
      (milestone) =>
        `<th>${STAGE_LABELS[milestone.stage]}<span class="muted mono"> ${formatDate(milestone.dueAt)}</span><br /><span class="muted">迟交每天 -${milestone.penaltyPerDay}</span></th>`,
    )
    .join('');

  const rows = state.members
    .map((member) => {
      const cells = state.milestones
        .map((milestone) => {
          const submission = state.submissions.find(
            (item) => item.milestoneId === milestone.id && item.memberId === member.id,
          );
          if (submission) {
            const result = computePenalty(milestone, submission.submittedAt);
            const late = result.daysLate > 0 ? `<span class="chip chip-danger">迟交 ${result.daysLate} 天</span>` : '<span class="chip chip-done">按时</span>';
            return `<td><strong class="mono">${result.score} 分</strong> ${late}</td>`;
          }
          const overdue = Date.parse(milestone.dueAt) < Date.now();
          return `<td><button class="btn btn-ghost" data-action="submit-milestone" data-milestone="${milestone.id}" data-member="${member.id}">${overdue ? '补交' : '提交'}</button>${overdue ? '<span class="chip chip-warn">已逾期</span>' : ''}</td>`;
        })
        .join('');
      return `<tr><td>${escapeHtml(member.name)}</td>${cells}</tr>`;
    })
    .join('');

  return `<table class="table">
<thead><tr><th>成员</th>${head}</tr></thead>
<tbody>${rows}</tbody>
</table>
<p class="hint">点击「提交」以当前时间记录交付，系统按节点截止时间自动计算迟交天数与扣分（基准 100 分，下限 0 分）。</p>`;
}

function renderSlider(dimension: Dimension, value: number): string {
  return `<label class="slider-row">
  <span>${DIMENSION_LABELS[dimension]}</span>
  <input type="range" name="${dimension}" min="${MIN_SCORE}" max="${MAX_SCORE}" step="1" value="${value}" data-slider="${dimension}" />
  <output data-output="${dimension}">${value}</output>
</label>`;
}

function memberOptions(state: AppState, selected?: string, exclude?: string): string {
  return state.members
    .filter((member) => member.id !== exclude)
    .map(
      (member) =>
        `<option value="${member.id}" ${member.id === selected ? 'selected' : ''}>${escapeHtml(member.name)}（${ROLE_LABELS[roleOf(state.roles, member.id)]}）</option>`,
    )
    .join('');
}

/** 互评面板：量表打分 + 评语必填 + 已提交记录 */
export function renderReviewPanel(state: AppState): string {
  const rubricHint = state.rubric.dimensions
    .map((dimension) => `${dimension.label} ${dimension.weight}%`)
    .join(' ｜ ');

  const recent = state.reviews
    .slice(-6)
    .reverse()
    .map((review) => {
      const weighted = weightedScore(state.rubric, toRubricScores(review.scores));
      return `<li><span class="mono muted">${escapeHtml(memberName(state, review.reviewerId))} → ${escapeHtml(memberName(state, review.revieweeId))}</span>
      <span class="chip">${weighted} 分</span>
      ${review.comment ? `<span class="muted">「${escapeHtml(review.comment)}」</span>` : ''}</li>`;
    })
    .join('');

  return `<form class="panel-form" data-form="review">
  <div class="field-row">
    <label>评价人<select class="select" name="reviewer">${memberOptions(state, state.members[0]?.id)}</select></label>
    <label>被评人<select class="select" name="reviewee">${memberOptions(state, state.members[1]?.id)}</select></label>
  </div>
  ${DIMENSIONS.map((dimension) => renderSlider(dimension, 3)).join('')}
  <p class="hint">量表权重：${rubricHint} ｜ 当前加权总分：<strong id="review-weighted">60</strong> 分（满分 100）</p>
  <label class="field">评语（量表要求必填）
    <textarea class="input" name="comment" rows="2" placeholder="例如：本次负责文献综述，进度稳定，沟通及时"></textarea>
  </label>
  <button class="btn btn-primary" type="submit">提交互评</button>
</form>
<h3 class="sub-title">最近互评记录</h3>
${recent ? `<ul class="record-list">${recent}</ul>` : '<p class="empty">还没有互评记录</p>'}`;
}

/** 自评面板：自评表格单 + 自评/互评对照 */
export function renderSelfPanel(state: AppState): string {
  const comparison = compareSelfWithPeer(state.members, state.reviews, state.selfReviews);
  const rows = comparison
    .map((row) => {
      const name = row.anonymous ? '匿名成员' : escapeHtml(row.name);
      const self = row.selfScore === null ? '未自评' : row.selfScore.toFixed(2);
      const peer = row.peerScore === null ? '暂无互评' : row.peerScore.toFixed(2);
      const gap = row.gap === null ? '-' : `${row.gap > 0 ? '+' : ''}${row.gap.toFixed(2)}`;
      const gapClass = row.gap === null ? '' : row.gap > 0 ? 'chip-warn' : 'chip-done';
      return `<tr><td>${name}</td><td class="mono">${self}</td><td class="mono">${peer}</td><td><span class="chip ${gapClass}">${gap}</span></td></tr>`;
    })
    .join('');

  return `<form class="panel-form" data-form="self-review">
  <div class="field-row">
    <label>选择成员<select class="select" name="member">${memberOptions(state)}</select></label>
  </div>
  ${DIMENSIONS.map((dimension) => renderSlider(dimension, 4)).join('')}
  <label class="check"><input type="checkbox" name="anonymous" checked /> 匿名展示（报告中隐藏姓名）</label>
  <button class="btn btn-primary" type="submit">提交自评</button>
</form>
<h3 class="sub-title">自评与互评对照</h3>
<table class="table">
<thead><tr><th>成员</th><th>自评</th><th>互评</th><th>差值</th></tr></thead>
<tbody>${rows}</tbody>
</table>
<p class="hint">差值 = 自评 - 互评，正数代表自评高于队友评价。</p>`;
}

/** 生成完整报告 HTML（复用 src/report.ts） */
export function buildReportHtml(state: AppState): string {
  return renderReportHtml(state.members, state.reviews, { selfReviews: state.selfReviews });
}
