import { assertComment } from '../src/rubric';
import { weightedScore } from '../src/rubric';
import { ReviewScore, Role, TaskStatus } from '../src/types';
import {
  buildReportHtml,
  renderAnomalies,
  renderBarChart,
  renderBoard,
  renderMilestones,
  renderRadarChart,
  renderRanking,
  renderReviewPanel,
  renderSelfPanel,
  renderTeam,
  renderTopStats,
  toRubricScores,
} from './render';
import {
  AppState,
  STORAGE_KEY,
  createDemoState,
  parseState,
  serializeState,
  withMember,
  withReview,
  withRole,
  withSelfReview,
  withSubmission,
  withTask,
  withTaskStatus,
} from './state';

let state: AppState = parseState(localStorage.getItem(STORAGE_KEY));
let toastTimer: number | undefined;

function element(selector: string): HTMLElement {
  const found = document.querySelector(selector);
  if (!found) {
    throw new Error(`页面缺少元素：${selector}`);
  }
  return found as HTMLElement;
}

function fieldValue(form: HTMLFormElement, name: string): string {
  const field = form.elements.namedItem(name) as HTMLInputElement | null;
  return field?.value ?? '';
}

function toast(message: string, kind: 'ok' | 'error' = 'ok'): void {
  const box = document.getElementById('toast');
  if (!box) {
    return;
  }
  box.textContent = message;
  box.className = `toast show ${kind}`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    box.className = 'toast';
  }, 2800);
}

function fail(error: unknown): void {
  toast(error instanceof Error ? error.message : String(error), 'error');
}

function refreshReportFrame(): void {
  const frame = document.querySelector<HTMLIFrameElement>('#report-frame');
  if (frame) {
    frame.srcdoc = buildReportHtml(state);
  }
}

function updateWeightedPreview(): void {
  const preview = document.getElementById('review-weighted');
  const form = document.querySelector<HTMLFormElement>('form[data-form="review"]');
  if (!preview || !form) {
    return;
  }
  const scores: ReviewScore = {
    contribution: Number(fieldValue(form, 'contribution')),
    collaboration: Number(fieldValue(form, 'collaboration')),
    quality: Number(fieldValue(form, 'quality')),
  };
  preview.textContent = String(weightedScore(state.rubric, toRubricScores(scores)));
}

function render(): void {
  element('#stats').innerHTML = renderTopStats(state);
  element('#ranking').innerHTML = renderRanking(state);
  element('#bar-chart').innerHTML = renderBarChart(state);
  element('#radar-chart').innerHTML = renderRadarChart(state);
  element('#anomalies').innerHTML = renderAnomalies(state);
  element('#team-panel').innerHTML = renderTeam(state);
  element('#board').innerHTML = renderBoard(state);
  element('#milestones').innerHTML = renderMilestones(state);
  element('#review-panel').innerHTML = renderReviewPanel(state);
  element('#self-panel').innerHTML = renderSelfPanel(state);
  updateWeightedPreview();
}

function commit(next: AppState, message: string): void {
  state = next;
  localStorage.setItem(STORAGE_KEY, serializeState(next));
  render();
  toast(message);
}

function switchTab(name: string): void {
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach((button) => {
    button.classList.toggle('active', button.dataset.tab === name);
  });
  document.querySelectorAll<HTMLElement>('[data-panel]').forEach((panel) => {
    panel.classList.toggle('active', panel.dataset.panel === name);
  });
  if (name === 'report') {
    refreshReportFrame();
  }
}

function exportReport(): void {
  const html = buildReportHtml(state);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'peer-review-report.html';
  link.click();
  URL.revokeObjectURL(url);
  refreshReportFrame();
  toast('报告已导出：peer-review-report.html');
}

function handleAction(target: HTMLElement): void {
  const action = target.dataset.action;
  try {
    if (action === 'task-status') {
      commit(
        withTaskStatus(
          state,
          target.dataset.task ?? '',
          (target.dataset.status ?? 'todo') as TaskStatus,
        ),
        '任务状态已更新',
      );
    } else if (action === 'submit-milestone') {
      commit(
        withSubmission(
          state,
          target.dataset.milestone ?? '',
          target.dataset.member ?? '',
          new Date().toISOString(),
        ),
        '交付已记录，已按截止时间计算扣分',
      );
    } else if (action === 'export-report') {
      exportReport();
    } else if (action === 'refresh-report') {
      refreshReportFrame();
      toast('报告预览已刷新');
    } else if (action === 'reset-demo') {
      commit(createDemoState(), '已重置为演示数据');
    }
  } catch (error) {
    fail(error);
  }
}

function handleSubmit(form: HTMLFormElement): void {
  const kind = form.dataset.form;
  try {
    if (kind === 'member') {
      const name = fieldValue(form, 'name');
      commit(withMember(state, name), `已添加成员：${name.trim()}`);
      return;
    }
    if (kind === 'task') {
      const title = fieldValue(form, 'title');
      const dependsOn = fieldValue(form, 'dependsOn');
      commit(
        withTask(state, { title, dependsOn: dependsOn ? [dependsOn] : [] }),
        `已添加任务：${title.trim()}`,
      );
      return;
    }
    if (kind === 'review') {
      const scores: ReviewScore = {
        contribution: Number(fieldValue(form, 'contribution')),
        collaboration: Number(fieldValue(form, 'collaboration')),
        quality: Number(fieldValue(form, 'quality')),
      };
      const comment = fieldValue(form, 'comment');
      assertComment(state.rubric, comment);
      commit(
        withReview(state, fieldValue(form, 'reviewer'), fieldValue(form, 'reviewee'), scores, comment),
        '互评已提交',
      );
      return;
    }
    if (kind === 'self-review') {
      const scores: ReviewScore = {
        contribution: Number(fieldValue(form, 'contribution')),
        collaboration: Number(fieldValue(form, 'collaboration')),
        quality: Number(fieldValue(form, 'quality')),
      };
      const anonymous = (form.elements.namedItem('anonymous') as HTMLInputElement | null)?.checked ?? true;
      commit(withSelfReview(state, fieldValue(form, 'member'), scores, anonymous), '自评已提交');
    }
  } catch (error) {
    fail(error);
  }
}

document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  const tab = target.closest<HTMLElement>('[data-tab]');
  if (tab) {
    switchTab(tab.dataset.tab ?? 'overview');
    return;
  }
  const action = target.closest<HTMLElement>('[data-action]');
  if (action) {
    handleAction(action);
  }
});

document.addEventListener('change', (event) => {
  const target = event.target as HTMLSelectElement;
  if (target.dataset.action === 'role') {
    try {
      commit(withRole(state, target.dataset.member ?? '', target.value as Role), '角色已更新');
    } catch (error) {
      fail(error);
    }
  }
});

document.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target as HTMLFormElement;
  handleSubmit(form);
});

document.addEventListener('input', (event) => {
  const target = event.target as HTMLInputElement;
  if (target.dataset.slider) {
    const output = target.parentElement?.querySelector('output');
    if (output) {
      output.textContent = target.value;
    }
    updateWeightedPreview();
  }
});

render();
switchTab('overview');
