import { createHash } from 'node:crypto';
import { hashToken } from './auth.mjs';
import { chatRedisKeys } from './redis.mjs';
import { askGemini, geminiMissingMessage, isGeminiConfigured } from './gemini.mjs';
import { askLiveTutor } from './tutor.mjs';

const COOKIE = 'erudai_session';
const HISTORY_LIMIT = 80;
const MESSAGE_MAX = 280;
const CHANNELS = [
  { id: 'general', name: 'Study hall', topic: 'Grade 12 work and modern skills' },
  { id: 'grade12', name: 'Grade 12', topic: 'Mathematics, science, languages and papers' },
  { id: 'skills', name: 'Skills', topic: 'Work, money, code and everyday knowledge' },
  { id: 'markets', name: 'Markets', topic: 'Published figures only, not trading advice' }
];

const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const firstName = value => String(value || '').trim().split(/\s+/)[0] || 'Learner';

function readCookie(request, name) {
  const raw = request.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return '';
}

function learnerFromRequest(db, request) {
  const token = readCookie(request, COOKIE);
  if (!token) return null;
  const session = db.prepare('SELECT learner_id, expires_at FROM sessions WHERE token_hash = ?').get(hashToken(token));
  if (!session || session.expires_at < Date.now()) return null;
  return db.prepare('SELECT * FROM learners WHERE id = ?').get(session.learner_id) || null;
}

function safeChatText(value) {
  if (typeof value !== 'string') fail(400, 'Enter a message.');
  const text = value.normalize('NFKC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) fail(400, 'Enter a message.');
  if (text.length > MESSAGE_MAX) fail(400, `Use ${MESSAGE_MAX} characters or fewer.`);
  const lower = text.toLowerCase();
  const digits = text.replace(/[\s().+-]/g, '');
  if (/https?:|www\.|@|\b[\w-]+\.(?:com|net|org|co|za|io|me|app|xyz|link)\b/i.test(lower)
      || /\d{7,}/.test(digits)
      || /\b(?:whatsapp|telegram|snapchat|instagram|tiktok)\b/i.test(lower)
      || /(?:\+27|0)\s*\d(?:[\s-]?\d){8}/.test(text)
      || /\b\d{13}\b/.test(text)) {
    fail(400, 'Remove personal details such as phone numbers, emails, ID numbers or addresses before posting.');
  }
  const words = lower.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/\$/g, 's');
  if (/\b(?:f+u+c+k+\w*|shit\w*|bitch\w*|bastard\w*|asshole\w*|cunt\w*|porn\w*|nudes?|sex|sexy|kill yourself|kys|suicide|retard\w*|slut\w*|whore\w*)\b/i.test(words)) {
    fail(400, 'This message was not sent. Use respectful language.');
  }
  return text;
}

function publicMessage(row, learnerId) {
  return {
    id: row.id,
    channel: row.channel,
    name: row.display_name,
    text: row.body,
    kind: row.kind,
    self: row.kind !== 'ai' && row.learner_id === learnerId,
    createdAt: new Date(row.created_at).toISOString(),
    replyTo: row.reply_to_id ? { id: row.reply_to_id, name: row.reply_to_name, text: row.reply_to_text } : null
  };
}

function encodeFrame(text) {
  const payload = Buffer.from(String(text));
  const length = payload.length;
  if (length < 126) return Buffer.concat([Buffer.from([0x81, length]), payload]);
  if (length < 65536) {
    const header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(length, 2);
    return Buffer.concat([header, payload]);
  }
  const header = Buffer.alloc(10);
  header[0] = 0x81;
  header[1] = 127;
  header.writeBigUInt64BE(BigInt(length), 2);
  return Buffer.concat([header, payload]);
}

