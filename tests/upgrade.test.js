import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startServer } from '../scripts/serve.mjs';
import { renderMarkdown } from '../js/shared/markdown.js';
import { followCatalog } from '../server/follows.mjs';

function cookieFrom(response) {
  const header = response.headers.getSetCookie?.() || [];
  const raw = header[0] || response.headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

async function register(base, username, name) {
  const response = await fetch(`${base}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: 'study-pass', name, grade: '12' })
  });
  assert.equal(response.status, 201);
  return cookieFrom(response);
}

test('markdown renderer keeps headings, lists, code and math without raw HTML', () => {
  const html = renderMarkdown('# Title\n\n- one\n- two\n\n`code`\n\n$$\nx^2\n$$\n\n<script>alert(1)</script>');
  assert.match(html, /<h1>Title<\/h1>/);
  assert.match(html, /<li>one<\/li>/);
  assert.match(html, /<code>/);
  assert.match(html, /math-block/);
  assert.doesNotMatch(html, /<script>/);
  const rich = renderMarkdown('**Definition**\n\nInertia is not a **force**.\n\n---\n\n### Next');
  assert.match(rich, /<strong>Definition<\/strong>/);
  assert.match(rich, /<strong>force<\/strong>/);
  assert.match(rich, /<hr>/);
  assert.match(rich, /<h3>Next<\/h3>/);
  assert.doesNotMatch(rich, /\*\*Definition\*\*/);
  const deep = renderMarkdown('#### Key Concepts\n\n$$F = m \\cdot a\n\nA mass of $1,000\\text{ kg}$.');
  assert.match(deep, /<h4>Key Concepts<\/h4>/);
  assert.match(deep, /math-block/);
  assert.match(deep, /F = m · a/);
  assert.match(deep, /1,000 kg/);
  assert.doesNotMatch(deep, /#### Key Concepts/);
  assert.doesNotMatch(deep, /\\text/);
  const studyCss = readFileSync(new URL('../css/study.css', import.meta.url), 'utf8');
  assert.match(studyCss, /\.tutor-message > strong/);
  assert.doesNotMatch(studyCss, /\.tutor-message strong \{ display: block/);
  assert.match(studyCss, /\.tutor-md strong \{ display: inline/);
});

test('follow catalog lists public sources without claiming verification', () => {
  const sources = followCatalog();
  assert.ok(sources.some(item => item.id === 'moneyweb'));
  assert.ok(sources.every(item => item.verified === false));
});

test('chat reactions, pins, search, groups, files and follows persist for signed-in learners', async () => {
  const started = await startServer({
    port: 0,
    dbPath: ':memory:',
    groqApiKey: '',
    openaiApiKey: '',
    xaiApiKey: '',
    geminiApiKey: '',
    redisUrl: '',
    tutorFetch: async () => new Response('Photosynthesis makes glucose from light.', { status: 200 }),
    publicFetch: async () => new Response('missing', { status: 404 })
  });
  const base = `http://127.0.0.1:${started.port}`;
  try {
    const cookieA = await register(base, 'up_a', 'Amina Ndlovu');
    const cookieB = await register(base, 'up_b', 'Lebo Mokoena');

    const sent = await fetch(`${base}/api/chat/general`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ text: 'Can someone explain photosynthesis?' })
    });
    assert.equal(sent.status, 201);
    const first = await sent.json();
    const messageId = first.messages.at(-1).id;
    assert.equal(first.messages.at(-1).status, 'sent');

    const reacted = await fetch(`${base}/api/chat/general/react`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ messageId, emoji: '👍' })
    });
    assert.equal(reacted.status, 200);
    const reaction = await reacted.json();
    assert.equal(reaction.message.reactions[0].emoji, '👍');

    const pinned = await fetch(`${base}/api/chat/general/pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ messageId })
    });
    assert.equal(pinned.status, 200);
    const pinBody = await pinned.json();
    assert.equal(pinBody.pins.length, 1);

    const search = await fetch(`${base}/api/chat/search?q=photosynthesis&channel=general`, { headers: { Cookie: cookieB } });
    assert.equal(search.status, 200);
    const hits = await search.json();
    assert.equal(hits.messages.some(item => item.id === messageId), true);

    const seen = await fetch(`${base}/api/chat/general`, { headers: { Cookie: cookieB } });
    const history = await seen.json();
    const own = history.messages.find(item => item.id === messageId);
    assert.equal(own.status, null);

    const asAuthor = await fetch(`${base}/api/chat/general`, { headers: { Cookie: cookieA } });
    const authorHistory = await asAuthor.json();
    assert.equal(['delivered', 'read'].includes(authorHistory.messages.find(item => item.id === messageId).status), true);

    const group = await fetch(`${base}/api/chat/groups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ name: 'Revision crew', members: ['up_b'] })
    });
    assert.equal(group.status, 201);
    const groupBody = await group.json();
    assert.match(groupBody.channel.id, /^g\d+$/);

    const dm = await fetch(`${base}/api/chat/dms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ username: 'up_b' })
    });
    assert.equal(dm.status, 201);
    const dmBody = await dm.json();
    const dmSent = await fetch(`${base}/api/chat/${dmBody.channel.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ text: 'Shall we revise algebra?' })
    });
    assert.equal(dmSent.status, 201);

    const file = await fetch(`${base}/api/chat/general`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        text: 'Study sheet',
        attachment: {
          name: 'notes.txt',
          mime: 'text/plain',
          data: Buffer.from('Grade 12 notes').toString('base64')
        }
      })
    });
    assert.equal(file.status, 201);
    const fileBody = await file.json();
    const attached = fileBody.messages.at(-1).attachment;
    assert.equal(attached.name, 'notes.txt');
    const download = await fetch(`${base}${attached.url}`, { headers: { Cookie: cookieB } });
    assert.equal(download.status, 200);
    assert.equal(await download.text(), 'Grade 12 notes');

    const follows = await fetch(`${base}/api/follows`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ follows: ['moneyweb', 'sarb', 'not-a-source'] })
    });
    assert.equal(follows.status, 200);
    const followBody = await follows.json();
    assert.deepEqual(followBody.follows, ['moneyweb', 'sarb']);
    const again = await fetch(`${base}/api/follows`, { headers: { Cookie: cookieA } });
    assert.deepEqual((await again.json()).follows, ['moneyweb', 'sarb']);

    const social = await fetch(`${base}/api/social/feed`, { headers: { Cookie: cookieA } });
    assert.equal(social.status, 200);
    const socialBody = await social.json();
    assert.equal(socialBody.posts.some(item => item.curated && /Curated/.test(item.text)), true);
    assert.equal(socialBody.posts.every(item => item.verified !== true), true);
    const curated = socialBody.posts.find(item => item.id === 'curated-moneyweb');
    const liked = await fetch(`${base}/api/social/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ postId: curated.id, kind: 'like' })
    });
    assert.equal(liked.status, 200);
    assert.equal((await liked.json()).liked, true);
    const saved = await fetch(`${base}/api/social/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ postId: curated.id, kind: 'bookmark' })
    });
    assert.equal((await saved.json()).bookmarked, true);
    const againFeed = await fetch(`${base}/api/social/feed`, { headers: { Cookie: cookieA } });
    const againSocial = await againFeed.json();
    const updated = againSocial.posts.find(item => item.id === curated.id);
    assert.equal(updated.liked, true);
    assert.equal(updated.bookmarked, true);
    assert.equal(againSocial.follows.includes('moneyweb'), true);
  } finally {
    await new Promise(resolve => started.server.close(resolve));
    started.db.close();
  }
});

test('upgrade files never contain API keys or App Check debug tokens', () => {
  const files = [
    '../js/features/social.js',
    '../js/features/bulletins.js',
    '../js/features/guided-tutor.js',
    '../js/shared/markdown.js',
    '../server/chat.mjs',
    '../server/follows.mjs',
    '../server/social-feed.mjs',
    '../js/features/social-feed.js',
    '../js/data/social-posts.js',
    '../index.html'
  ];
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /XAI_API_KEY\s*[:=]\s*['"][^'"]+['"]/);
    assert.doesNotMatch(source, /xai-[A-Za-z0-9]{8,}/);
    assert.doesNotMatch(source, /APPCHECK_DEBUG_TOKEN|appCheckDebugToken/);
  }
});
