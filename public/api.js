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
  let data = {};
  try {
    data = await resp.json();
  } catch {
    // non-json response
  }
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`);
  }
  return data;
}

export const api = {
  bootstrap: () => request('/api/bootstrap'),
  updateSession: (body) => request('/api/session', { method: 'POST', body }),
  catchNote: ({ mode = 'smart', mood = 'all', includeOpened = false } = {}) => {
    const qs = new URLSearchParams({ mode, mood, includeOpened: includeOpened ? '1' : '0' });
    return request(`/api/notes/catch?${qs}`);
  },
  getPublicNotes: ({ group = 'all', mood = 'all' } = {}) => {
    const qs = new URLSearchParams({ group, mood });
    return request(`/api/notes/public?${qs}`);
  },
  getInbox: () => request('/api/notes/inbox'),
  getNote: (id) => request(`/api/notes/${encodeURIComponent(id)}`),
  createNote: (body) => request('/api/notes', { method: 'POST', body }),
  deleteNote: (id) => request(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  reactNote: (id, reaction) => request(`/api/notes/${encodeURIComponent(id)}/react`, { method: 'POST', body: { reaction } }),
  replyNote: (id, content) => request(`/api/notes/${encodeURIComponent(id)}/replies`, { method: 'POST', body: { content } }),
  reportNote: (id) => request(`/api/notes/${encodeURIComponent(id)}/report`, { method: 'POST' }),
  startPrivateChat: (noteId) => request(`/api/notes/${encodeURIComponent(noteId)}/chat`, { method: 'POST' }),
  getThread: (id) => request(`/api/threads/${encodeURIComponent(id)}`),
  sendThreadMessage: (id, text) => request(`/api/threads/${encodeURIComponent(id)}/messages`, { method: 'POST', body: { text } }),
  getChatHistory: (roomId) => request(`/api/chat/${encodeURIComponent(roomId)}`),
  sendChatMessage: (roomId, body) => request(`/api/chat/${encodeURIComponent(roomId)}`, { method: 'POST', body }),
  reactChatMessage: (roomId, msgId, reaction) =>
    request(`/api/chat/${encodeURIComponent(roomId)}/${encodeURIComponent(msgId)}/react`, { method: 'POST', body: { reaction } }),
  reportChatMessage: (roomId, msgId) =>
    request(`/api/chat/${encodeURIComponent(roomId)}/${encodeURIComponent(msgId)}/report`, { method: 'POST' }),
  switchStreamRoom: (roomId) => request('/api/stream/room', { method: 'POST', body: { roomId } }),
};
