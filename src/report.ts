import { MAX_SCORE } from './peerReview';
import { RankedMember, groupStatistics, rankMembers } from './score';
import { SelfPeerComparison, compareSelfWithPeer } from './selfReview';
import { Member, Review, SelfReview } from './types';

/** 报告可选内容：当前支持附加自评对照 */
export interface ReportOptions {
  /** 自评数据；提供时报告追加「自评 vs 互评」对照表 */
  selfReviews?: SelfReview[];
}

/** 转义 HTML 特殊字符，防止成员姓名注入标签 */
function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CHART_ROW_HEIGHT = 32;
const BAR_LEFT = 200;
const BAR_MAX_WIDTH = 300;

/** 生成内联 SVG 柱状图：直观展示每位成员的综合得分分布 */
function renderScoreChart(ranking: RankedMember[]): string {
  const height = Math.max(ranking.length * CHART_ROW_HEIGHT + 16, 40);
  const bars = ranking
    .map((item, index) => {
      const y = index * CHART_ROW_HEIGHT + 8;
      const score = item.score ?? 0;
      const width = Math.round((score / MAX_SCORE) * BAR_MAX_WIDTH);
      const fill = item.score === null ? '#cbd5e1' : '#4472c4';
      const label = item.score === null ? '暂无评价' : item.score.toFixed(2);
      return [
        `<text x="8" y="${y + 17}" font-size="13" fill="#1f2937">${escapeHtml(item.name)}</text>`,
        `<rect x="${BAR_LEFT}" y="${y + 4}" width="${width}" height="18" rx="3" fill="${fill}" />`,
        `<text x="${BAR_LEFT + width + 8}" y="${y + 18}" font-size="12" fill="#475569">${label}</text>`,
      ].join('');
    })
    .join('');

  return `<svg viewBox="0 0 520 ${height}" width="100%" height="${height}" role="img" aria-label="成员综合得分柱状图">${bars}</svg>`;
}

/** 生成自评与互评对照表：自评可匿名，匿名时姓名脱敏 */
function renderSelfTable(rows: SelfPeerComparison[]): string {
  const body = rows
    .map((row) => {
      const name = row.anonymous ? '匿名成员' : escapeHtml(row.name);
      const self = row.selfScore === null ? '未自评' : row.selfScore.toFixed(2);
      const peer = row.peerScore === null ? '暂无互评' : row.peerScore.toFixed(2);
      const gap = row.gap === null ? '-' : row.gap.toFixed(2);
      return `<tr><td>${name}</td><td>${self}</td><td>${peer}</td><td>${gap}</td></tr>`;
    })
    .join('');

  return `<h2>自评与互评对照</h2>
<p class="hint">差值 = 自评 - 互评，正数表示自评高于队友评价；匿名自评不展示姓名。</p>
<table>
<thead><tr><th>成员</th><th>自评</th><th>互评</th><th>差值</th></tr></thead>
<tbody>${body}</tbody>
</table>`;
}

/** 生成互评结果看板 HTML（自包含，可直接在浏览器打开） */
export function renderReportHtml(
  members: Member[],
  reviews: Review[],
  options: ReportOptions = {},
): string {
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
  const selfReviews = options.selfReviews ?? [];
  const selfSection =
    selfReviews.length === 0
      ? ''
      : renderSelfTable(compareSelfWithPeer(members, reviews, selfReviews));

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>小组成员互评结果</title>
<style>
  body { font-family: 'Microsoft YaHei', Arial, sans-serif; margin: 40px; color: #1f2937; background: #f8fafc; }
  h1 { color: #1f3864; }
  h2 { color: #1f3864; font-size: 18px; margin-top: 32px; }
  .stats { margin: 16px 0; color: #475569; }
  .hint { color: #64748b; font-size: 13px; }
  table { border-collapse: collapse; width: 520px; background: #ffffff; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
  th { background: #dce6f1; }
</style>
</head>
<body>
<h1>小组成员互评结果</h1>
<p class="stats">成员数：${stats.memberCount} ｜ 互评数：${stats.reviewCount} ｜ 平均分：${average} ｜ 完成率：${completion}%</p>
<h2>排名表</h2>
<table>
<thead><tr><th>排名</th><th>成员</th><th>综合得分</th></tr></thead>
<tbody>${rows}</tbody>
</table>
<h2>得分分布</h2>
${renderScoreChart(ranking)}
${selfSection}
</body>
</html>`;
}
