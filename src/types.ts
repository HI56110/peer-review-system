/**
 * 领域类型定义 —— 作为「数据契约」被 AI 与测试共同引用。
 * 修改本文件视为修改契约，需同步更新 prompt_contract.md 与相关测试。
 */

/** 互评的三个评分维度：贡献度 / 协作度 / 产出质量 */
export type Dimension = 'contribution' | 'collaboration' | 'quality';

/** 小组成员 */
export interface Member {
  id: string;
  name: string;
}

/** 一次互评的三维打分 */
export interface ReviewScore {
  contribution: number;
  collaboration: number;
  quality: number;
}

/** 一条互评记录 */
export interface Review {
  reviewerId: string;
  revieweeId: string;
  scores: ReviewScore;
}