function decodeFrames(buffer) {
  const messages = [];
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    const first = buffer[offset];
    const second = buffer[offset + 1];
    const opcode = first & 0x0f;
    const masked = Boolean(second & 0x80);
    let length = second & 0x7f;
    let header = 2;
    if (length === 126) {
      if (offset + 4 > buffer.length) break;
      length = buffer.readUInt16BE(offset + 2);
      header = 4;
    } else if (length === 127) {
      if (offset + 10 > buffer.length) break;
      length = Number(buffer.readBigUInt64BE(offset + 2));
      header = 10;
    }
    const maskSize = masked ? 4 : 0;
    const total = header + maskSize + length;
    if (offset + total > buffer.length) break;
    let payload = buffer.slice(offset + header + maskSize, offset + total);
    if (masked) {
      const mask = buffer.slice(offset + header, offset + header + 4);
      payload = Buffer.from(payload.map((byte, index) => byte ^ mask[index % 4]));
    }
    messages.push({ opcode, payload });
    offset += total;
  }
  return { messages, rest: buffer.slice(offset) };
}

export function createChatHub(db, {
  redis = null,
  geminiApiKey,
  groqApiKey,
  openaiApiKey,
  xaiApiKey,
  tutorFetch = fetch,
  geminiFetch = fetch
} = {}) {
  const attempts = new Map();
  const sockets = new Set();
  const unsubscribers = [];

  function limit(learnerId) {
    const now = Date.now();
    const recent = (attempts.get(learnerId) || []).filter(time => now - time < 60_000);
    if (recent.length >= 12) fail(429, 'Too many messages. Wait a little and try again.');
    recent.push(now);
    attempts.set(learnerId, recent);
  }

  function channelOrFail(id) {
    const channel = CHANNELS.find(item => item.id === id);
    if (!channel) fail(404, 'Choose a chat channel.');
    return channel;
  }

  function history(channel, learnerId, after = 0) {
    const rows = db.prepare(`
      SELECT * FROM chat_messages
      WHERE channel = ? AND id > ?
      ORDER BY id DESC LIMIT ?
    `).all(channel, Number(after) || 0, HISTORY_LIMIT).reverse();
    return rows.map(row => publicMessage(row, learnerId));
  }

  function unread(learnerId) {
    return CHANNELS.map(channel => {
      const last = db.prepare('SELECT last_read_id FROM chat_reads WHERE learner_id = ? AND channel = ?').get(learnerId, channel.id);
      const lastRead = Number(last?.last_read_id || 0);
      const count = Number(db.prepare('SELECT COUNT(*) AS n FROM chat_messages WHERE channel = ? AND id > ? AND learner_id != ?').get(channel.id, lastRead, learnerId).n);
      return { id: channel.id, name: channel.name, topic: channel.topic, unread: count };
    });
  }

  function markRead(learnerId, channel, lastId) {
    db.prepare(`
      INSERT INTO chat_reads (learner_id, channel, last_read_id) VALUES (?, ?, ?)
      ON CONFLICT(learner_id, channel) DO UPDATE SET last_read_id = MAX(last_read_id, excluded.last_read_id)
    `).run(learnerId, channel, Number(lastId) || 0);
  }

  function insertMessage({ channel, learner, text, replyToId, kind = 'user', displayName }) {
    const reply = replyToId
      ? db.prepare('SELECT id, display_name, body FROM chat_messages WHERE id = ? AND channel = ?').get(Number(replyToId), channel)
      : null;
    const result = db.prepare(`
      INSERT INTO chat_messages (channel, learner_id, display_name, body, reply_to_id, reply_to_name, reply_to_text, kind, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      channel,
      learner?.id || 0,
      displayName || firstName(learner?.name),
      text,
      reply?.id || null,
      reply?.display_name || null,
      reply?.body || null,
      kind,
      Date.now()
    );
    db.prepare(`
      DELETE FROM chat_messages WHERE channel = ? AND id NOT IN (
        SELECT id FROM chat_messages WHERE channel = ? ORDER BY id DESC LIMIT 400
      )
    `).run(channel, channel);
    return db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(result.lastInsertRowid);
  }

  const originId = createHash('sha1').update(`${process.pid}:${Date.now()}`).digest('hex').slice(0, 12);

  async function cacheAndFanout(row) {
    const message = publicMessage(row, -1);
    const payload = JSON.stringify(message);
    if (redis?.configured) {
      const keys = chatRedisKeys(row.channel);
      await redis.command(['INCR', keys.seq]);
      await redis.command(['LPUSH', keys.history, payload]);
      await redis.command(['LTRIM', keys.history, '0', String(HISTORY_LIMIT - 1)]);
      await redis.command(['EXPIRE', keys.history, '86400']);
      await redis.publish(keys.fanout, JSON.stringify({ origin: originId, message }));
    }
    broadcast(row.channel, { type: 'message', message });
  }

  function broadcast(channel, event) {
    const raw = JSON.stringify(event);
    for (const client of sockets) {
      if (client.channel === channel && client.socket.writable) {
        try { client.socket.write(encodeFrame(raw)); } catch { /* ignore a closed socket */ }
      }
    }
  }

  async function answerAi(question, learner) {
    const prompt = `${question}\n\nAnswer as MANCI AI study chat. Keep the reply short. Do not give personalized financial advice, buy or sell instructions, or claim a figure is a trading signal. If the question is about markets, describe published figures only.`;
    if (isGeminiConfigured(geminiApiKey)) {
      try {
        const gemini = await askGemini({
          prompt,
          system: 'You are MANCI AI chat. Help with Grade 12 study and modern skills. Do not claim personalized financial advice.',
          geminiApiKey,
          geminiFetch
        });
        return gemini.answer.slice(0, MESSAGE_MAX);
      } catch {
        // Fall through to the existing tutor providers.
      }
    }
    const tutor = await askLiveTutor({
      question: prompt,
      mode: 'explain',
      tutorFetch,
      groqApiKey,
      openaiApiKey,
      xaiApiKey,
      geminiApiKey: ''
    });
    return String(tutor.answer || '').slice(0, MESSAGE_MAX) || 'Tutor AI could not answer just now.';
  }

  async function postMessage(learner, channelId, body) {
    if (learner.role === 'parent') fail(403, 'Study chat is for learner accounts.');
    const channel = channelOrFail(channelId);
    limit(learner.id);
    const text = safeChatText(body?.text);
    const row = insertMessage({
      channel: channel.id,
      learner,
      text,
      replyToId: body?.replyTo
    });
    await cacheAndFanout(row);
    markRead(learner.id, channel.id, row.id);

    if (/^\/ai\b/i.test(text)) {
      const question = text.replace(/^\/ai\b/i, '').trim();
      let answer;
      if (!question) {
        answer = isGeminiConfigured(geminiApiKey)
          ? 'Ask a study question after /ai.'
          : `${geminiMissingMessage()} Auto still uses the existing tutor providers. Ask a study question after /ai.`;
      } else {
        try {
          answer = await answerAi(question, learner);
        } catch (error) {
          answer = error.status === 503 ? error.message : 'Tutor AI could not answer just now.';
        }
      }
      const aiRow = insertMessage({
        channel: channel.id,
        learner,
        displayName: 'MANCI AI',
        text: answer.slice(0, MESSAGE_MAX),
        replyToId: row.id,
        kind: 'ai'
      });
      await cacheAndFanout(aiRow);
    }
    return history(channel.id, learner.id);
  }

  async function handleChat(request, response, url, learner, { json, readBody }) {
    if (!url.pathname.startsWith('/api/chat')) return false;
    if (request.method === 'GET' && url.pathname === '/api/chat/channels') {
      json(response, 200, { channels: unread(learner.id), geminiConfigured: isGeminiConfigured(geminiApiKey) });
      return true;
    }
    const match = url.pathname.match(/^\/api\/chat\/([a-z0-9-]+)(?:\/(read))?$/);
    if (!match) {
      json(response, 404, { error: 'Unknown chat route.' });
      return true;
    }
    const channel = channelOrFail(match[1]);
    if (request.method === 'GET' && !match[2]) {
      const after = Number(url.searchParams.get('after') || 0);
      const messages = history(channel.id, learner.id, after);
      if (messages.length) markRead(learner.id, channel.id, messages[messages.length - 1].id);
      json(response, 200, { channel: channel.id, messages, channels: unread(learner.id) });
      return true;
    }
    if (request.method === 'POST' && match[2] === 'read') {
      const body = await readBody(request, 2_000);
      markRead(learner.id, channel.id, body?.lastId);
      json(response, 200, { channels: unread(learner.id) });
      return true;
    }
    if (request.method === 'POST' && !match[2]) {
      const body = await readBody(request, 4_000);
      const messages = await postMessage(learner, channel.id, body);
      json(response, 201, { channel: channel.id, messages, channels: unread(learner.id) });
      return true;
    }
    json(response, 405, { error: 'Method not allowed.' });
    return true;
  }

  function handleUpgrade(request, socket, head) {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname !== '/api/chat/ws') {
      socket.destroy();
      return;
    }
    const learner = learnerFromRequest(db, request);
    const key = request.headers['sec-websocket-key'];
    if (!learner || learner.role === 'parent' || !key) {
      socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
    socket.write([
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '\r\n'
    ].join('\r\n'));
    if (head?.length) socket.unshift(head);
    const client = { socket, learner, channel: 'general', buffer: Buffer.alloc(0) };
    sockets.add(client);
    socket.write(encodeFrame(JSON.stringify({ type: 'ready', channels: unread(learner.id) })));

    socket.on('data', async chunk => {
      client.buffer = Buffer.concat([client.buffer, chunk]);
      const decoded = decodeFrames(client.buffer);
      client.buffer = decoded.rest;
      for (const frame of decoded.messages) {
        if (frame.opcode === 0x8) {
          socket.end();
          return;
        }
        if (frame.opcode === 0x9) {
          socket.write(Buffer.concat([Buffer.from([0x8a, frame.payload.length]), frame.payload]));
          continue;
        }
        if (frame.opcode !== 0x1) continue;
        let payload;
        try { payload = JSON.parse(frame.payload.toString('utf8')); } catch { continue; }
        try {
          if (payload.type === 'join' && CHANNELS.some(item => item.id === payload.channel)) {
            client.channel = payload.channel;
            const messages = history(client.channel, learner.id);
            if (messages.length) markRead(learner.id, client.channel, messages[messages.length - 1].id);
            socket.write(encodeFrame(JSON.stringify({ type: 'history', channel: client.channel, messages, channels: unread(learner.id) })));
          } else if (payload.type === 'send') {
            await postMessage(learner, payload.channel || client.channel, payload);
          } else if (payload.type === 'ping') {
            socket.write(encodeFrame(JSON.stringify({ type: 'pong', at: Date.now() })));
          }
        } catch (error) {
          socket.write(encodeFrame(JSON.stringify({ type: 'error', error: error.status ? error.message : 'Chat could not send that message.' })));
        }
      }
    });
    const drop = () => sockets.delete(client);
    socket.on('close', drop);
    socket.on('error', drop);
  }

  async function startRedisFanout() {
    if (!redis?.configured) return;
    for (const channel of CHANNELS) {
      const stop = await redis.subscribe(chatRedisKeys(channel.id).fanout, raw => {
        try {
          const payload = JSON.parse(raw);
          if (payload?.origin === originId) return;
          const message = payload?.message || payload;
          if (message?.id && !db.prepare('SELECT 1 FROM chat_messages WHERE id = ?').get(message.id)) return;
          broadcast(channel.id, { type: 'message', message });
        } catch {
          // Ignore a bad fan-out payload.
        }
      });
      unsubscribers.push(stop);
    }
  }

  function close() {
    for (const stop of unsubscribers) stop();
    for (const client of sockets) client.socket.destroy();
    sockets.clear();
  }

  return { handleChat, handleUpgrade, startRedisFanout, close, channels: CHANNELS };
}

export { CHANNELS as CHAT_CHANNELS };
