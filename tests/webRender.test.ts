import { STAGE_LABELS } from '../src/milestone';
import {
  DIMENSION_LABELS,
  ROLE_LABELS,
  buildReportHtml,
  escapeHtml,
  formatDate,
  groupAverages,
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
} from '../web/render';
import { createDemoState } from '../web/state';

const demo = createDemoState();

describe('escapeHtml / formatDate - 渲染工具', () => {
  it('Given 含尖括号与引号的输入，When 转义，Then 输出 HTML 实体', () => {
    expect(escapeHtml('<script>"x"</script>')).toBe(
      '&lt;script&gt;&quot;x&quot;&lt;/script&gt;',
    );
  });

  it('Given ISO 时间，When 格式化，Then 输出 YYYY-MM-DD', () => {
    expect(formatDate('2026-05-01T08:30:00Z')).toMatch(/^2026-0[45]-\d{2}$/);
  });

  it('Given 非法时间，When 格式化，Then 原样返回', () => {
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });
});

describe('renderTopStats - 统计卡片', () => {
  it('Given 演示数据，When 渲染，Then 展示成员数、任务进度与互评完成率', () => {
    const html = renderTopStats(demo);

    expect(html).toContain('4 人');
    expect(html).toContain('任务进度');
    expect(html).toContain('互评完成率');
    expect(html).toContain('风险提示');
  });
});

describe('renderRanking - 排名表', () => {
  it('Given 演示数据，When 渲染，Then 输出表格且包含组长角色标签', () => {
    const html = renderRanking(demo);

    expect(html).toContain('<table');
    expect(html).toContain('张三');
    expect(html).toContain(ROLE_LABELS.leader);
  });
});

describe('renderBarChart / renderRadarChart - 图表', () => {
  it('Given 演示数据，When 渲染柱状图，Then 输出内联 SVG 且包含成员姓名', () => {
    const html = renderBarChart(demo);

    expect(html).toContain('<svg');
    expect(html).toContain('成员综合得分柱状图');
    expect(html).toContain('张三');
  });

  it('Given 演示数据，When 渲染雷达图，Then 同时包含自评与互评两个多边形', () => {
    const html = renderRadarChart(demo);

    expect(html).toContain('class="radar-self"');
    expect(html).toContain('class="radar-peer"');
    expect(html).toContain(DIMENSION_LABELS.contribution);
  });

  it('Given 演示数据，When 计算维度均值，Then 互评贡献度均值为 4.6、自评为 4', () => {
    const averages = groupAverages(demo);

    expect(averages.peer.contribution).toBe(4.6);
    expect(averages.self.contribution).toBe(4);
  });

  it('Given 无自评数据，When 计算均值，Then 自评侧为 null（不当作 0 分）', () => {
    const averages = groupAverages({ ...demo, selfReviews: [] });

    expect(averages.self.contribution).toBeNull();
  });
});

describe('renderAnomalies - 防刷标记', () => {
  it('Given 赵六给三名队友全打满分，When 渲染，Then 显示 all-max 标记', () => {
    const html = renderAnomalies(demo);

    expect(html).toContain('all-max');
    expect(html).toContain('赵六');
  });

  it('Given 无异常数据，When 渲染，Then 显示空态提示', () => {
    expect(renderAnomalies({ ...demo, reviews: [] })).toContain('暂无异常互评');
  });
});

describe('renderTeam - 组队与角色', () => {
  it('Given 演示数据，When 渲染，Then 输出角色下拉与组队规则', () => {
    const html = renderTeam(demo);

    expect(html).toContain('data-action="role"');
    expect(html).toContain('组队截止');
    expect(html).toContain('添加成员');
  });
});

describe('renderBoard - 任务看板', () => {
  it('Given k4 依赖未完成的 k3，When 渲染，Then 卡片置灰并提示等待前置', () => {
    const html = renderBoard(demo);

    expect(html).toContain('等待前置：撰写初稿');
    expect(html).toContain('is-blocked');
    expect(html).toContain('disabled');
  });

  it('Given 演示数据，When 渲染，Then 三列均存在并展示子任务编号', () => {
    const html = renderBoard(demo);

    expect(html).toContain('待办');
    expect(html).toContain('进行中');
    expect(html).toContain('已完成');
    expect(html).toContain('k3-1');
  });
});

describe('renderMilestones - 分阶段交付', () => {
  it('Given 演示数据，When 渲染，Then 展示四个阶段与迟交扣分结果', () => {
    const html = renderMilestones(demo);

    expect(html).toContain(STAGE_LABELS.draft);
    expect(html).toContain(STAGE_LABELS.slides);
    expect(html).toContain('迟交');
    expect(html).toContain('data-action="submit-milestone"');
  });
});

describe('renderReviewPanel / renderSelfPanel - 互评与自评', () => {
  it('Given 演示数据，When 渲染互评面板，Then 含量表滑块、评语输入与加权总分占位', () => {
    const html = renderReviewPanel(demo);

    expect(html).toContain('name="comment"');
    expect(html).toContain('data-slider="contribution"');
    expect(html).toContain('id="review-weighted"');
  });

  it('Given 张三匿名自评，When 渲染自评对照，Then 显示匿名成员与差值', () => {
    const html = renderSelfPanel(demo);

    expect(html).toContain('匿名成员');
    expect(html).toContain('自评与互评对照');
    expect(html).toContain('差值');
  });
});

describe('toRubricScores / buildReportHtml', () => {
  it('Given 三维互评分，When 转换为量表打分，Then 三个 key 与量表维度一致', () => {
    expect(toRubricScores({ contribution: 5, collaboration: 4, quality: 3 })).toEqual({
      contribution: 5,
      collaboration: 4,
      quality: 3,
    });
  });

  it('Given 演示数据，When 生成报告，Then 输出完整 HTML 且含自评对照', () => {
    const html = buildReportHtml(demo);

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('小组成员互评结果');
    expect(html).toContain('自评与互评对照');
  });
});
