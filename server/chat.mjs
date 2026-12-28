import { createHash } from 'node:crypto';
import { hashToken } from './auth.mjs';
import { chatRedisKeys } from './redis.mjs';
import { askGemini, geminiMissingMessage, isGeminiConfigured } from './gemini.mjs';
import { askLiveTutor } from './tutor.mjs';

const COOKIE = 'erudai_session';
const HISTORY_LIMIT = 80;
const MESSAGE_MAX = 280;
const FILE_MAX = 512_000;
const ALLOWED_EMOJI = ['👍', '❤️', '😂', '😮', '😢', '🔥', '👏', '✅'];
const ALLOWED_MIME = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'application/pdf', 'text/plain', 'text/markdown'
]);
const CHANNELS = [
  { id: 'general', name: 'Study hall', topic: 'Grade 12 work and modern skills', kind: 'channel' },
  { id: 'grade12', name: 'Grade 12', topic: 'Mathematics, science, languages and papers', kind: 'channel' },
  { id: 'skills', name: 'Skills', topic: 'Work, money, code and everyday knowledge', kind: 'channel' },
  { id: 'markets', name: 'Markets', topic: 'Published figures only, not trading advice', kind: 'channel' }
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

function safeChatText(value, { allowEmpty = false } = {}) {
  if (typeof value !== 'string') {
    if (allowEmpty) return '';
    fail(400, 'Enter a message.');
  }
  const text = value.normalize('NFKC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) {
    if (allowEmpty) return '';
    fail(400, 'Enter a message.');
  }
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

function safeFilename(value) {
  const name = String(value || 'file').replace(/[/\\?%*:|"<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!name) fail(400, 'Choose a file with a name.');
  safeChatText(name);
  return name;
}

function decodeAttachment(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const mime = String(raw.mime || '').toLowerCase();
  if (!ALLOWED_MIME.has(mime)) fail(400, 'Attach a JPEG, PNG, WebP, GIF, PDF or text file.');
  const filename = safeFilename(raw.name);
  const data = String(raw.data || '').replace(/^data:[^;]+;base64,/, '');
  let bytes;
  try { bytes = Buffer.from(data, 'base64'); } catch { fail(400, 'That file could not be read.'); }
  if (!bytes.length) fail(400, 'That file is empty.');
  if (bytes.length > FILE_MAX) fail(400, 'Use a file of 512 KB or smaller.');
  return { filename, mime, bytes, size: bytes.length };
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
  const redisChannels = new Set(CHANNELS.map(item => item.id));

  function limit(learnerId) {
    const now = Date.now();
    const recent = (attempts.get(learnerId) || []).filter(time => now - time < 60_000);
    if (recent.length >= 12) fail(429, 'Too many messages. Wait a little and try again.');
    recent.push(now);
    attempts.set(learnerId, recent);
  }

  function dmId(a, b) {
    const left = Math.min(Number(a), Number(b));
    const right = Math.max(Number(a), Number(b));
    return `d${left}-${right}`;
  }

  function parseDm(id) {
    const match = String(id || '').match(/^d(\d+)-(\d+)$/);
    if (!match) return null;
    return { left: Number(match[1]), right: Number(match[2]) };
  }

  function groupMeta(id) {
    const match = String(id || '').match(/^g(\d+)$/);
    if (!match) return null;
    return db.prepare('SELECT * FROM chat_groups WHERE id = ?').get(Number(match[1])) || null;
  }

  function canAccess(learner, channelId) {
    if (CHANNELS.some(item => item.id === channelId)) return true;
    const dm = parseDm(channelId);
    if (dm) return learner.id === dm.left || learner.id === dm.right;
    const group = groupMeta(channelId);
    if (!group) return false;
    return Boolean(db.prepare('SELECT 1 FROM chat_group_members WHERE group_id = ? AND learner_id = ?').get(group.id, learner.id));
  }

  function describeChannel(learner, channelId) {
    const pub = CHANNELS.find(item => item.id === channelId);
    if (pub) return { ...pub };
    const dm = parseDm(channelId);
    if (dm && (learner.id === dm.left || learner.id === dm.right)) {
      const otherId = learner.id === dm.left ? dm.right : dm.left;
      const other = db.prepare('SELECT id, username, name FROM learners WHERE id = ?').get(otherId);
      return {
        id: channelId,
        name: other ? firstName(other.name) : 'Direct message',
        topic: other ? `@${other.username}` : 'Direct message',
        kind: 'dm'
      };
    }
    const group = groupMeta(channelId);
    if (group && canAccess(learner, channelId)) {
      return { id: channelId, name: group.name, topic: 'Group room', kind: 'group' };
    }
    return null;
  }

  function channelOrFail(learner, id) {
    const channel = describeChannel(learner, id);
    if (!channel || !canAccess(learner, id)) fail(404, 'Choose a chat channel.');
    return channel;
  }

  function reactionsFor(messageId, learnerId) {
    const rows = db.prepare('SELECT emoji, learner_id FROM chat_reactions WHERE message_id = ?').all(messageId);
    const grouped = new Map();
    for (const row of rows) {
      const current = grouped.get(row.emoji) || { emoji: row.emoji, count: 0, mine: false };
      current.count += 1;
      if (row.learner_id === learnerId) current.mine = true;
      grouped.set(row.emoji, current);
    }
    return [...grouped.values()];
  }

  function attachmentFor(messageId) {
    const file = db.prepare('SELECT id, filename, mime, size FROM chat_files WHERE message_id = ?').get(messageId);
    if (!file) return null;
    return { id: file.id, name: file.filename, mime: file.mime, size: file.size, url: `/api/chat/files/${file.id}` };
  }

  function statusFor(row, learnerId) {
    if (row.learner_id !== learnerId || row.kind === 'ai') return null;
    const readers = db.prepare('SELECT last_read_id FROM chat_reads WHERE channel = ? AND learner_id != ?').all(row.channel, learnerId);
    if (readers.some(item => Number(item.last_read_id) >= row.id)) return 'read';
    if (readers.length) return 'delivered';
    return 'sent';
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
      replyTo: row.reply_to_id ? { id: row.reply_to_id, name: row.reply_to_name, text: row.reply_to_text } : null,
      reactions: reactionsFor(row.id, learnerId),
      pinned: Boolean(db.prepare('SELECT 1 FROM chat_pins WHERE channel = ? AND message_id = ?').get(row.channel, row.id)),
      attachment: attachmentFor(row.id),
      status: statusFor(row, learnerId)
    };
  }

  function history(channel, learnerId, after = 0) {
    const rows = db.prepare(`
      SELECT * FROM chat_messages
      WHERE channel = ? AND id > ?
      ORDER BY id DESC LIMIT ?
    `).all(channel, Number(after) || 0, HISTORY_LIMIT).reverse();
    return rows.map(row => publicMessage(row, learnerId));
  }

  function pins(channel, learnerId) {
    const rows = db.prepare(`
      SELECT m.* FROM chat_pins p
      JOIN chat_messages m ON m.id = p.message_id
      WHERE p.channel = ?
      ORDER BY p.created_at DESC LIMIT 8
    `).all(channel);
    return rows.map(row => publicMessage(row, learnerId));
  }

  function visibleChannels(learner) {
    const list = CHANNELS.map(channel => ({ ...channel }));
    const groups = db.prepare(`
      SELECT g.id, g.name FROM chat_groups g
      JOIN chat_group_members m ON m.group_id = g.id
      WHERE m.learner_id = ?
      ORDER BY g.id DESC
    `).all(learner.id);
    for (const group of groups) list.push({ id: `g${group.id}`, name: group.name, topic: 'Group room', kind: 'group' });
    const others = db.prepare('SELECT id, username, name FROM learners WHERE id != ? AND role != ? ORDER BY name LIMIT 40').all(learner.id, 'parent');
    const dmRows = db.prepare(`
      SELECT DISTINCT channel FROM chat_messages
      WHERE channel LIKE 'd%' AND (channel LIKE ? OR channel LIKE ?)
    `).all(`d${learner.id}-%`, `d%-${learner.id}`);
    const seen = new Set();
    for (const row of dmRows) {
      const meta = describeChannel(learner, row.channel);
      if (meta) {
        list.push(meta);
        seen.add(row.channel);
      }
    }
    return { list, people: others.map(item => ({ id: item.id, username: item.username, name: firstName(item.name) })), seen };
  }

  function unread(learner) {
    const { list } = visibleChannels(learner);
    return list.map(channel => {
      const last = db.prepare('SELECT last_read_id FROM chat_reads WHERE learner_id = ? AND channel = ?').get(learner.id, channel.id);
      const lastRead = Number(last?.last_read_id || 0);
      const count = Number(db.prepare('SELECT COUNT(*) AS n FROM chat_messages WHERE channel = ? AND id > ? AND learner_id != ?').get(channel.id, lastRead, learner.id).n);
      return { ...channel, unread: count };
    });
  }

  function markRead(learnerId, channel, lastId) {
    db.prepare(`
      INSERT INTO chat_reads (learner_id, channel, last_read_id) VALUES (?, ?, ?)
      ON CONFLICT(learner_id, channel) DO UPDATE SET last_read_id = MAX(last_read_id, excluded.last_read_id)
    `).run(learnerId, channel, Number(lastId) || 0);
  }

  function insertMessage({ channel, learner, text, replyToId, kind = 'user', displayName, attachment }) {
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
      text || (attachment ? attachment.filename : ''),
      reply?.id || null,
      reply?.display_name || null,
      reply?.body || null,
      kind,
      Date.now()
    );
    const row = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(result.lastInsertRowid);
    if (attachment) {
      db.prepare(`
        INSERT INTO chat_files (message_id, learner_id, filename, mime, size, bytes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(row.id, learner.id, attachment.filename, attachment.mime, attachment.size, attachment.bytes, Date.now());
    }
    db.prepare(`
      DELETE FROM chat_messages WHERE channel = ? AND id NOT IN (
        SELECT id FROM chat_messages WHERE channel = ? ORDER BY id DESC LIMIT 400
      )
    `).run(channel, channel);
    return db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(row.id);
  }

  const originId = createHash('sha1').update(`${process.pid}:${Date.now()}`).digest('hex').slice(0, 12);

  async function ensureRedis(channel) {
    if (!redis?.configured || redisChannels.has(channel)) return;
    redisChannels.add(channel);
    const stop = await redis.subscribe(chatRedisKeys(channel).fanout, raw => {
      try {
        const payload = JSON.parse(raw);
        if (payload?.origin === originId) return;
        const message = payload?.message || payload;
        if (message?.id && !db.prepare('SELECT 1 FROM chat_messages WHERE id = ?').get(message.id)) return;
        broadcast(channel, { type: payload?.type || 'message', message, channel });
      } catch {
        // Ignore a bad fan-out payload.
      }
    });
    unsubscribers.push(stop);
  }

  async function cacheAndFanout(row, type = 'message') {
    const message = publicMessage(row, -1);
    const payload = JSON.stringify(message);
    if (redis?.configured) {
      await ensureRedis(row.channel);
      const keys = chatRedisKeys(row.channel);
      await redis.command(['INCR', keys.seq]);
      await redis.command(['LPUSH', keys.history, payload]);
      await redis.command(['LTRIM', keys.history, '0', String(HISTORY_LIMIT - 1)]);
      await redis.command(['EXPIRE', keys.history, '86400']);
      await redis.publish(keys.fanout, JSON.stringify({ origin: originId, type, message }));
    }
    broadcast(row.channel, { type, message, channel: row.channel }, row);
  }

  function broadcast(channel, event, row = null) {
    for (const client of sockets) {
      if (!client.socket.writable) continue;
      try {
        if (client.channel === channel) {
          const payload = row
            ? { ...event, message: publicMessage(row, client.learner.id), channels: unread(client.learner) }
            : event;
          client.socket.write(encodeFrame(JSON.stringify(payload)));
        } else if (row) {
          client.socket.write(encodeFrame(JSON.stringify({ type: 'channels', channels: unread(client.learner) })));
        }
      } catch { /* ignore a closed socket */ }
    }
  }

  function broadcastReads(channel) {
    for (const client of sockets) {
      if (client.channel !== channel || !client.socket.writable) continue;
      try {
        const messages = history(channel, client.learner.id);
        client.socket.write(encodeFrame(JSON.stringify({ type: 'history', channel, messages, pins: pins(channel, client.learner.id), channels: unread(client.learner) })));
      } catch { /* ignore */ }
    }
  }

  async function answerAi(question) {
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
    const channel = channelOrFail(learner, channelId);
    limit(learner.id);
    const attachment = decodeAttachment(body?.attachment);
    const text = safeChatText(body?.text, { allowEmpty: Boolean(attachment) });
    const row = insertMessage({
      channel: channel.id,
      learner,
      text,
      replyToId: body?.replyTo,
      attachment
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
          answer = await answerAi(question);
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

  function toggleReaction(learner, channelId, body) {
    const channel = channelOrFail(learner, channelId);
    const emoji = String(body?.emoji || '');
    if (!ALLOWED_EMOJI.includes(emoji)) fail(400, 'Choose a reaction from the list.');
    const message = db.prepare('SELECT * FROM chat_messages WHERE id = ? AND channel = ?').get(Number(body?.messageId), channel.id);
    if (!message) fail(404, 'That message is no longer in this chat.');
    const existing = db.prepare('SELECT 1 FROM chat_reactions WHERE message_id = ? AND learner_id = ? AND emoji = ?').get(message.id, learner.id, emoji);
    if (existing) {
      db.prepare('DELETE FROM chat_reactions WHERE message_id = ? AND learner_id = ? AND emoji = ?').run(message.id, learner.id, emoji);
    } else {
      db.prepare('INSERT INTO chat_reactions (message_id, learner_id, emoji, created_at) VALUES (?, ?, ?, ?)').run(message.id, learner.id, emoji, Date.now());
    }
    const updated = publicMessage(message, learner.id);
    broadcast(channel.id, { type: 'update', message: updated, channel: channel.id });
    return updated;
  }

  function setPin(learner, channelId, messageId, pinned) {
    const channel = channelOrFail(learner, channelId);
    const message = db.prepare('SELECT * FROM chat_messages WHERE id = ? AND channel = ?').get(Number(messageId), channel.id);
    if (!message) fail(404, 'That message is no longer in this chat.');
    if (pinned) {
      db.prepare(`
        INSERT INTO chat_pins (channel, message_id, pinned_by, created_at) VALUES (?, ?, ?, ?)
        ON CONFLICT(channel, message_id) DO UPDATE SET pinned_by = excluded.pinned_by, created_at = excluded.created_at
      `).run(channel.id, message.id, learner.id, Date.now());
    } else {
      db.prepare('DELETE FROM chat_pins WHERE channel = ? AND message_id = ?').run(channel.id, message.id);
    }
    const updated = publicMessage(message, learner.id);
    broadcast(channel.id, { type: 'pin', message: updated, channel: channel.id, pins: pins(channel.id, learner.id) });
    return { message: updated, pins: pins(channel.id, learner.id) };
  }

  function searchMessages(learner, query, channelId) {
    const q = String(query || '').trim().slice(0, 80);
    if (q.length < 2) fail(400, 'Enter at least two characters to search.');
    const like = `%${q.replace(/[%_]/g, '')}%`;
    if (channelId) {
      const channel = channelOrFail(learner, channelId);
      const rows = db.prepare(`
        SELECT * FROM chat_messages WHERE channel = ? AND body LIKE ? ORDER BY id DESC LIMIT 30
      `).all(channel.id, like);
      return rows.map(row => publicMessage(row, learner.id));
    }
    const allowed = unread(learner).map(item => item.id);
    if (!allowed.length) return [];
    const placeholders = allowed.map(() => '?').join(',');
    const rows = db.prepare(`
      SELECT * FROM chat_messages WHERE channel IN (${placeholders}) AND body LIKE ? ORDER BY id DESC LIMIT 40
    `).all(...allowed, like);
    return rows.filter(row => canAccess(learner, row.channel)).map(row => publicMessage(row, learner.id));
  }

  function createGroup(learner, body) {
    if (learner.role === 'parent') fail(403, 'Study chat is for learner accounts.');
    const name = safeChatText(String(body?.name || '').slice(0, 40));
    const result = db.prepare('INSERT INTO chat_groups (name, owner_id, created_at) VALUES (?, ?, ?)').run(name, learner.id, Date.now());
    const groupId = Number(result.lastInsertRowid);
    db.prepare('INSERT INTO chat_group_members (group_id, learner_id, joined_at) VALUES (?, ?, ?)').run(groupId, learner.id, Date.now());
    const members = Array.isArray(body?.members) ? body.members : [];
    for (const username of members.slice(0, 7)) {
      const other = db.prepare('SELECT id, role FROM learners WHERE username = ?').get(String(username || '').trim().toLowerCase());
      if (other && other.role !== 'parent' && other.id !== learner.id) {
        db.prepare('INSERT OR IGNORE INTO chat_group_members (group_id, learner_id, joined_at) VALUES (?, ?, ?)').run(groupId, other.id, Date.now());
      }
    }
    return describeChannel(learner, `g${groupId}`);
  }

  function openDm(learner, body) {
    if (learner.role === 'parent') fail(403, 'Study chat is for learner accounts.');
    const username = String(body?.username || '').trim().toLowerCase();
    const other = db.prepare('SELECT * FROM learners WHERE username = ?').get(username);
    if (!other || other.role === 'parent' || other.id === learner.id) fail(404, 'Choose another signed-in learner.');
    return describeChannel(learner, dmId(learner.id, other.id));
  }

  function sendFile(response, learner, fileId) {
    const file = db.prepare('SELECT * FROM chat_files WHERE id = ?').get(Number(fileId));
    if (!file) fail(404, 'That file is no longer available.');
    const message = db.prepare('SELECT channel FROM chat_messages WHERE id = ?').get(file.message_id);
    if (!message || !canAccess(learner, message.channel)) fail(403, 'You cannot open that file.');
    response.writeHead(200, {
      'Content-Type': file.mime,
      'Content-Length': file.size,
      'Content-Disposition': `inline; filename="${file.filename.replace(/"/g, '')}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=60'
    });
    response.end(Buffer.from(file.bytes));
  }

  async function handleChat(request, response, url, learner, { json, readBody }) {
    if (!url.pathname.startsWith('/api/chat')) return false;
    if (request.method === 'GET' && url.pathname === '/api/chat/channels') {
      const people = visibleChannels(learner).people;
      json(response, 200, { channels: unread(learner), people, geminiConfigured: isGeminiConfigured(geminiApiKey) });
      return true;
    }
    if (request.method === 'GET' && url.pathname === '/api/chat/people') {
      json(response, 200, { people: visibleChannels(learner).people });
      return true;
    }
    if (request.method === 'GET' && url.pathname === '/api/chat/search') {
      json(response, 200, { messages: searchMessages(learner, url.searchParams.get('q'), url.searchParams.get('channel') || '') });
      return true;
    }
    const fileMatch = url.pathname.match(/^\/api\/chat\/files\/(\d+)$/);
    if (request.method === 'GET' && fileMatch) {
      sendFile(response, learner, fileMatch[1]);
      return true;
    }
    if (request.method === 'POST' && url.pathname === '/api/chat/groups') {
      const body = await readBody(request, 4_000);
      const channel = createGroup(learner, body);
      json(response, 201, { channel, channels: unread(learner) });
      return true;
    }
    if (request.method === 'POST' && url.pathname === '/api/chat/dms') {
      const body = await readBody(request, 2_000);
      const channel = openDm(learner, body);
      json(response, 201, { channel, channels: unread(learner) });
      return true;
    }
    const match = url.pathname.match(/^\/api\/chat\/([a-z0-9:-]+)(?:\/(read|react|pin|unpin))?$/);
    if (!match) {
      json(response, 404, { error: 'Unknown chat route.' });
      return true;
    }
    const channel = channelOrFail(learner, match[1]);
    if (request.method === 'GET' && !match[2]) {
      const after = Number(url.searchParams.get('after') || 0);
      const messages = history(channel.id, learner.id, after);
      if (messages.length) markRead(learner.id, channel.id, messages[messages.length - 1].id);
      json(response, 200, { channel: channel.id, messages, pins: pins(channel.id, learner.id), channels: unread(learner) });
      return true;
    }
    if (request.method === 'POST' && match[2] === 'read') {
      const body = await readBody(request, 2_000);
      markRead(learner.id, channel.id, body?.lastId);
      broadcastReads(channel.id);
      json(response, 200, { channels: unread(learner) });
      return true;
    }
    if (request.method === 'POST' && match[2] === 'react') {
      const body = await readBody(request, 2_000);
      json(response, 200, { message: toggleReaction(learner, channel.id, body), channels: unread(learner) });
      return true;
    }
    if (request.method === 'POST' && (match[2] === 'pin' || match[2] === 'unpin')) {
      const body = await readBody(request, 2_000);
      json(response, 200, { ...setPin(learner, channel.id, body?.messageId, match[2] === 'pin'), channels: unread(learner) });
      return true;
    }
    if (request.method === 'POST' && !match[2]) {
      const body = await readBody(request, 800_000);
      const messages = await postMessage(learner, channel.id, body);
      json(response, 201, { channel: channel.id, messages, pins: pins(channel.id, learner.id), channels: unread(learner) });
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
    socket.write(encodeFrame(JSON.stringify({ type: 'ready', channels: unread(learner) })));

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
          if (payload.type === 'join' && canAccess(learner, payload.channel)) {
            client.channel = payload.channel;
            const messages = history(client.channel, learner.id);
            if (messages.length) markRead(learner.id, client.channel, messages[messages.length - 1].id);
            socket.write(encodeFrame(JSON.stringify({ type: 'history', channel: client.channel, messages, pins: pins(client.channel, learner.id), channels: unread(learner) })));
            broadcastReads(client.channel);
          } else if (payload.type === 'send') {
            await postMessage(learner, payload.channel || client.channel, payload);
          } else if (payload.type === 'react') {
            toggleReaction(learner, payload.channel || client.channel, payload);
          } else if (payload.type === 'pin') {
            setPin(learner, payload.channel || client.channel, payload.messageId, true);
          } else if (payload.type === 'unpin') {
            setPin(learner, payload.channel || client.channel, payload.messageId, false);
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
      await ensureRedis(channel.id);
    }
  }

  function close() {
    for (const stop of unsubscribers) stop();
    for (const client of sockets) client.socket.destroy();
    sockets.clear();
  }

  return { handleChat, handleUpgrade, startRedisFanout, close, channels: CHANNELS };
}

export { CHANNELS as CHAT_CHANNELS, ALLOWED_EMOJI as CHAT_EMOJI };
