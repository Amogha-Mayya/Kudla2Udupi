import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = 3457;
const BASE = `http://127.0.0.1:${PORT}`;
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'kudla2udupi-test-'));
const DB_PATH = path.join(TMP_DIR, 'db.json');

const server = spawn(process.execPath, ['server.js'], {
  env: {
    ...process.env,
    PORT: String(PORT),
    HOST: '127.0.0.1',
    DB_PATH,
    DISABLE_EXTERNAL_GEO: '1',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Server did not start in time');
}

async function api(route, { method = 'GET', body, sessionId, ip, cookie } = {}) {
  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (sessionId) headers['X-Session-Id'] = sessionId;
  if (ip) headers['X-Forwarded-For'] = ip;
  if (cookie) headers.Cookie = cookie;
  const resp = await fetch(`${BASE}${route}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await resp.json();
  return { status: resp.status, data, headers: resp.headers };
}

try {
  await waitForServer();

  // 1. Static files serve properly with branding & security headers
  const htmlResp = await fetch(`${BASE}/`);
  assert.equal(htmlResp.status, 200);
  assert.equal(htmlResp.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(htmlResp.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.ok(htmlResp.headers.get('content-security-policy')?.includes("script-src 'self'"));
  const html = await htmlResp.text();
  assert.ok(html.includes('Kudla2Udupi'));
  assert.ok(html.includes('Mangalore2Udupi'));

  // 2. HEAD / returns 200 with empty body
  const headResp = await fetch(`${BASE}/`, { method: 'HEAD' });
  assert.equal(headResp.status, 200);
  assert.equal((await headResp.text()).length, 0);

  // 3. Malformed cookie does not crash server
  const badCookie = await api('/api/health', { cookie: 'kudla2udupi_sid=%E0%A4%A; broken=%ZZ' });
  assert.equal(badCookie.status, 200);
  const badCookieBoot = await api('/api/bootstrap', { cookie: 'kudla2udupi_sid=%E0%A4%A' });
  assert.equal(badCookieBoot.status, 200);

  // 4. Malformed X-Forwarded-For is safely ignored & realistic seeded stats exist
  const bA = await api('/api/bootstrap', { ip: 'not-an-ip/../../evil' });
  assert.equal(bA.status, 200);
  const sidA = bA.data.session.id;
  assert.ok(sidA.startsWith('ses_'));
  assert.equal(bA.data.config.appName, 'Kudla2Udupi');
  assert.equal(bA.data.geo.rawIp, undefined, 'Raw IP must never be exposed');
  assert.equal(bA.data.geo.ip, undefined, 'Raw IP must never be exposed');
  assert.equal(bA.data.geo.isLocal, true);
  assert.equal(bA.data.stats.activeTowns, 11);
  assert.ok(bA.data.stats.totalOpens > 0, 'Seeded notes must have realistic open counts');
  assert.ok(bA.data.stats.totalReactions > 0, 'Seeded notes must have reaction counts');
  assert.ok(bA.data.stats.chatByRoom.tulunadu >= 3, 'Per-room chat counts must be present');
  assert.equal(bA.data.highlights.length, 3, 'Bootstrap must return 3 coastal highlights');

  const bB = await api('/api/bootstrap', { ip: '10.0.0.20' });
  const sidB = bB.data.session.id;
  assert.notEqual(sidA, sidB);

  const bC = await api('/api/bootstrap', { ip: '10.0.0.30' });
  const sidC = bC.data.session.id;

  // 5. Assign towns (A = Udupi, B = Udupi, C = Mangalore)
  const sA = await api('/api/session', { method: 'POST', sessionId: sidA, body: { zoneOverride: 'udupi' } });
  assert.equal(sA.data.geo.effectiveZoneId, 'udupi');
  await api('/api/session', { method: 'POST', sessionId: sidB, body: { zoneOverride: 'udupi' } });
  await api('/api/session', { method: 'POST', sessionId: sidC, body: { zoneOverride: 'mangalore' } });

  // 6. User A drops a private (non-public) Udupi-only note
  const created = await api('/api/notes', {
    method: 'POST',
    sessionId: sidA,
    ip: '10.0.0.10',
    body: {
      content: 'Unique test note strictly for Udupi town sunset lovers.',
      audience: 'same_zone',
      mood: 'vibe',
      isPublic: false,
      allowPrivateChat: true,
    },
  });
  assert.equal(created.status, 201);
  const noteId = created.data.note.id;
  assert.equal(created.data.note.zoneId, 'udupi');

  // 7. Private note access control: User C cannot fetch it directly by ID
  const sneaked = await api(`/api/notes/${noteId}`, { sessionId: sidC });
  assert.equal(sneaked.status, 404, 'Uninvolved user must not read a non-public note by ID');
  const authorView = await api(`/api/notes/${noteId}`, { sessionId: sidA });
  assert.equal(authorView.status, 200);

  // 8. Author never catches own note; Mangalore user does not catch Udupi same_zone note
  const catchByA = await api('/api/notes/catch?mode=same_zone', { sessionId: sidA });
  assert.notEqual(catchByA.data.note?.id, noteId, 'Author must not catch own note');
  const catchByC = await api('/api/notes/catch?mode=same_zone', { sessionId: sidC });
  assert.notEqual(catchByC.data.note?.id, noteId, 'Mangalore user must not catch Udupi-only note');

  // 9. User B (Udupi) catches the fresh Udupi note and can now read it by ID
  const catchByB = await api('/api/notes/catch?mode=same_zone', { sessionId: sidB });
  assert.equal(catchByB.status, 200);
  assert.equal(catchByB.data.note?.id, noteId, 'Same-town user should catch the fresh user note');
  const openerView = await api(`/api/notes/${noteId}`, { sessionId: sidB });
  assert.equal(openerView.status, 200);

  // 10. React + Reply returns updated stats
  const reactRes = await api(`/api/notes/${noteId}/react`, {
    method: 'POST',
    sessionId: sidB,
    body: { reaction: 'felt' },
  });
  assert.equal(reactRes.status, 200);
  assert.equal(reactRes.data.note.reactions.felt, 1);
  assert.ok(reactRes.data.stats.totalReactions > bA.data.stats.totalReactions);

  const replyRes = await api(`/api/notes/${noteId}/replies`, {
    method: 'POST',
    sessionId: sidB,
    body: { content: 'Malpe sea walk at 6 PM is unbeatable!' },
  });
  assert.equal(replyRes.status, 201);
  assert.equal(replyRes.data.note.replies.length, 1);
  assert.ok(replyRes.data.stats.totalReplies > bA.data.stats.totalReplies);

  // 11. 1-on-1 private anonymous chat between B and A
  const dmStart = await api(`/api/notes/${noteId}/chat`, { method: 'POST', sessionId: sidB });
  assert.equal(dmStart.status, 200);
  const threadId = dmStart.data.thread.id;
  const dmSend = await api(`/api/threads/${threadId}/messages`, {
    method: 'POST',
    sessionId: sidB,
    body: { text: 'Hey neighbor, saw your sunset note!' },
  });
  assert.equal(dmSend.status, 201);
  assert.equal(dmSend.data.thread.messages.length, 1);

  const inboxA = await api('/api/notes/inbox', { sessionId: sidA });
  assert.equal(inboxA.data.totalUnreadChats, 1);
  assert.equal(inboxA.data.myNotes[0].replyCount, 1);

  const threadA = await api(`/api/threads/${threadId}`, { sessionId: sidA });
  assert.equal(threadA.status, 200);
  assert.equal(threadA.data.thread.messages.length, 1);

  // 12. Public live chat room (#tulunadu) + myReactions tracking
  const chatPost = await api('/api/chat/tulunadu', {
    method: 'POST',
    sessionId: sidC,
    body: { text: 'Namaskara from Mangalore side!' },
  });
  assert.equal(chatPost.status, 201);
  const msgId = chatPost.data.message.id;

  const chatHist = await api('/api/chat/tulunadu', { sessionId: sidA });
  assert.ok(chatHist.data.messages.some((m) => m.id === msgId));

  const chatReact = await api(`/api/chat/tulunadu/${msgId}/react`, {
    method: 'POST',
    sessionId: sidA,
    body: { reaction: 'chai' },
  });
  assert.equal(chatReact.data.reactions.chai, 1);
  assert.deepEqual(chatReact.data.myReactions, ['chai']);

  // 13. Authorization & delete returns updated stats
  const badDelete = await api(`/api/notes/${noteId}`, { method: 'DELETE', sessionId: sidB });
  assert.equal(badDelete.status, 403);
  const okDelete = await api(`/api/notes/${noteId}`, { method: 'DELETE', sessionId: sidA });
  assert.equal(okDelete.status, 200);
  assert.ok(typeof okDelete.data.stats.totalNotes === 'number');

  // 14. Public wall filter
  const wall = await api('/api/notes/public?group=mangalore', { sessionId: sidC });
  assert.equal(wall.status, 200);
  assert.ok(wall.data.notes.length > 0);
  assert.ok(wall.data.notes.every((n) => n.zoneGroup === 'mangalore'));

  // 15. Report threshold hides a note after 3 distinct IPs
  const spamNote = await api('/api/notes', {
    method: 'POST',
    sessionId: sidA,
    ip: '10.0.0.10',
    body: { content: 'Report test note', audience: 'tulunadu', mood: 'vibe', isPublic: true },
  });
  const spamId = spamNote.data.note.id;
  await api(`/api/notes/${spamId}/report`, { method: 'POST', ip: '10.0.0.1' });
  await api(`/api/notes/${spamId}/report`, { method: 'POST', ip: '10.0.0.2' });
  const third = await api(`/api/notes/${spamId}/report`, { method: 'POST', ip: '10.0.0.3' });
  assert.equal(third.data.hidden, true);

  // 16. Ensure no raw IP address is stored in the persisted DB file
  await new Promise((r) => setTimeout(r, 250));
  const dbRaw = fs.readFileSync(DB_PATH, 'utf8');
  assert.equal(dbRaw.includes('10.0.0.10'), false, 'DB must not store raw client IPs');

  // 17. Asset SVG banner serves properly
  const bannerCheck = fs.existsSync(path.join(process.cwd(), 'assets', 'banner.svg'));
  assert.equal(bannerCheck, true);

  console.log('✅ All 17 Kudla2Udupi smoke & review tests passed!');
} finally {
  server.kill('SIGTERM');
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}
