import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = 3456;
const BASE = `http://127.0.0.1:${PORT}`;
const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'karavali-test-'));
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

async function api(route, { method = 'GET', body, sessionId, ip } = {}) {
  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (sessionId) headers['X-Session-Id'] = sessionId;
  if (ip) headers['X-Forwarded-For'] = ip;
  const resp = await fetch(`${BASE}${route}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await resp.json();
  return { status: resp.status, data };
}

try {
  await waitForServer();

  // 1. Static files serve properly
  const htmlResp = await fetch(`${BASE}/`);
  assert.equal(htmlResp.status, 200);
  const html = await htmlResp.text();
  assert.ok(html.includes('Karavali Drift'));

  // 2. Bootstrap two distinct anonymous sessions (Udupi & Mangalore)
  const bA = await api('/api/bootstrap', { ip: '10.0.0.10' });
  assert.equal(bA.status, 200);
  const sidA = bA.data.session.id;
  assert.ok(sidA.startsWith('ses_'));
  assert.equal(bA.data.geo.rawIp, undefined, 'Raw IP must never be exposed');
  assert.equal(bA.data.geo.ip, undefined, 'Raw IP must never be exposed');

  const bB = await api('/api/bootstrap', { ip: '10.0.0.20' });
  const sidB = bB.data.session.id;
  assert.notEqual(sidA, sidB);

  // 3. Assign towns (A = Udupi, B = Udupi, C = Mangalore)
  const sA = await api('/api/session', { method: 'POST', sessionId: sidA, body: { zoneOverride: 'udupi' } });
  assert.equal(sA.data.geo.effectiveZoneId, 'udupi');
  const sB = await api('/api/session', { method: 'POST', sessionId: sidB, body: { zoneOverride: 'udupi' } });
  assert.equal(sB.data.geo.effectiveZoneId, 'udupi');

  const bC = await api('/api/bootstrap', { ip: '10.0.0.30' });
  const sidC = bC.data.session.id;
  await api('/api/session', { method: 'POST', sessionId: sidC, body: { zoneOverride: 'mangalore' } });

  // 4. User A drops a Udupi-only note
  const created = await api('/api/notes', {
    method: 'POST',
    sessionId: sidA,
    ip: '10.0.0.10',
    body: {
      content: 'Unique test note strictly for Udupi town sunset lovers.',
      audience: 'same_zone',
      mood: 'vibe',
      isPublic: true,
      allowPrivateChat: true,
    },
  });
  assert.equal(created.status, 201);
  const noteId = created.data.note.id;
  assert.equal(created.data.note.zoneId, 'udupi');

  // 5. User A never catches their own note; User C (Mangalore) should NOT catch Udupi same_zone note
  const catchByA = await api('/api/notes/catch?mode=same_zone', { sessionId: sidA });
  assert.notEqual(catchByA.data.note?.id, noteId, 'Author must not catch own note');

  const catchByC = await api('/api/notes/catch?mode=same_zone', { sessionId: sidC });
  assert.notEqual(catchByC.data.note?.id, noteId, 'Mangalore user must not catch Udupi-only note');

  // 6. User B (Udupi) catches the fresh Udupi note
  const catchByB = await api('/api/notes/catch?mode=same_zone', { sessionId: sidB });
  assert.equal(catchByB.status, 200);
  assert.equal(catchByB.data.note?.id, noteId, 'Same-town user should catch the fresh user note');

  // 7. React + Reply to the caught note
  const reactRes = await api(`/api/notes/${noteId}/react`, {
    method: 'POST',
    sessionId: sidB,
    body: { reaction: 'felt' },
  });
  assert.equal(reactRes.status, 200);
  assert.equal(reactRes.data.note.reactions.felt, 1);

  const replyRes = await api(`/api/notes/${noteId}/replies`, {
    method: 'POST',
    sessionId: sidB,
    body: { content: 'Malpe sea walk at 6 PM is unbeatable!' },
  });
  assert.equal(replyRes.status, 201);
  assert.equal(replyRes.data.note.replies.length, 1);

  // 8. Start 1-on-1 private anonymous chat between B and A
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

  // User A reads the DM -> unread clears
  const threadA = await api(`/api/threads/${threadId}`, { sessionId: sidA });
  assert.equal(threadA.status, 200);
  assert.equal(threadA.data.thread.messages.length, 1);

  // 9. Public live chat room (#tulunadu)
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

  // 10. Authorization & delete
  const badDelete = await api(`/api/notes/${noteId}`, { method: 'DELETE', sessionId: sidB });
  assert.equal(badDelete.status, 403);
  const okDelete = await api(`/api/notes/${noteId}`, { method: 'DELETE', sessionId: sidA });
  assert.equal(okDelete.status, 200);

  // 11. Public wall endpoint works
  const wall = await api('/api/notes/public?group=mangalore', { sessionId: sidC });
  assert.equal(wall.status, 200);
  assert.ok(wall.data.notes.length > 0);
  assert.ok(wall.data.notes.every((n) => n.zoneGroup === 'mangalore'));

  // 12. Report threshold hides a note after 3 distinct IPs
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

  // 13. Ensure no raw IP address is stored in the persisted DB file
  await new Promise((r) => setTimeout(r, 250));
  const dbRaw = fs.readFileSync(DB_PATH, 'utf8');
  assert.equal(dbRaw.includes('10.0.0.10'), false, 'DB must not store raw client IPs');

  console.log('✅ All 13 Karavali Drift smoke tests passed!');
} finally {
  server.kill('SIGTERM');
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}
