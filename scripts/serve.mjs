import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT || 4173);
const types = { '.css':'text/css; charset=utf-8', '.html':'text/html; charset=utf-8', '.ico':'image/x-icon', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.png':'image/png', '.svg':'image/svg+xml' };
createServer((request, response) => {
  const path = decodeURIComponent((request.url || '/').split('?')[0]);
  const file = resolve(root, normalize(path === '/' ? 'index.html' : path.replace(/^[/\\]+/, '')));
  if (!file.startsWith(`${root}${sep}`) || !existsSync(file)) return response.writeHead(404).end('Not found');
  response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
  createReadStream(file).pipe(response);
}).listen(port, () => console.log(`ErudAI is running at http://localhost:${port}`));
