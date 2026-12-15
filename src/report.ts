import { groupStatistics, rankMembers } from './score';
import { Member, Review } from './types';

/** 转义 HTML 特殊字符，防止成员姓名注入标签 */
function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 生成互评结果看板 HTML（自包含，可直接在浏览器打开） */
export function renderReportHtml(members: Member[], reviews: Review[]): string {
  const ranking = rankMembers(members, reviews);
  const stats = groupStatistics(members, reviews);

  const rows = ranking
    .map((item) => {
      const score = item.score === null ? '暂无评价' : item.score.toFixed(2);
      const rank = item.rank === 0 ? '-' : String(item.rank);
      return `<tr><td>${rank}</td><td>${escapeHtml(item.name)}</td><td>${score}</td></tr>`;
    })
    .join('');

  const average = stats.average === null ? 'N/A' : stats.average.toFixed(2);
  const completion = (stats.completionRate * 100).toFixed(0);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>小组成员互评结果</title>
<style>
  body { font-family: 'Microsoft YaHei', Arial, sans-serif; margin: 40px; color: #1f2937; background: #f8fafc; }
  h1 { color: #1f3864; }
  .stats { margin: 16px 0; color: #475569; }
  table { border-collapse: collapse; width: 520px; background: #ffffff; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
  th { background: #dce6f1; }
</style>
</head>
<body>
<h1>小组成员互评结果</h1>
<p class="stats">成员数：${stats.memberCount} ｜ 互评数：${stats.reviewCount} ｜ 平均分：${average} ｜ 完成率：${completion}%</p>
<table>
<thead><tr><th>排名</th><th>成员</th><th>综合得分</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</body>
</html>`;
}
