/**
 * 构建后处理：为 ESM 产物的相对引用补全 .js 扩展名。
 *
 * 原因：tsc 不会改写模块说明符，源码里写 './render' 会原样保留到输出。
 * 浏览器加载 ES Module 要求完整扩展名，否则请求 404，整个模块链失效。
 * 本地开发时 scripts/serve.js 有无扩展名回退，所以问题只在静态托管暴露。
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const BUILD_DIR = join(process.cwd(), 'web', 'build');

const SPECIFIER = /(\bfrom\s*|\bimport\s*)(['"])(\.{1,2}\/[^'"]*)\2/g;

function addExtension(specifier) {
  return extname(specifier) === '' ? `${specifier}.js` : specifier;
}

function rewriteFile(filePath) {
  const source = readFileSync(filePath, 'utf8');
  const rewritten = source.replace(SPECIFIER, (_match, prefix, quote, specifier) => {
    return `${prefix}${quote}${addExtension(specifier)}${quote}`;
  });

  if (rewritten === source) {
    return 0;
  }

  writeFileSync(filePath, rewritten, 'utf8');
  return 1;
}

function walk(dir) {
  let changed = 0;
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      changed += walk(fullPath);
    } else if (entry.endsWith('.js')) {
      changed += rewriteFile(fullPath);
    }
  }
  return changed;
}

const changed = walk(BUILD_DIR);
console.log(`补全 ESM 扩展名：已处理 ${changed} 个文件`);
