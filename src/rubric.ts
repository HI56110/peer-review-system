import { MAX_SCORE, MIN_SCORE } from './peerReview';
import { Rubric, RubricScores } from './types';

/** 量表业务异常 */
export class RubricError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RubricError';
  }
}

/** 默认量表：协作态度 / 任务质量 / 沟通效率 / 准时性 */
export const DEFAULT_RUBRIC: Rubric = {
  dimensions: [
    { key: 'attitude', label: '协作态度', weight: 20 },
    { key: 'quality', label: '任务质量', weight: 40 },
    { key: 'communication', label: '沟通效率', weight: 20 },
    { key: 'punctuality', label: '准时性', weight: 20 },
  ],
  requireComment: false,
};

/** 校验量表定义：维度非空、key 唯一、权重为正且总和为 100 */
export function validateRubric(rubric: Rubric): void {
  if (rubric.dimensions.length === 0) {
    throw new RubricError('量表至少需要一个评价维度');
  }

  const keys = new Set<string>();
  for (const dimension of rubric.dimensions) {
    if (!dimension.key.trim()) {
      throw new RubricError('维度 key 不能为空');
    }
    if (keys.has(dimension.key)) {
      throw new RubricError(`维度 key 重复：${dimension.key}`);
    }
    keys.add(dimension.key);
    if (!Number.isFinite(dimension.weight) || dimension.weight <= 0) {
      throw new RubricError(`维度权重必须是大于 0 的数字：${dimension.key}`);
    }
  }

  const total = rubric.dimensions.reduce((sum, dimension) => sum + dimension.weight, 0);
  if (Math.round(total * 100) / 100 !== 100) {
    throw new RubricError(`维度权重之和必须为 100，当前为 ${total}`);
  }
}

/** 校验一份量表打分：维度齐全、无多余维度、分值在 1-5 之间 */
export function validateRubricScores(rubric: Rubric, scores: RubricScores): void {
  for (const dimension of rubric.dimensions) {
    const score = scores[dimension.key];
    if (score === undefined) {
      throw new RubricError(`缺少维度「${dimension.label}」的评分`);
    }
    if (!Number.isInteger(score) || score < MIN_SCORE || score > MAX_SCORE) {
      throw new RubricError(
        `维度「${dimension.label}」必须是 ${MIN_SCORE}-${MAX_SCORE} 的整数，收到：${score}`,
      );
    }
  }

  for (const key of Object.keys(scores)) {
    if (!rubric.dimensions.some((dimension) => dimension.key === key)) {
      throw new RubricError(`量表不存在维度：${key}`);
    }
  }
}

/** 按权重把各维度 1-5 分折算为 0-100 的加权总分（保留两位小数） */
export function weightedScore(rubric: Rubric, scores: RubricScores): number {
  validateRubric(rubric);
  validateRubricScores(rubric, scores);

  const total = rubric.dimensions.reduce((sum, dimension) => {
    const score = scores[dimension.key] as number;
    return sum + (score / MAX_SCORE) * dimension.weight;
  }, 0);
  return Math.round(total * 100) / 100;
}

/** 若量表要求评语必填，则校验评语非空 */
export function assertComment(rubric: Rubric, comment: string): void {
  if (rubric.requireComment && comment.trim().length === 0) {
    throw new RubricError('当前量表要求填写评语');
  }
}
