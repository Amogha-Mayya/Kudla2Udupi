import { staticApi } from './static-demo.js';

let useStaticMode = typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io');

export function isStaticPreview() {
  return useStaticMode;
}

async function request(url, options = {}) {
  const opts = {
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...options,
  };
  if (options.body && typeof options.body !== 'string') {
    opts.body = JSON.stringify(options.body);
  }
  const resp = await fetch(url, opts);
  const contentType = resp.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(`Expected JSON response (${resp.status})`);
    err.nonJson = true;
    err.status = resp.status;
    throw err;
  }
  const data = await resp.json();
  if (!resp.ok) {
    const err = new Error(data.error || `Request failed (${resp.status})`);
    err.status = resp.status;
    throw err;
  }
  return data;
}

async function call(name, url, options, staticArgs = []) {
  if (useStaticMode) return staticApi[name](...staticArgs);
  return request(url, options);
}

export const api = {
  async bootstrap() {
    if (useStaticMode) return staticApi.bootstrap();
    try {
      return await request('/api/bootstrap');
    } catch (err) {
      // Gracefully activate browser-local preview on static hosts returning HTML/404
      if (err.nonJson || err.status === 404 || err.status === 405) {
        useStaticMode = true;
        return staticApi.bootstrap();
      }
      throw err;
    }
  },
  updateSession: (body) => call('updateSession', '/api/session', { method: 'POST', body }, [body]),
  catchNote: (opts = {}) => {
    const { mode = 'smart', mood = 'all', includeOpened = false } = opts;
    const qs = new URLSearchParams({ mode, mood, includeOpened: includeOpened ? '1' : '0' });
    return call('catchNote', `/api/notes/catch?${qs}`, {}, [opts]);
  },
  getPublicNotes: (opts = {}) => {
    const { group = 'all', mood = 'all' } = opts;
    const qs = new URLSearchParams({ group, mood });
    return call('getPublicNotes', `/api/notes/public?${qs}`, {}, [opts]);
  },
  getInbox: () => call('getInbox', '/api/notes/inbox', {}, []),
  getNote: (id) => call('getNote', `/api/notes/${encodeURIComponent(id)}`, {}, [id]),
  createNote: (body) => call('createNote', '/api/notes', { method: 'POST', body }, [body]),
  deleteNote: (id) => call('deleteNote', `/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }, [id]),
  reactNote: (id, reaction) => call('reactNote', `/api/notes/${encodeURIComponent(id)}/react`, { method: 'POST', body: { reaction } }, [id, reaction]),
  replyNote: (id, content) => call('replyNote', `/api/notes/${encodeURIComponent(id)}/replies`, { method: 'POST', body: { content } }, [id, content]),
  reportNote: (id) => call('reportNote', `/api/notes/${encodeURIComponent(id)}/report`, { method: 'POST' }, [id]),
  startPrivateChat: (noteId) => call('startPrivateChat', `/api/notes/${encodeURIComponent(noteId)}/chat`, { method: 'POST' }, [noteId]),
  getThread: (id) => call('getThread', `/api/threads/${encodeURIComponent(id)}`, {}, [id]),
  sendThreadMessage: (id, text) => call('sendThreadMessage', `/api/threads/${encodeURIComponent(id)}/messages`, { method: 'POST', body: { text } }, [id, text]),
  getChatHistory: (roomId) => call('getChatHistory', `/api/chat/${encodeURIComponent(roomId)}`, {}, [roomId]),
  sendChatMessage: (roomId, body) => call('sendChatMessage', `/api/chat/${encodeURIComponent(roomId)}`, { method: 'POST', body }, [roomId, body]),
  reactChatMessage: (roomId, msgId, reaction) =>
    call('reactChatMessage', `/api/chat/${encodeURIComponent(roomId)}/${encodeURIComponent(msgId)}/react`, { method: 'POST', body: { reaction } }, [roomId, msgId, reaction]),
  reportChatMessage: (roomId, msgId) =>
    call('reportChatMessage', `/api/chat/${encodeURIComponent(roomId)}/${encodeURIComponent(msgId)}/report`, { method: 'POST' }, [roomId, msgId]),
  switchStreamRoom: (roomId) => call('switchStreamRoom', '/api/stream/room', { method: 'POST', body: { roomId } }, [roomId]),
};
