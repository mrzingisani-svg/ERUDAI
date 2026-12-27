import { createConnection } from 'node:net';
import { connect as tlsConnect } from 'node:tls';

const CONNECT_MS = 2_000;
const COMMAND_MS = 2_500;

export function chatRedisKeys(channel) {
  const tag = `{chat:${channel}}`;
  return {
    history: `${tag}:history`,
    seq: `${tag}:seq`,
    fanout: `${tag}:fanout`
  };
}

export function marketRedisKeys() {
  return {
    prices: '{market:prices}:snapshot',
    candles: (symbol, interval = '15m') => `{market:candles}:${symbol}:${interval}`
  };
}

export function newsRedisKeys() {
  return { headlines: '{news:rss}:headlines' };
}

function parseRedisUrl(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (!['redis:', 'rediss:'].includes(url.protocol)) return null;
    return {
      host: url.hostname || '127.0.0.1',
      port: Number(url.port || 6379),
      password: url.password ? decodeURIComponent(url.password) : '',
      username: url.username ? decodeURIComponent(url.username) : '',
      db: url.pathname && url.pathname !== '/' ? Number(url.pathname.slice(1)) || 0 : 0,
      tls: url.protocol === 'rediss:'
    };
  } catch {
    return null;
  }
}

function encodeCommand(args) {
  const parts = args.map(item => Buffer.from(String(item)));
  const chunks = [Buffer.from(`*${parts.length}\r\n`)];
  for (const part of parts) {
    chunks.push(Buffer.from(`$${part.length}\r\n`), part, Buffer.from('\r\n'));
  }
  return Buffer.concat(chunks);
}

function parseResp(buffer, offset = 0) {
  if (offset >= buffer.length) return null;
  const type = String.fromCharCode(buffer[offset]);
  const lineEnd = buffer.indexOf('\r\n', offset);
  if (lineEnd < 0) return null;
  const line = buffer.slice(offset + 1, lineEnd).toString('utf8');
  if (type === '+' || type === '-' || type === ':') {
    return { value: type === ':' ? Number(line) : line, next: lineEnd + 2, error: type === '-' };
  }
  if (type === '$') {
    const length = Number(line);
    if (length === -1) return { value: null, next: lineEnd + 2 };
    const start = lineEnd + 2;
    const end = start + length;
    if (buffer.length < end + 2) return null;
    return { value: buffer.slice(start, end).toString('utf8'), next: end + 2 };
  }
  if (type === '*') {
    const count = Number(line);
    if (count === -1) return { value: null, next: lineEnd + 2 };
    const items = [];
    let next = lineEnd + 2;
    for (let i = 0; i < count; i += 1) {
      const parsed = parseResp(buffer, next);
      if (!parsed) return null;
      items.push(parsed.value);
      next = parsed.next;
    }
    return { value: items, next };
  }
  return { value: line, next: lineEnd + 2 };
}

class RedisConnection {
  constructor(options) {
    this.options = options;
    this.socket = null;
    this.buffer = Buffer.alloc(0);
    this.queue = [];
    this.ready = null;
    this.closed = false;
  }

  connect() {
    if (this.ready) return this.ready;
    this.ready = new Promise((resolve, reject) => {
      const onError = error => {
        this.ready = null;
        reject(error);
      };
      const socket = this.options.tls
        ? tlsConnect({ host: this.options.host, port: this.options.port, servername: this.options.host })
        : createConnection({ host: this.options.host, port: this.options.port });
      this.socket = socket;
      const timer = setTimeout(() => {
        socket.destroy();
        onError(new Error('Redis connection timed out'));
      }, CONNECT_MS);
      socket.once('error', error => {
        clearTimeout(timer);
        onError(error);
      });
      socket.once('connect', async () => {
        clearTimeout(timer);
        socket.on('data', chunk => this.onData(chunk));
        socket.on('close', () => this.onClose());
        socket.on('error', () => this.onClose());
        try {
          if (this.options.password) {
            if (this.options.username) await this.command(['AUTH', this.options.username, this.options.password]);
            else await this.command(['AUTH', this.options.password]);
          }
          if (this.options.db) await this.command(['SELECT', String(this.options.db)]);
          resolve(this);
        } catch (error) {
          socket.destroy();
          this.ready = null;
          reject(error);
        }
      });
    });
    return this.ready;
  }

