import {
  DEFAULT_RUBRIC,
  RubricError,
  assertComment,
  validateRubric,
  validateRubricScores,
  weightedScore,
} from '../src/rubric';
import { Rubric } from '../src/types';

const fullMarks = { attitude: 5, quality: 5, communication: 5, punctuality: 5 };

describe('validateRubric - 自定义量表校验', () => {
  it('Given 默认量表（权重合计 100），When 校验，Then 通过', () => {
    expect(() => validateRubric(DEFAULT_RUBRIC)).not.toThrow();
  });

  it('Given 量表没有任何维度，When 校验，Then 抛出 RubricError', () => {
    expect(() => validateRubric({ dimensions: [], requireComment: false })).toThrow(
      '至少需要一个评价维度',
    );
  });

  it('Given 两个维度 key 重复，When 校验，Then 抛出 RubricError', () => {
    const rubric: Rubric = {
      dimensions: [
        { key: 'a', label: '维度 A', weight: 50 },
        { key: 'a', label: '维度 A2', weight: 50 },
      ],
      requireComment: false,
    };
    expect(() => validateRubric(rubric)).toThrow('维度 key 重复');
  });

  it('Given 权重合计不等于 100，When 校验，Then 抛出 RubricError', () => {
    const rubric: Rubric = {
      dimensions: [{ key: 'a', label: '维度 A', weight: 60 }],
      requireComment: false,
    };
    expect(() => validateRubric(rubric)).toThrow('权重之和必须为 100');
  });

  it('Given 维度权重为 0，When 校验，Then 抛出 RubricError', () => {
    const rubric: Rubric = {
      dimensions: [
        { key: 'a', label: '维度 A', weight: 0 },
        { key: 'b', label: '维度 B', weight: 100 },
      ],
      requireComment: false,
    };
    expect(() => validateRubric(rubric)).toThrow('权重必须是大于 0 的数字');
  });
});

describe('weightedScore - 加权计分', () => {
  it('Given 全部维度满分 5，When 计算，Then 加权总分为 100', () => {
    expect(weightedScore(DEFAULT_RUBRIC, fullMarks)).toBe(100);
  });

  it('Given 全部维度最低分 1，When 计算，Then 加权总分为 20', () => {
    const lowest = { attitude: 1, quality: 1, communication: 1, punctuality: 1 };
    expect(weightedScore(DEFAULT_RUBRIC, lowest)).toBe(20);
  });

  it('Given 各维度分数不同，When 计算，Then 按权重折算（20+32+12+8=72）', () => {
    const mixed = { attitude: 5, quality: 4, communication: 3, punctuality: 2 };
    expect(weightedScore(DEFAULT_RUBRIC, mixed)).toBe(72);
  });

  it('Given 缺少某个维度，When 计算，Then 抛出 RubricError', () => {
    const missing = { attitude: 4, quality: 4, communication: 4 };
    expect(() => weightedScore(DEFAULT_RUBRIC, missing)).toThrow('缺少维度');
  });

  it('Given 分值越界，When 计算，Then 抛出 RubricError', () => {
    expect(() => weightedScore(DEFAULT_RUBRIC, { ...fullMarks, quality: 6 })).toThrow(
      RubricError,
    );
  });

  it('Given 出现量表外的维度，When 计算，Then 抛出 RubricError', () => {
    expect(() =>
      weightedScore(DEFAULT_RUBRIC, { ...fullMarks, teamwork: 4 }),
    ).toThrow('量表不存在维度');
  });
});

describe('validateRubricScores - 打分完整性校验', () => {
  it('Given 维度齐全且分值合法，When 校验，Then 通过', () => {
    expect(() => validateRubricScores(DEFAULT_RUBRIC, fullMarks)).not.toThrow();
  });

  it('Given 分值为小数，When 校验，Then 抛出 RubricError', () => {
    expect(() =>
      validateRubricScores(DEFAULT_RUBRIC, { ...fullMarks, attitude: 4.5 }),
    ).toThrow(RubricError);
  });
});

describe('assertComment - 评语必填校验', () => {
  it('Given 量表要求评语且评语为空，When 校验，Then 抛出 RubricError', () => {
    const strict: Rubric = { ...DEFAULT_RUBRIC, requireComment: true };
    expect(() => assertComment(strict, '   ')).toThrow('要求填写评语');
  });

  it('Given 量表要求评语且已填写，When 校验，Then 通过', () => {
    const strict: Rubric = { ...DEFAULT_RUBRIC, requireComment: true };
    expect(() => assertComment(strict, '配合默契')).not.toThrow();
  });

  it('Given 量表不要求评语，When 校验空评语，Then 通过', () => {
    expect(() => assertComment(DEFAULT_RUBRIC, '')).not.toThrow();
  });
});
