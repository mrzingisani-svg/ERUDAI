import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openDatabase } from '../server/db.mjs';
import { createApi } from '../server/api.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function safeFile(urlPath) {
  let decoded = '/';
  try {
    decoded = decodeURIComponent((urlPath || '/').split('?')[0]);
  } catch {
    return null;
  }
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const file = resolve(root, relative);
  if (file !== root && !file.startsWith(`${root}${sep}`)) return null;
  if (file.startsWith(resolve(root, 'data') + sep) || file.startsWith(resolve(root, 'server') + sep)) return null;
  if (!existsSync(file) || !statSync(file).isFile()) return null;
  return file;
}

export function startServer({ port = Number(process.env.PORT || 4173), dbPath, tutorFetch } = {}) {
  const db = openDatabase(dbPath);
  const handleApi = createApi(db, tutorFetch ? { tutorFetch } : {});
  const server = createServer(async (request, response) => {
    if (request.url?.startsWith('/api/')) {
      await handleApi(request, response);
      return;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Method not allowed');
      return;
    }
    const file = safeFile(request.url);
    if (!file) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
      response.end('Not found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Cache-Control': file.endsWith('index.html') || file.endsWith('sw.js') ? 'no-cache' : 'public, max-age=300',
      ...(file.endsWith('sw.js') ? { 'Service-Worker-Allowed': '/' } : {})
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    createReadStream(file).pipe(response);
  });
  return new Promise(resolveServer => {
    server.listen(port, () => {
      const address = server.address();
      resolveServer({ server, db, port: address.port });
    });
  });
}

const launchedDirectly = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (launchedDirectly) {
  const port = Number(process.env.PORT || 4173);
  await startServer({ port });
  console.log(`ErudAI is running at http://localhost:${port}`);
}