  onData(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (this.queue.length) {
      const parsed = parseResp(this.buffer);
      if (!parsed) return;
      this.buffer = this.buffer.slice(parsed.next);
      const pending = this.queue.shift();
      clearTimeout(pending.timer);
      if (parsed.error) pending.reject(new Error(String(parsed.value)));
      else pending.resolve(parsed.value);
    }
  }

  onClose() {
    this.closed = true;
    this.ready = null;
    this.socket = null;
    while (this.queue.length) {
      const pending = this.queue.shift();
      clearTimeout(pending.timer);
      pending.reject(new Error('Redis connection closed'));
    }
  }

  command(args) {
    return this.connect().then(() => new Promise((resolve, reject) => {
      if (!this.socket || this.closed) {
        this.closed = false;
        this.ready = null;
      }
      const timer = setTimeout(() => reject(new Error('Redis command timed out')), COMMAND_MS);
      this.queue.push({ resolve, reject, timer });
      this.socket.write(encodeCommand(args));
    }));
  }

  close() {
    this.closed = true;
    this.socket?.destroy();
  }
}

export function createRedisClient({
  url = process.env.REDIS_URL,
  replicaUrl = process.env.REDIS_REPLICA_URL
} = {}) {
  const primary = parseRedisUrl(url);
  if (!primary) {
    return {
      configured: false,
      async command() { return null; },
      async read() { return null; },
      async publish() { return false; },
      async subscribe() { return () => {}; },
      close() {}
    };
  }
  const writer = new RedisConnection(primary);
  const replica = parseRedisUrl(replicaUrl);
  const reader = replica ? new RedisConnection(replica) : writer;
  const subscribers = new Set();

  async function run(connection, args, hops = 0) {
    try {
      return await connection.command(args);
    } catch (error) {
      const moved = String(error.message || '').match(/^MOVED \d+ ([^:]+):(\d+)/);
      if (moved && hops < 3) {
        const redirected = new RedisConnection({ ...primary, host: moved[1], port: Number(moved[2]) });
        try {
          return await redirected.command(args);
        } finally {
          redirected.close();
        }
      }
      throw error;
    }
  }

  return {
    configured: true,
    async command(args) {
      try {
        return await run(writer, args);
      } catch {
        return null;
      }
    },
    async read(args) {
      try {
        return await run(reader, args);
      } catch {
        try {
          return await run(writer, args);
        } catch {
          return null;
        }
      }
    },
    async publish(channel, message) {
      const result = await this.command(['PUBLISH', channel, message]);
      return result != null;
    },
    async subscribe(channel, onMessage) {
      const sub = new RedisConnection(primary);
      try {
        await sub.connect();
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Redis subscribe timed out')), COMMAND_MS);
          sub.queue.push({
            resolve: () => { clearTimeout(timer); resolve(); },
            reject: error => { clearTimeout(timer); reject(error); },
            timer
          });
          sub.socket.write(encodeCommand(['SUBSCRIBE', channel]));
        });
        const original = sub.onData.bind(sub);
        sub.onData = chunk => {
          sub.buffer = Buffer.concat([sub.buffer, chunk]);
          while (true) {
            const parsed = parseResp(sub.buffer);
            if (!parsed) return;
            sub.buffer = sub.buffer.slice(parsed.next);
            if (Array.isArray(parsed.value) && parsed.value[0] === 'message') {
              onMessage(String(parsed.value[2] || ''));
            }
          }
        };
        void original;
        subscribers.add(sub);
        return () => {
          subscribers.delete(sub);
          sub.close();
        };
      } catch {
        sub.close();
        return () => {};
      }
    },
    close() {
      writer.close();
      if (reader !== writer) reader.close();
      for (const sub of subscribers) sub.close();
      subscribers.clear();
    }
  };
}
