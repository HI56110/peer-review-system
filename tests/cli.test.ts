import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from '../src/cli';

/**
 * CLI 冒烟测试：验证命令能跑通、能落盘、非法输入返回非 0。
 * 每个用例切换到独立临时目录，避免污染仓库内的 data/ 与 report.html。
 */
describe('CLI 冒烟测试', () => {
  let originalCwd: string;
  let workDir: string;
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    originalCwd = process.cwd();
    workDir = mkdtempSync(join(tmpdir(), 'cli-smoke-'));
    process.chdir(workDir);
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    rmSync(workDir, { recursive: true, force: true });
    jest.restoreAllMocks();
    expect(logSpy).toBeDefined();
  });

  it('Given 空仓库，When 添加成员，Then 退出码为 0 且生成数据文件', () => {
    expect(main(['add-member', '张三'])).toBe(0);
    expect(existsSync(join(workDir, 'data', 'group.json'))).toBe(true);
  });

  it('Given 已存在同名成员，When 再次添加，Then 抛出业务错误（入口层会转为非 0 退出码）', () => {
    main(['add-member', '张三']);
    expect(() => main(['add-member', '张三'])).toThrow(/重复/);
  });

  it('Given 两名成员，When 提交分数越界的互评，Then 抛出业务错误', () => {
    main(['add-member', '张三']);
    main(['add-member', '李四']);
    expect(() =>
      main([
        'review',
        '--reviewer',
        'm1',
        '--reviewee',
        'm2',
        '--contribution',
        '6',
        '--collaboration',
        '4',
        '--quality',
        '5',
      ]),
    ).toThrow(/1-5/);
  });

  it('Given 无参数，When 执行 CLI，Then 返回 0 并打印帮助', () => {
    expect(main([])).toBe(0);
    expect(logSpy).toHaveBeenCalled();
  });
});
