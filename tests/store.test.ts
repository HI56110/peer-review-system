import { existsSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { GroupData, loadData, saveData } from '../src/store';

const filePath = join(tmpdir(), `peer-store-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);

afterAll(() => {
  if (existsSync(filePath)) {
    rmSync(filePath);
  }
});

describe('loadData - 数据加载', () => {
  it('Given 文件不存在，When 加载，Then 返回空数据', () => {
    expect(loadData(filePath)).toEqual({ members: [], reviews: [] });
  });

  it('Given 空文件，When 加载，Then 返回空数据', () => {
    writeFileSync(filePath, '', 'utf-8');
    expect(loadData(filePath)).toEqual({ members: [], reviews: [] });
  });
});

describe('saveData / loadData - 持久化往返', () => {
  it('Given 一份数据，When 保存后重新加载，Then 内容完全一致', () => {
    const data: GroupData = {
      members: [{ id: 'm1', name: '张三' }],
      reviews: [
        {
          reviewerId: 'm1',
          revieweeId: 'm1',
          scores: { contribution: 4, collaboration: 4, quality: 4 },
        },
      ],
    };
    saveData(filePath, data);
    expect(loadData(filePath)).toEqual(data);
  });
});
