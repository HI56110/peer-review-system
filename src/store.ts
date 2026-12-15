import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname } from 'path';
import { Member, Review } from './types';

/** 持久化数据结构 */
export interface GroupData {
  members: Member[];
  reviews: Review[];
}

/** 空数据（每次返回新对象，避免共享引用） */
function emptyData(): GroupData {
  return { members: [], reviews: [] };
}

/**
 * 从 JSON 文件加载数据。
 * 文件不存在或内容为空时返回空数据，而不是抛错，方便首次使用。
 */
export function loadData(filePath: string): GroupData {
  if (!existsSync(filePath)) {
    return emptyData();
  }

  const raw = readFileSync(filePath, 'utf-8');
  if (!raw.trim()) {
    return emptyData();
  }

  const parsed = JSON.parse(raw) as Partial<GroupData>;
  return {
    members: parsed.members ?? [],
    reviews: parsed.reviews ?? [],
  };
}

/** 将数据写入 JSON 文件，自动创建父目录 */
export function saveData(filePath: string, data: GroupData): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf-8');
}
