import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  APP_NAME,
  APP_TAGLINE,
  AUDIENCES,
  CHAT_ICEBREAKERS,
  CHAT_ROOM_IDS,
  CHAT_ROOMS,
  HOST,
  MAX_CHAT_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_REPLY_LENGTH,
  MOODS,
  NOTE_PROMPTS,
  PORT,
  REACTIONS,
  SESSION_COOKIE_NAME,
  ZONES,
  generateAlias,
} from './lib/config.js';
import { extractClientIp, hashIp, lookupIpLocation, resolveEffectiveZone } from './lib/geo.js';
import { AppStore } from './lib/store.js';
import { RateLimiter, checkAbuse, sanitizeAlias, sanitizeText } from './lib/validate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'db.json');

const store = new AppStore(DB_PATH);
const rateLimiter = new RateLimiter();

// Active SSE clients: Map<clientId, { res, sessionId, roomId, zoneGroup }>
const sseClients = new Map();
let clientSeq = 1;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function parseCookies(header) {
  const map = {};
  if (!header || typeof header !== 'string') return map;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      map[key] = val;
    }
  }
  return map;
}

function setSessionCookie(req, res, sessionId) {
  const isHttps = String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https'
    || Boolean(req.socket?.encrypted);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionId)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=31536000',
  ];
  if (isHttps) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'same-origin');
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  applySecurityHeaders(res);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function getPresenceSummary() {
  const uniqueSessions = new Set();
  const byRoom = { tulunadu: 0, udupi: 0, mangalore: 0, kasaragod: 0 };
  const byRoomSessions = {
    tulunadu: new Set(),
    udupi: new Set(),
    mangalore: new Set(),
    kasaragod: new Set(),
  };

  for (const client of sseClients.values()) {
    uniqueSessions.add(client.sessionId);
    if (client.roomId && byRoomSessions[client.roomId]) {
      byRoomSessions[client.roomId].add(client.sessionId);
    }
  }
  for (const roomId of Object.keys(byRoom)) {
    byRoom[roomId] = byRoomSessions[roomId].size;
  }
  return { onlineTotal: uniqueSessions.size, byRoom };
}

function writeSseEvent(res, event, data) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch {
    // client disconnected
  }
}

function broadcastEvent(event, data, predicate = null) {
  for (const client of sseClients.values()) {
    if (!predicate || predicate(client)) {
      writeSseEvent(client.res, event, data);
    }
  }
}

function broadcastPresence() {
  broadcastEvent('presence', getPresenceSummary());
}

async function resolveContext(req, res) {
  const ip = extractClientIp(req);
  const ipHash = hashIp(ip, store.getSalt());
  const cookies = parseCookies(req.headers.cookie);
  const headerSidRaw = typeof req.headers['x-session-id'] === 'string' ? req.headers['x-session-id'].trim() : '';
  const validHeaderSid = /^ses_[a-f0-9]{16,32}$/.test(headerSidRaw) ? headerSidRaw : '';
  const rawSid = validHeaderSid || cookies[SESSION_COOKIE_NAME] || null;
  const session = store.ensureSession(rawSid);

  if (!validHeaderSid && cookies[SESSION_COOKIE_NAME] !== session.id) {
    setSessionCookie(req, res, session.id);
  }

  const geo = await lookupIpLocation(ip);
  const effective = resolveEffectiveZone(geo, session.zoneOverride);

  return { ip, ipHash, session, geo, effective };
}

function buildPublicGeo(geo, effective) {
  return {
    isLocal: geo.isLocal,
    detectedCity: geo.detectedCity,
    detectedRegion: geo.detectedRegion,
    detectedCountry: geo.detectedCountry,
    detectedZoneId: geo.detectedZoneId,
    inTulunadu: geo.inTulunadu,
    source: geo.source,
    ipHint: geo.ipHint,
    effectiveZoneId: effective.zoneId,
    effectiveZoneName: effective.zone?.name || null,
    effectiveZoneGroup: effective.zone?.group || null,
    verification: effective.verification,
  };
}

