import { writeFileSync } from 'fs';
import { submitReviewForGroup } from './groupReview';
import { addMember, listMembers } from './member';
import { renderReportHtml } from './report';
import { groupStatistics, rankMembers } from './score';
import { loadData, saveData } from './store';
import { ReviewScore } from './types';

const DATA_PATH = process.env.PEER_DATA_FILE ?? 'data/group.json';
const REPORT_PATH = process.env.PEER_REPORT_FILE ?? 'report.html';

/** 解析 --key value 形式的命令行参数 */
function parseFlags(args: string[]): Record<string, string> {
  const flags: Record<string, string> = {};
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (!token.startsWith('--')) {
      continue;
    }
    const key = token.slice(2);
    const value = args[i + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`参数 ${token} 缺少取值`);
    }
    flags[key] = value;
    i += 1;
  }
  return flags;
}

function toScore(flags: Record<string, string>): ReviewScore {
  const read = (key: string): number => {
    const raw = flags[key];
    if (raw === undefined) {
      throw new Error(`缺少参数 --${key}`);
    }
    const value = Number(raw);
    if (Number.isNaN(value)) {
      throw new Error(`参数 --${key} 必须是数字`);
    }
    return value;
  };

  return {
    contribution: read('contribution'),
    collaboration: read('collaboration'),
    quality: read('quality'),
  };
}

function printHelp(): void {
  console.log(
    [
      '小组作业协作与互评系统 - 命令行工具',
      '',
      '用法：',
      '  npm run cli -- add-member <姓名> [ID]     添加成员（ID 省略时自动生成）',
      '  npm run cli -- members                    列出全部成员',
      '  npm run cli -- review --reviewer <ID> --reviewee <ID> \\',
      '                --contribution N --collaboration N --quality N   提交一条互评',
      '  npm run cli -- report                     生成 HTML 结果看板并输出排名',
      '',
      '环境变量：PEER_DATA_FILE（数据文件路径，默认 data/group.json）',
      '          PEER_REPORT_FILE（报告路径，默认 report.html）',
    ].join('\n'),
  );
}

export function main(argv: string[]): number {
  const [command, ...rest] = argv;
  const data = loadData(DATA_PATH);

  switch (command) {
    case 'add-member': {
      const name = rest[0];
      if (!name) {
        console.error('用法：add-member <姓名> [ID]');
        return 1;
      }
      const id = rest[1] ?? `m${data.members.length + 1}`;
      const members = addMember(data.members, { id, name });
      saveData(DATA_PATH, { ...data, members });
      console.log(`已添加成员：${name}（ID: ${id}）`);
      return 0;
    }

    case 'members': {
      if (data.members.length === 0) {
        console.log('暂无成员，请先用 add-member 添加。');
        return 0;
      }
      for (const member of listMembers(data.members)) {
        console.log(`${member.id}\t${member.name}`);
      }
      return 0;
    }

    case 'review': {
      const flags = parseFlags(rest);
      const reviewerId = flags.reviewer;
      const revieweeId = flags.reviewee;
      if (!reviewerId || !revieweeId) {
        console.error('用法：review --reviewer <ID> --reviewee <ID> --contribution N --collaboration N --quality N');
        return 1;
      }
      const reviews = submitReviewForGroup(data.members, data.reviews, {
        reviewerId,
        revieweeId,
        scores: toScore(flags),
      });
      saveData(DATA_PATH, { ...data, reviews });
      console.log(`已记录互评：${reviewerId} → ${revieweeId}`);
      return 0;
    }

    case 'report': {
      const html = renderReportHtml(data.members, data.reviews);
      writeFileSync(REPORT_PATH, html, 'utf-8');
      const stats = groupStatistics(data.members, data.reviews);
      console.log(`已生成报告：${REPORT_PATH}`);
      console.log(
        `成员数：${stats.memberCount}，互评数：${stats.reviewCount}，平均分：${stats.average ?? 'N/A'}`,
      );
      for (const item of rankMembers(data.members, data.reviews)) {
        const score = item.score === null ? '暂无评价' : item.score.toFixed(2);
        console.log(`#${item.rank === 0 ? '-' : item.rank}\t${item.name}\t${score}`);
      }
      return 0;
    }

    default:
      printHelp();
      return command === undefined || command === 'help' ? 0 : 1;
  }
}

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`错误：${message}`);
    process.exitCode = 1;
  }
}
