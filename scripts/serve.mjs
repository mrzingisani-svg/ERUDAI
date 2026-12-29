import { createReadStream, existsSync, statSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openDatabase } from '../server/db.mjs';
import { createApi } from '../server/api.mjs';
import { createRedisClient } from '../server/redis.mjs';
import { createChatHub } from '../server/chat.mjs';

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
  if (file.startsWith(resolve(root, 'data') + sep) || file.startsWith(resolve(root, 'server') + sep) || file.startsWith(resolve(root, 'node_modules') + sep)) return null;
  if (!existsSync(file) || !statSync(file).isFile()) return null;
  return file;
}

const compressedFiles = new Map();

function fileMetadata(file) {
  const stat = statSync(file);
  const key = `${stat.mtimeMs}-${stat.size}`;
  let entry = compressedFiles.get(file);
  if (!entry || entry.key !== key) {
    const data = readFileSync(file);
    entry = {
      key,
      etag: `"${createHash('sha1').update(data).digest('base64url')}"`,
      gzip: null
    };
    compressedFiles.set(file, entry);
  }
  return entry;
}

function loadEnvFile(filePath = resolve(root, '.env')) {
  if (!existsSync(filePath)) return;
  let content = '';
  try {
    content = readFileSync(filePath, 'utf8');
  } catch {
    return;
  }
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    if (!/^[A-Z_][A-Z0-9_]*$/i.test(key)) continue;
    if (process.env[key] !== undefined && process.env[key] !== '') continue;
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (value) process.env[key] = value;
  }
}

export function startServer({
  port = Number(process.env.PORT || 4173),
  dbPath,
  tutorFetch,
  groqApiKey,
  openaiApiKey,
  xaiApiKey,
  geminiApiKey,
  tregToken,
  tregOrg,
  tregFetch,
  publicFetch,
  redisUrl,
  redisReplicaUrl
} = {}) {
  const db = openDatabase(dbPath);
  const redis = createRedisClient({
    url: redisUrl !== undefined ? redisUrl : process.env.REDIS_URL,
    replicaUrl: redisReplicaUrl !== undefined ? redisReplicaUrl : process.env.REDIS_REPLICA_URL
  });
  const chatHub = createChatHub(db, {
    redis,
    geminiApiKey: geminiApiKey !== undefined ? geminiApiKey : process.env.GEMINI_API_KEY,
    groqApiKey: groqApiKey !== undefined ? groqApiKey : process.env.GROQ_API_KEY,
    openaiApiKey: openaiApiKey !== undefined ? openaiApiKey : process.env.OPENAI_API_KEY,
    xaiApiKey: xaiApiKey !== undefined ? xaiApiKey : process.env.XAI_API_KEY,
    ...(tutorFetch ? { tutorFetch } : {})
  });
  const handleApi = createApi(db, {
    ...(tutorFetch ? { tutorFetch } : {}),
    ...(groqApiKey !== undefined ? { groqApiKey } : {}),
    ...(openaiApiKey !== undefined ? { openaiApiKey } : {}),
    ...(xaiApiKey !== undefined ? { xaiApiKey } : {}),
    ...(geminiApiKey !== undefined ? { geminiApiKey } : {}),
    ...(tregToken !== undefined ? { tregToken } : {}),
    ...(tregOrg !== undefined ? { tregOrg } : {}),
    ...(tregFetch ? { tregFetch } : {}),
    ...(publicFetch ? { publicFetch } : {}),
    redis,
    chatHub
  });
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
    const extension = extname(file);
    const compressible = ['.css', '.html', '.js', '.mjs', '.json', '.svg', '.txt', '.webmanifest', '.map'].includes(extension);
    const metadata = compressible ? fileMetadata(file) : null;
    const headers = {
      'Content-Type': types[extension] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Cache-Control': 'no-cache',
      ...(file.endsWith('sw.js') ? { 'Service-Worker-Allowed': '/' } : {}),
      ...(metadata ? { ETag: metadata.etag, Vary: 'Accept-Encoding' } : {})
    };
    if (metadata && request.headers['if-none-match'] === metadata.etag) {
      response.writeHead(304, headers);
      response.end();
      return;
    }
    const acceptsGzip = /(?:^|,)\s*gzip\s*(?:,|;|$)/i.test(request.headers['accept-encoding'] || '')
      && !/gzip\s*;\s*q=0(?:\.0*)?\s*(?:,|$)/i.test(request.headers['accept-encoding'] || '');
    if (metadata && acceptsGzip) {
      if (!metadata.gzip) metadata.gzip = gzipSync(readFileSync(file));
      response.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Content-Length': metadata.gzip.length });
      response.end(request.method === 'HEAD' ? undefined : metadata.gzip);
      return;
    }
    response.writeHead(200, headers);
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    createReadStream(file).pipe(response);
  });
  server.on('upgrade', (request, socket, head) => {
    chatHub.handleUpgrade(request, socket, head);
  });
  return new Promise(resolveServer => {
    server.listen(port, async () => {
      await chatHub.startRedisFanout();
      const address = server.address();
      resolveServer({
        server,
        db,
        port: address.port,
        close: async () => {
          chatHub.close();
          redis.close();
          await new Promise(resolveClose => server.close(resolveClose));
          db.close();
        }
      });
    });
  });
}

export { loadEnvFile };

const launchedDirectly = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (launchedDirectly) {
  loadEnvFile();
  const port = Number(process.env.PORT || 4173);
  await startServer({ port });
  console.log(`MANCI AI is running at http://localhost:${port}`);
}
