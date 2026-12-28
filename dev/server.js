// Local test server: the website plus the API, with a small database kept in dev/data.
// Start it with "npm run dev". It is not used on Vercel.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 3000;
const LOCAL_PASSWORD = 'apvik-local-test';
try { process.loadEnvFile(path.join(ROOT, '.env.local')); } catch { /* optional file */ }
process.env.ADMIN_PASSWORD ||= LOCAL_PASSWORD;
if (!process.env.DATABASE_URL) {
  const { PGlite } = await import('@electric-sql/pglite');
  globalThis.__localDb = new PGlite(process.env.LOCAL_DB || path.join(ROOT, 'dev', 'data'));
}

// Local preview of the Google section until GOOGLE_PLACES_API_KEY is set. The file is not in Git or on Vercel.
try { globalThis.__googlePreview = JSON.parse(fs.readFileSync(path.join(ROOT, 'dev', 'google-preview.json'), 'utf8')); } catch { /* optional file */ }

const ROUTES = {};
for (const n of ['enquiry', 'login', 'testimonials', 'photo', 'google-reviews']) ROUTES['/api/' + n] = (await import(`../api/${n}.js`)).default;
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', woff: 'font/woff', woff2: 'font/woff2', mp4: 'video/mp4', pdf: 'application/pdf' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const api = ROUTES[url.pathname];
  if (api) {
    let raw = '';
    for await (const c of req) { raw += c; if (raw.length > 4.5e6) { res.writeHead(413); return res.end(); } }
    try { req.body = raw ? JSON.parse(raw) : undefined; } catch { req.body = undefined; }
    req.query = Object.fromEntries(url.searchParams);
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); };
    res.send = b => res.end(b);
    return api(req, res).catch(e => { console.error(e); res.statusCode = 500; res.end(); });
  }
  if (url.pathname.startsWith('/m/')) { res.writeHead(308, { Location: url.pathname.slice(2) + url.search }); return res.end(); } // same rule as vercel.json
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  const inside = path.relative(ROOT, file);
  if (/^(\.|api|dev|node_modules)/.test(inside)) { res.writeHead(404); return res.end('Not found'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const head = { 'Content-Type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    if (m && Number(m[1]) < st.size) {
      const start = Number(m[1]), end = Math.min(m[2] ? Number(m[2]) : Infinity, st.size - 1);
      res.writeHead(206, { ...head, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...head, 'Content-Length': st.size });
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Apvik site: http://localhost:${PORT}  |  testimonials: http://localhost:${PORT}/manage.html`));
