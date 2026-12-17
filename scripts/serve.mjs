// Tiny static server (no dependencies). Usage: npm start  ->  http://localhost:8080
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.json':'application/json' };
http.createServer((req, res) => {
  let p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  fs.readFile(p, (e, d) => e ? res.writeHead(404).end('Not found')
    : (res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }), res.end(d)));
}).listen(process.env.PORT || 8080, () => console.log('NEXORA running at http://localhost:' + (process.env.PORT || 8080)));
