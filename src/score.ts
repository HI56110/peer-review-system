import { computeMemberScore } from './peerReview';
import { Member, Review } from './types';

/** 排名条目 */
export interface RankedMember {
  id: string;
  name: string;
  score: number | null;
  /** 排名，1 为最高；暂无评价者排名记为 0 */
  rank: number;
}

/** 小组统计信息 */
export interface GroupStatistics {
  memberCount: number;
  reviewCount: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  /** 互评完成率 = 已提交互评数 / 理论应提交数（N*(N-1)） */
  completionRate: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * 生成成员排名：有得分者按分数降序，分数相同按姓名排序；
 * 暂无评价者排在最后，rank 记为 0。
 */
export function rankMembers(members: Member[], reviews: Review[]): RankedMember[] {
  const rows = members.map((member) => ({
    id: member.id,
    name: member.name,
    score: computeMemberScore(reviews, member.id),
  }));

  const scored = rows
    .filter((row): row is { id: string; name: string; score: number } => row.score !== null)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'zh'));

  const unscored = rows
    .filter((row) => row.score === null)
    .sort((a, b) => a.name.localeCompare(b.name, 'zh'));

  return [
    ...scored.map((row, index) => ({
      id: row.id,
      name: row.name,
      score: row.score as number | null,
      rank: index + 1,
    })),
    ...unscored.map((row) => ({
      id: row.id,
      name: row.name,
      score: null as number | null,
      rank: 0,
    })),
  ];
}

/** 计算小组整体统计信息 */
export function groupStatistics(members: Member[], reviews: Review[]): GroupStatistics {
  const scores = members
    .map((member) => computeMemberScore(reviews, member.id))
    .filter((score): score is number => score !== null);

  const average =
    scores.length === 0 ? null : round2(scores.reduce((sum, score) => sum + score, 0) / scores.length);

  const possible = members.length * (members.length - 1);
  const completionRate = possible === 0 ? 0 : round2(reviews.length / possible);

  return {
    memberCount: members.length,
    reviewCount: reviews.length,
    average,
    highest: scores.length === 0 ? null : Math.max(...scores),
    lowest: scores.length === 0 ? null : Math.min(...scores),
    completionRate,
  };
}
