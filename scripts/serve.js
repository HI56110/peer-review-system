/**
 * 零依赖静态服务器：把 web/ 目录暴露为 http://localhost:5173。
 * 之所以需要它，是因为浏览器不允许用 file:// 加载 ES Module（CORS）。
 * 同时兼容无扩展名的模块说明符：请求 /build/src/report 时回退到 report.js。
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', 'web');
const PORT = Number(process.env.PORT || 5173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

/** 把 URL 解析为 web/ 下的真实文件，带路径穿越防护与 .js 回退 */
function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const relative = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
  const base = path.resolve(ROOT, relative);
  if (!base.startsWith(ROOT)) {
    return null;
  }

  const candidates = [base];
  if (!path.extname(base)) {
    candidates.push(`${base}.js`, path.join(base, 'index.html'));
  }
  for (const file of candidates) {
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      return file;
    }
  }
  return null;
}

const server = http.createServer((request, response) => {
  const file = resolveFile(request.url || '/');
  if (!file) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('404 Not Found');
    return;
  }
  response.writeHead(200, {
    'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(file).pipe(response);
});

server.listen(PORT, () => {
  console.log(`互评系统 Web 界面已启动：http://localhost:${PORT}`);
  console.log('按 Ctrl+C 停止服务。');
});
