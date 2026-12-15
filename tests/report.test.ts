import { renderReportHtml } from '../src/report';
import { Member, Review } from '../src/types';

describe('renderReportHtml - 结果看板生成', () => {
  it('Given 无成员，When 渲染，Then 生成合法 HTML 且包含标题', () => {
    const html = renderReportHtml([], []);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('互评结果');
  });

  it('Given 成员姓名含 HTML 标签，When 渲染，Then 标签被转义而非注入', () => {
    const members: Member[] = [{ id: 'm1', name: '<script>' }];
    const reviews: Review[] = [];
    const html = renderReportHtml(members, reviews);

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('Given 有评分的成员，When 渲染，Then 表格包含其得分', () => {
    const members: Member[] = [
      { id: 'm1', name: '张三' },
      { id: 'm2', name: '李四' },
    ];
    const reviews: Review[] = [
      { reviewerId: 'm1', revieweeId: 'm2', scores: { contribution: 5, collaboration: 5, quality: 5 } },
    ];
    const html = renderReportHtml(members, reviews);

    expect(html).toContain('李四');
    expect(html).toContain('5.00');
  });

  it('Given 有成员与互评，When 渲染，Then 输出内联 SVG 得分柱状图', () => {
    const html = renderReportHtml([{ id: 'm1', name: '张三' }], []);

    expect(html).toContain('<svg');
    expect(html).toContain('成员综合得分柱状图');
  });

  it('Given 未提供自评数据，When 渲染，Then 不输出自评对照表（保持旧行为）', () => {
    const html = renderReportHtml([{ id: 'm1', name: '张三' }], []);

    expect(html).not.toContain('自评与互评对照');
  });

  it('Given 提供自评数据，When 渲染，Then 输出自评与互评对照表', () => {
    const members: Member[] = [
      { id: 'm1', name: '张三' },
      { id: 'm2', name: '李四' },
    ];
    const html = renderReportHtml(members, [], {
      selfReviews: [
        { memberId: 'm1', scores: { contribution: 5, collaboration: 5, quality: 5 } },
      ],
    });

    expect(html).toContain('自评与互评对照');
    expect(html).toContain('未自评');
    expect(html).toContain('暂无互评');
    expect(html).toContain('匿名成员');
  });

  it('Given 自评选择非匿名，When 渲染，Then 对照表展示真实姓名', () => {
    const html = renderReportHtml([{ id: 'm1', name: '赵六' }], [], {
      selfReviews: [
        {
          memberId: 'm1',
          scores: { contribution: 4, collaboration: 4, quality: 4 },
          anonymous: false,
        },
      ],
    });

    expect(html).not.toContain('匿名成员');
  });
});