function serveStatic(req, res, pathname) {
  const cleanPath = pathname === '/' ? '/index.html' : pathname;
  const resolved = path.resolve(PUBLIC_DIR, `.${cleanPath}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let filePath = resolved;
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback for client routes
    if (!path.extname(cleanPath)) {
      filePath = path.join(PUBLIC_DIR, 'index.html');
    } else {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  applySecurityHeaders(res);
  if (ext === '.html') {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'self'",
    );
  }
  const stat = fs.statSync(filePath);
  res.writeHead(200, {
    'Content-Type': mime,
    'Content-Length': stat.size,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const method = req.method || 'GET';
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    // Health endpoint
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        uptimeSec: Math.round(process.uptime()),
        presence: getPresenceSummary(),
      });
    }

    // SSE real-time stream
    if (pathname === '/api/stream' && method === 'GET') {
      const ctx = await resolveContext(req, res);
      const roomParam = url.searchParams.get('room') || 'tulunadu';
      const roomId = CHAT_ROOM_IDS.has(roomParam) ? roomParam : 'tulunadu';

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write(': connected\n\n');

      const cid = clientSeq++;
      sseClients.set(cid, {
        res,
        sessionId: ctx.session.id,
        roomId,
        zoneGroup: ctx.effective.zone?.group || null,
      });

      writeSseEvent(res, 'presence', getPresenceSummary());
      broadcastPresence();

      const keepAlive = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(keepAlive);
        }
      }, 25000);

      req.on('close', () => {
        clearInterval(keepAlive);
        sseClients.delete(cid);
        broadcastPresence();
      });
      return;
    }

    // Switch SSE room without reconnecting
    if (pathname === '/api/stream/room' && method === 'POST') {
      const ctx = await resolveContext(req, res);
      const body = await readJsonBody(req);
      const roomId = CHAT_ROOM_IDS.has(body.roomId) ? body.roomId : 'tulunadu';
      for (const client of sseClients.values()) {
        if (client.sessionId === ctx.session.id) {
          client.roomId = roomId;
        }
      }
      broadcastPresence();
      return sendJson(res, 200, { ok: true, roomId });
    }

    // Bootstrap
    if (pathname === '/api/bootstrap' && method === 'GET') {
      const ctx = await resolveContext(req, res);
      const inbox = store.getInbox(ctx.session);
      return sendJson(res, 200, {
        session: {
          id: ctx.session.id,
          alias: ctx.session.alias,
          zoneOverride: ctx.session.zoneOverride,
        },
        geo: buildPublicGeo(ctx.geo, ctx.effective),
        stats: store.getStats(),
        presence: getPresenceSummary(),
        unreadChats: inbox.totalUnreadChats,
        highlights: store.listPublicNotes({ viewerSessionId: ctx.session.id, limit: 3 }),
        config: {
          appName: APP_NAME,
          appTagline: APP_TAGLINE,
          zones: ZONES,
          audiences: AUDIENCES,
          moods: MOODS,
          reactions: REACTIONS,
          chatRooms: CHAT_ROOMS,
          notePrompts: NOTE_PROMPTS,
          chatIcebreakers: CHAT_ICEBREAKERS,
          limits: {
            note: MAX_NOTE_LENGTH,
            reply: MAX_REPLY_LENGTH,
            chat: MAX_CHAT_LENGTH,
          },
        },
      });
    }

    // Update session (zone override / alias / shuffle alias)
    if (pathname === '/api/session' && method === 'POST') {
      const ctx = await resolveContext(req, res);
      const body = await readJsonBody(req);
      const patch = {};

      if (body.shuffleAlias === true) {
        patch.alias = generateAlias();
      } else if (typeof body.alias === 'string') {
        const cleaned = sanitizeAlias(body.alias);
        if (cleaned.length < 2) {
          return sendJson(res, 400, { error: 'Alias must be at least 2 characters.' });
        }
        patch.alias = cleaned;
      }

      if (body.zoneOverride === null || body.zoneOverride === '') {
        patch.zoneOverride = null;
      } else if (typeof body.zoneOverride === 'string') {
        patch.zoneOverride = body.zoneOverride;
      }

      const updated = store.updateSession(ctx.session.id, patch);
      const effective = resolveEffectiveZone(ctx.geo, updated.zoneOverride);
      return sendJson(res, 200, {
        session: {
          id: updated.id,
          alias: updated.alias,
          zoneOverride: updated.zoneOverride,
        },
        geo: buildPublicGeo(ctx.geo, effective),
      });
    }

    // Catch a random unread IP-matched drift note
    if (pathname === '/api/notes/catch' && method === 'GET') {
      const ctx = await resolveContext(req, res);
      const mode = url.searchParams.get('mode') || 'smart';
      const moodFilter = url.searchParams.get('mood') || 'all';
      const includeOpened = url.searchParams.get('includeOpened') === '1';

      const result = store.catchNote({
        session: ctx.session,
        ipHash: ctx.ipHash,
        viewerZoneId: ctx.effective.zoneId,
        mode,
        moodFilter,
        includeOpened,
      });

      return sendJson(res, 200, {
        ...result,
        viewerZoneId: ctx.effective.zoneId,
        viewerZoneName: ctx.effective.zone?.name || null,
      });
    }

    // Public Coastal Wall
    if (pathname === '/api/notes/public' && method === 'GET') {
      const ctx = await resolveContext(req, res);
      const group = url.searchParams.get('group') || 'all';
      const mood = url.searchParams.get('mood') || 'all';
      const notes = store.listPublicNotes({
        viewerSessionId: ctx.session.id,
        group,
        mood,
      });
      return sendJson(res, 200, { notes, stats: store.getStats() });
    }

    // Inbox (My notes, opened notes, private 1-on-1 chats)
    if (pathname === '/api/notes/inbox' && method === 'GET') {
      const ctx = await resolveContext(req, res);
      return sendJson(res, 200, store.getInbox(ctx.session));
    }

    // Leave a new drift note
    if (pathname === '/api/notes' && method === 'POST') {
      const ctx = await resolveContext(req, res);
      const limit = rateLimiter.check(`note:${ctx.ipHash}`, 12, 5 * 60 * 1000);
      if (!limit.allowed) {
        return sendJson(res, 429, { error: `Easy there — try again in ${limit.retryAfterSec}s.` });
      }
      if (!ctx.effective.zoneId) {
        return sendJson(res, 400, { error: 'Pick your Tulunadu town first so we can drop your note in the right zone.' });
      }

      const body = await readJsonBody(req);
      const content = sanitizeText(body.content, MAX_NOTE_LENGTH);
      const check = checkAbuse(content);
      if (!check.ok) {
        return sendJson(res, 400, { error: check.reason });
      }

      const note = store.createNote({
        session: ctx.session,
        ipHash: ctx.ipHash,
        effectiveZone: ctx.effective,
        content,
        audience: body.audience,
        mood: body.mood,
        isPublic: body.isPublic !== false,
        allowPrivateChat: body.allowPrivateChat !== false,
      });

      const stats = store.getStats();
      broadcastEvent('stats', stats);
      if (note.isPublic) {
        broadcastEvent('wall_note', { note });
      }
      return sendJson(res, 201, { note, stats });
    }

    // Note detail, delete, react, reply, report, start private chat
    const noteMatch = /^\/api\/notes\/(note_[a-zA-Z0-9_]+)(?:\/(react|replies|report|chat))?$/.exec(pathname);
    if (noteMatch) {
      const [, noteId, action] = noteMatch;
      const ctx = await resolveContext(req, res);

      if (!action && method === 'GET') {
        const note = store.getNoteById(noteId, ctx.session.id, ctx.session);
        if (!note) return sendJson(res, 404, { error: 'Note not found.' });
        return sendJson(res, 200, { note });
      }

      if (!action && method === 'DELETE') {
        const result = store.deleteNote(noteId, ctx.session.id);
        if (!result.ok) return sendJson(res, result.status, { error: result.error });
        const stats = store.getStats();
        broadcastEvent('stats', stats);
        return sendJson(res, 200, { ok: true, stats });
      }

      if (action === 'react' && method === 'POST') {
        const body = await readJsonBody(req);
        const note = store.reactToNote(noteId, ctx.session.id, body.reaction);
        if (!note) return sendJson(res, 404, { error: 'Note or reaction not found.' });
        const stats = store.getStats();
        broadcastEvent('stats', stats);
        return sendJson(res, 200, { note, stats });
      }

      if (action === 'replies' && method === 'POST') {
        const limit = rateLimiter.check(`reply:${ctx.ipHash}`, 20, 3 * 60 * 1000);
        if (!limit.allowed) {
          return sendJson(res, 429, { error: `Please wait ${limit.retryAfterSec}s before replying again.` });
        }
        const body = await readJsonBody(req);
        const content = sanitizeText(body.content, MAX_REPLY_LENGTH);
        const check = checkAbuse(content);
        if (!check.ok) return sendJson(res, 400, { error: check.reason });

        const result = store.addReplyToNote(noteId, ctx.session, ctx.effective.zoneId || 'udupi', content);
        if (!result) return sendJson(res, 404, { error: 'Note not found.' });

        const stats = store.getStats();
        broadcastEvent('stats', stats);

        // Notify original author live if online
        if (result.noteAuthorSessionId !== ctx.session.id) {
          broadcastEvent(
            'note_reply',
            {
              noteId,
              reply: { ...result.reply, isMine: false },
              snippet: result.note.content.slice(0, 70),
            },
            (client) => client.sessionId === result.noteAuthorSessionId,
          );
        }
        return sendJson(res, 201, { note: result.note, reply: result.reply, stats });
      }

      if (action === 'report' && method === 'POST') {
        const result = store.reportNote(noteId, ctx.ipHash);
        if (!result) return sendJson(res, 404, { error: 'Note not found.' });
        if (result.hidden) broadcastEvent('stats', store.getStats());
        return sendJson(res, 200, { ok: true, ...result });
      }

      if (action === 'chat' && method === 'POST') {
        const result = store.startOrGetPrivateThread({
          noteId,
          starterSession: ctx.session,
          starterZoneId: ctx.effective.zoneId || 'udupi',
        });
        if (result.error) return sendJson(res, result.status, { error: result.error });
        return sendJson(res, 200, { thread: result.thread });
      }
    }

    // Private 1-on-1 anonymous threads
    const threadMatch = /^\/api\/threads\/(dm_[a-zA-Z0-9_]+)(?:\/(messages))?$/.exec(pathname);
    if (threadMatch) {
      const [, threadId, action] = threadMatch;
      const ctx = await resolveContext(req, res);

      if (!action && method === 'GET') {
        const thread = store.getPrivateThreadForSession(threadId, ctx.session.id);
        if (!thread) return sendJson(res, 404, { error: 'Conversation not found.' });
        return sendJson(res, 200, { thread });
      }

      if (action === 'messages' && method === 'POST') {
        const limit = rateLimiter.check(`dm:${ctx.ipHash}`, 30, 60 * 1000);
        if (!limit.allowed) {
          return sendJson(res, 429, { error: `Slow down slightly (${limit.retryAfterSec}s).` });
        }
        const body = await readJsonBody(req);
        const text = sanitizeText(body.text, MAX_CHAT_LENGTH);
        const check = checkAbuse(text);
        if (!check.ok) return sendJson(res, 400, { error: check.reason });

        const result = store.sendPrivateMessage(threadId, ctx.session, text);
        if (result.error) return sendJson(res, result.status, { error: result.error });

        broadcastEvent(
          'dm_message',
          {
            threadId,
            thread: result.recipientThread,
            message: { ...result.message, isMine: false },
          },
          (client) => client.sessionId === result.recipientSessionId,
        );

        return sendJson(res, 201, { thread: result.thread });
      }
    }

    // Live chat rooms
    const chatRoomMatch = /^\/api\/chat\/([a-z]+)$/.exec(pathname);
    if (chatRoomMatch) {
      const roomId = chatRoomMatch[1];
      if (!CHAT_ROOM_IDS.has(roomId)) {
        return sendJson(res, 404, { error: 'Chat room not found.' });
      }
      const ctx = await resolveContext(req, res);

      if (method === 'GET') {
        return sendJson(res, 200, {
          roomId,
          messages: store.getChatHistory(roomId, ctx.session.id),
          presence: getPresenceSummary(),
        });
      }

      if (method === 'POST') {
        const limit = rateLimiter.check(`chat:${ctx.ipHash}`, 25, 60 * 1000);
        if (!limit.allowed) {
          return sendJson(res, 429, { error: `Too many messages — wait ${limit.retryAfterSec}s.` });
        }
        const body = await readJsonBody(req);
        const text = sanitizeText(body.text, MAX_CHAT_LENGTH);
        const check = checkAbuse(text);
        if (!check.ok) return sendJson(res, 400, { error: check.reason });

        const msg = store.addChatMessage({
          roomId,
          session: ctx.session,
          zoneId: ctx.effective.zoneId || 'udupi',
          verification: ctx.effective.verification,
          text,
          replyToId: body.replyToId || null,
        });

        broadcastEvent('chat_message', { roomId, message: msg, senderSessionId: ctx.session.id });
        broadcastEvent('stats', store.getStats());
        return sendJson(res, 201, {
          message: { ...msg, isMine: true },
        });
      }
    }

    // Chat message react / report
    const chatActionMatch = /^\/api\/chat\/([a-z]+)\/(msg_[a-zA-Z0-9_]+)\/(react|report)$/.exec(pathname);
    if (chatActionMatch && method === 'POST') {
      const [, roomId, msgId, action] = chatActionMatch;
      const ctx = await resolveContext(req, res);

      if (action === 'react') {
        const body = await readJsonBody(req);
        const msg = store.reactToChatMessage(roomId, msgId, ctx.session.id, body.reaction);
        if (!msg) return sendJson(res, 404, { error: 'Message not found.' });
        broadcastEvent('chat_reaction', { roomId, msgId, reactions: msg.reactions });
        return sendJson(res, 200, { reactions: msg.reactions, myReactions: msg.myReactions });
      }

      if (action === 'report') {
        const result = store.reportChatMessage(roomId, msgId, ctx.ipHash);
        if (!result) return sendJson(res, 404, { error: 'Message not found.' });
        if (result.hidden) {
          broadcastEvent('chat_hidden', { roomId, msgId });
          broadcastEvent('stats', store.getStats());
        }
        return sendJson(res, 200, { ok: true, ...result });
      }
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API route not found.' });
    }

    return serveStatic(req, res, pathname);
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error('[server]', err);
    return sendJson(res, status, { error: err.message || 'Internal server error.' });
  }
});

function shutdown() {
  try {
    store.flushSync();
  } catch {
    // ignore
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(PORT, HOST, () => {
  console.log(`\n🌊 ${APP_NAME} (${APP_TAGLINE}) is live on http://localhost:${PORT}`);
  console.log(`   Anonymous IP-matched notes & live chat for Udupi • Mangalore • Kasaragod`);
  console.log(`   Data persisted at ${DB_PATH}\n`);
});
