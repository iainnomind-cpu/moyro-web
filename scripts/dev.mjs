// Servidor para probar el sitio y el panel en la computadora. Uso: npm run dev (después de npm run build)
// Lee las variables de .env.local. Con ADMIN_CARPETA guarda en esa carpeta en lugar de GitHub.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(root, '.env.local')); } catch { /* sin archivo: se usan las variables del sistema */ }
const api = await import('../api/admin.js');
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT) || 4173;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/admin') {
    const partes = []; for await (const p of req) partes.push(p);
    const fn = api[req.method];
    if (!fn) { res.writeHead(405).end(); return; }
    const r = await fn(new Request(url, { method: req.method, headers: req.headers, body: req.method === 'POST' ? Buffer.concat(partes) : undefined }));
    res.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()));
    return;
  }
  const base = path.join(dist, path.normalize(decodeURIComponent(url.pathname)));
  if (!base.startsWith(dist)) { res.writeHead(403).end(); return; }
  for (const f of [base, base + '.html', path.join(base, 'index.html')]) {
    const s = await stat(f).catch(() => null);
    if (!s?.isFile()) continue;
    const cab = { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-store' };
    const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    if (m) {
      const ini = +m[1], fin = Math.min(m[2] ? +m[2] : s.size - 1, s.size - 1);
      if (ini > fin) { res.writeHead(416).end(); return; }
      res.writeHead(206, { ...cab, 'content-range': `bytes ${ini}-${fin}/${s.size}`, 'content-length': fin - ini + 1 });
      createReadStream(f, { start: ini, end: fin }).pipe(res);
    } else { res.writeHead(200, { ...cab, 'content-length': s.size }); createReadStream(f).pipe(res); }
    return;
  }
  res.writeHead(404).end('No encontrado');
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}  ·  panel: http://localhost:${port}/admin`));
