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
});
