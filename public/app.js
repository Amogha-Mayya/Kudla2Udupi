import { api } from './api.js';
import { icons } from './icons.js';

const state = {
  ready: false,
  tab: 'drift',
  inboxTab: 'mine',
  session: null,
  geo: null,
  config: null,
  stats: { totalNotes: 0, publicNotes: 0, totalReplies: 0, totalChatMessages: 0, byZone: {}, byGroup: {} },
  presence: { onlineTotal: 1, byRoom: { tulunadu: 0, udupi: 0, mangalore: 0, kasaragod: 0 } },
  unreadChats: 0,
  // Drift state
  catchMode: 'smart',
  catchMood: 'all',
  caughtNote: null,
  caughtNotice: '',
  composeMood: 'vibe',
  composeAudience: 'tulunadu',
  composePublic: true,
  composeAllowChat: true,
  composeText: '',
  // Chat state
  activeRoom: 'tulunadu',
  chatMessages: [],
  chatReplyTo: null,
  chatLoading: false,
  // Inbox state
  inbox: { myNotes: [], openedNotes: [], privateThreads: [], totalUnreadChats: 0 },
  activeThreadId: null,
  activeThread: null,
  // Wall state
  wallGroup: 'all',
  wallMood: 'all',
  wallNotes: [],
  eventSource: null,
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function relativeTime(iso) {
  const diff = Math.max(0, Date.now() - Date.parse(iso));
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  return `${days}d ago`;
}

function toast(message, kind = 'info') {
  const stack = $('#toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = `toast ${kind === 'success' ? 'is-success' : kind === 'error' ? 'is-error' : ''}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'all 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 3200);
}

function hydrateStaticIcons() {
  $('#brandMark').innerHTML = icons.waveMark;
  $$('[data-icon]').forEach((el) => {
    const key = el.getAttribute('data-icon');
    if (icons[key]) el.innerHTML = icons[key];
  });
}

function updateHeaderAndPresence() {
  const pillText = $('#zonePillText');
  const dot = $('#zoneDot');
  const banner = $('#localBanner');
  const bannerText = $('#localBannerText');

  if (state.geo?.effectiveZoneName) {
    pillText.textContent = state.geo.effectiveZoneName;
    dot.className = `zone-dot ${state.geo.verification === 'ip_verified' ? 'is-verified' : 'is-manual'}`;
    banner.hidden = true;
  } else {
    pillText.textContent = 'Pick Town';
    dot.className = 'zone-dot';
    banner.hidden = false;
    bannerText.textContent = state.geo?.isLocal
      ? 'Running on local network — choose your Tulunadu town (Udupi, Mangalore, etc.) to match notes.'
      : `Detected IP near ${state.geo?.detectedCity || 'outside Tulunadu'} — pick your Tulunadu town to join.`;
  }

  const online = Math.max(1, state.presence?.onlineTotal || 1);
  $('#footerOnline').textContent = String(online);

  const badge = $('#navInboxBadge');
  const mobileDot = $('#mobileInboxDot');
  if (state.unreadChats > 0) {
    badge.hidden = false;
    badge.textContent = String(state.unreadChats);
    mobileDot.hidden = false;
  } else {
    badge.hidden = true;
    mobileDot.hidden = true;
  }

  $$('.nav-tab, .mobile-tab').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tab === state.tab);
  });
}

function openModal(html) {
  const backdrop = $('#modalBackdrop');
  const card = $('#modalCard');
  card.innerHTML = html;
  backdrop.hidden = false;
  const closeBtn = card.querySelector('[data-close-modal]');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
}

function closeModal() {
  $('#modalBackdrop').hidden = true;
  $('#modalCard').innerHTML = '';
}

function openZonePickerModal() {
  const zones = state.config.zones;
  const detectedInfo = state.geo.isLocal
    ? 'Local / private IP detected (normal when running locally or on office/home LAN).'
    : `IP lookup detected <strong>${esc(state.geo.detectedCity)}</strong>${state.geo.detectedRegion ? `, ${esc(state.geo.detectedRegion)}` : ''} (${esc(state.geo.ipHint)}).`;

  openModal(`
    <div class="modal-head">
      <div>
        <h3>Choose your Tulunadu town</h3>
        <p>Notes & rooms match to your town automatically.</p>
      </div>
      <button class="icon-btn" type="button" data-close-modal aria-label="Close">${icons.close}</button>
    </div>
    <div class="info-box">
      ${detectedInfo}
      ${state.geo.detectedZoneId ? ' You can keep your IP-detected town or switch anytime.' : ' ISPs often route coastal traffic through Bengaluru or Mangaluru, so you can pick manually below.'}
    </div>
    <div class="zone-grid">
      ${zones.map((z) => `
        <button class="zone-option ${state.geo.effectiveZoneId === z.id ? 'is-active' : ''}" type="button" data-pick-zone="${z.id}">
          <strong>${esc(z.label)}</strong>
          <small>${esc(z.subtitle)}</small>
        </button>
      `).join('')}
    </div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-top:0.8rem; flex-wrap:wrap;">
      ${state.geo.detectedZoneId ? `<button class="btn btn-sm btn-ghost" type="button" id="resetGeoBtn">Use IP-detected town</button>` : '<span></span>'}
      <button class="btn btn-sm btn-secondary" type="button" data-close-modal>Done</button>
    </div>
  `);

  $$('[data-pick-zone]', $('#modalCard')).forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api.updateSession({ zoneOverride: btn.dataset.pickZone });
        state.session = res.session;
        state.geo = res.geo;
        updateHeaderAndPresence();
        closeModal();
        toast(`Switched to ${state.geo.effectiveZoneName}`, 'success');
        if (state.tab === 'drift') render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  const resetBtn = $('#resetGeoBtn', $('#modalCard'));
  if (resetBtn) {
    resetBtn.addEventListener('click', async () => {
      const res = await api.updateSession({ zoneOverride: null });
      state.session = res.session;
      state.geo = res.geo;
      updateHeaderAndPresence();
      closeModal();
      toast('Using IP-detected location', 'success');
      if (state.tab === 'drift') render();
    });
  }
}

function openPrivacyModal() {
  openModal(`
    <div class="modal-head">
      <div>
        <h3>Privacy & How IP Matching Works</h3>
        <p>Simple, honest, and built for Tulunadu.</p>
      </div>
      <button class="icon-btn" type="button" data-close-modal aria-label="Close">${icons.close}</button>
    </div>
    <div class="info-box">
      <strong>Your raw IP is never stored or shown.</strong><br/>
      When you open Karavali Drift, the server maps your IP to an approximate region (Udupi, Mangalore, Kasaragod, etc.) and turns it into a one-way salted SHA-256 hash solely for anti-spam rate limiting and report safety.
    </div>
    <div class="info-box">
      <strong>How anonymous matching works:</strong><br/>
      • <strong>Smart IP Match</strong> prioritizes unread notes from your own town first, then your coastal belt (Udupi or Mangalore), then all of Tulunadu.<br/>
      • You never get your own note back.<br/>
      • On localhost, VPNs, or mobile carriers routed through Bengaluru, you can pick your town manually anytime from the top pill.
    </div>
    <div class="info-box">
      <strong>Your anonymous session:</strong><br/>
      Alias: <strong>${esc(state.session?.alias)}</strong> · Your Inbox and opened notes are tied to a private HttpOnly browser cookie — no email, phone number, or password needed.
    </div>
    <div style="display:flex; justify-content:flex-end; margin-top:0.8rem;">
      <button class="btn btn-primary btn-sm" type="button" data-close-modal>Got it</button>
    </div>
  `);
}

function renderReactionsBar(note, context = 'caught') {
  const reactions = state.config.reactions;
  return `
    <div class="note-reactions">
      ${reactions.map((r) => {
        const count = note.reactions?.[r.id] || 0;
        const active = (note.myReactions || []).includes(r.id);
        return `
          <button
            class="react-btn ${active ? 'is-active' : ''}"
            type="button"
            data-react-note="${esc(note.id)}"
            data-reaction="${esc(r.id)}"
            data-react-context="${context}"
            title="${esc(r.label)}"
          >
            <span>${r.emoji}</span>
            <span>${count > 0 ? count : r.label}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function renderNoteDetailsInner(note, { showNextBtn = false, context = 'caught' } = {}) {
  const verificationLabel = note.verification === 'ip_verified' ? 'IP zone' : 'Manual zone';
  return `
    <div class="note-meta-top">
      <div class="meta-badges">
        <span class="town-badge" style="background:${esc(note.zoneColor || '#0E5A6B')}">${esc(note.zoneName)}</span>
        <span class="mood-badge">${esc(note.moodEmoji)} ${esc(note.moodLabel)}</span>
        ${note.matchReason ? `<span class="match-badge">${esc(note.matchReason)}</span>` : ''}
      </div>
      <span class="chat-time">${esc(relativeTime(note.createdAt))}</span>
    </div>

    <p class="note-body">“${esc(note.content)}”</p>

    <div class="note-author-line">
      <span>From <strong>${esc(note.authorAlias)}</strong> · ${verificationLabel}</span>
      <span>${icons.eye.replace('viewBox=', 'style="width:13px;height:13px;display:inline;vertical-align:-2px;margin-right:3px;" viewBox=')}${note.openedCount || 0} opened · ${note.replyCount || 0} replies</span>
    </div>

    ${renderReactionsBar(note, context)}

    <div class="note-actions-bar">
      <div class="note-actions-left">
        ${showNextBtn ? `<button class="btn btn-sm btn-primary" type="button" id="nextNoteBtn">${icons.sparkle}<span>Open Another</span></button>` : ''}
        ${!note.isMine && note.allowPrivateChat && !note.isSeed ? `
          <button class="btn btn-sm btn-secondary" type="button" data-start-dm="${esc(note.id)}">
            ${icons.dm}<span>${note.existingThreadId ? 'Open 1-on-1 Chat' : 'Chat 1-on-1'}</span>
          </button>
        ` : ''}
      </div>
      <div style="display:flex; align-items:center; gap:0.25rem;">
        ${note.isMine ? `<button class="btn-danger-ghost" type="button" data-delete-note="${esc(note.id)}">${icons.trash.replace('viewBox=', 'style="width:13px;height:13px;display:inline;vertical-align:-2px;margin-right:3px;" viewBox=')}Delete</button>` : ''}
        ${!note.isMine ? `<button class="btn-danger-ghost" type="button" data-report-note="${esc(note.id)}">${icons.flag.replace('viewBox=', 'style="width:13px;height:13px;display:inline;vertical-align:-2px;margin-right:3px;" viewBox=')}Report</button>` : ''}
      </div>
    </div>

    <div class="replies-box">
      <p class="replies-title">Anonymous Replies (${(note.replies || []).length})</p>
      ${(note.replies || []).length === 0
        ? `<p style="font-size:0.83rem;color:var(--ink-soft);margin:0 0 0.5rem;">No replies yet — leave a warm anonymous note back.</p>`
        : (note.replies || []).map((r) => `
          <div class="reply-item">
            <div class="reply-head">
              <span><strong>${esc(r.authorAlias)}</strong> · ${esc(r.zoneName)}${r.isMine ? ' (you)' : ''}</span>
              <span>${esc(relativeTime(r.createdAt))}</span>
            </div>
            <p>${esc(r.content)}</p>
          </div>
        `).join('')}
      <form class="reply-form" data-reply-form="${esc(note.id)}" data-reply-context="${context}">
        <input type="text" maxlength="${state.config.limits.reply}" placeholder="Write an anonymous reply…" required />
        <button class="btn btn-sm btn-terra" type="submit">${icons.send}<span>Reply</span></button>
      </form>
    </div>
  `;
}

function renderDriftView() {
  const activeZoneName = state.geo?.effectiveZoneName;
  const moods = state.config.moods;
  const audiences = state.config.audiences;

  return `
    <section class="drift-hero">
      <div class="hero-copy">
        <h1>Leave a note on the coast.<br/>Open one from Tulunadu.</h1>
        <p>Anonymous messages matched by town across Udupi, Manipal, Mangalore, Kundapura, Karkala, Puttur, and Kasaragod — plus live coastal chat.</p>
      </div>
      <div class="hero-stats">
        <span class="stat-chip"><span class="live-dot"></span> <strong>${Math.max(1, state.presence.onlineTotal)}</strong> online</span>
        <span class="stat-chip"><strong>${state.stats.totalNotes}</strong> notes drifting</span>
        <span class="stat-chip"><strong>${state.stats.totalReplies}</strong> replies</span>
      </div>
    </section>

    <div class="drift-grid">
      <!-- Catch a Note Panel -->
      <section class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-eyebrow">Catch a Drift</div>
            <h2>Open a message from someone</h2>
            <p class="panel-sub">${activeZoneName ? `Matched using your town: ${esc(activeZoneName)}` : 'Choose your town to unlock exact local matching.'}</p>
          </div>
        </div>

        <div class="catch-controls">
          <select class="select-compact" id="catchModeSelect" aria-label="Match region">
            <option value="smart" ${state.catchMode === 'smart' ? 'selected' : ''}>Smart IP Match (${activeZoneName || 'Tulunadu'})</option>
            <option value="same_zone" ${state.catchMode === 'same_zone' ? 'selected' : ''}>My Town Only${activeZoneName ? ` (${activeZoneName})` : ''}</option>
            <option value="udupi" ${state.catchMode === 'udupi' ? 'selected' : ''}>Udupi Belt</option>
            <option value="mangalore" ${state.catchMode === 'mangalore' ? 'selected' : ''}>Mangalore Belt</option>
            <option value="kasaragod" ${state.catchMode === 'kasaragod' ? 'selected' : ''}>Kasaragod</option>
          </select>

          <select class="select-compact" id="catchMoodSelect" aria-label="Filter mood">
            <option value="all" ${state.catchMood === 'all' ? 'selected' : ''}>All moods</option>
            ${moods.map((m) => `<option value="${m.id}" ${state.catchMood === m.id ? 'selected' : ''}>${m.emoji} ${esc(m.label)}</option>`).join('')}
          </select>

          <button class="btn btn-primary" type="button" id="catchBtn">
            ${icons.envelopeOpen}
            <span>Open a Note</span>
          </button>
        </div>

        <div class="catch-stage ${state.caughtNote ? 'has-note' : ''}" id="catchStage">
          ${state.caughtNote
            ? renderNoteDetailsInner(state.caughtNote, { showNextBtn: true, context: 'caught' })
            : `
              <div class="catch-empty">
                <div class="envelope-icon">${icons.envelopeOpen}</div>
                <h3>${state.caughtNotice ? 'Coast is quiet for that filter' : 'A note is waiting for you'}</h3>
                <p>${esc(state.caughtNotice || 'Tap “Open a Note” to catch an unread anonymous message from someone in Udupi, Mangalore, or across Tulunadu.')}</p>
                <div style="display:flex; gap:0.5rem; justify-content:center; flex-wrap:wrap;">
                  <button class="btn btn-primary" type="button" id="catchBtnEmpty">${icons.sparkle}<span>Catch a Note</span></button>
                  ${state.caughtNotice ? `<button class="btn btn-secondary" type="button" id="catchReopenBtn">Re-open past notes</button>` : ''}
                </div>
              </div>
            `}
        </div>
      </section>

      <!-- Leave a Note Panel -->
      <section class="panel">
        <div class="panel-header">
          <div>
            <div class="panel-eyebrow is-terra">Send into the Drift</div>
            <h2>Leave an anonymous note</h2>
            <p class="panel-sub">Share a thought, dosa recommendation, confession, or warm wish.</p>
          </div>
        </div>

        <form id="leaveNoteForm">
          <textarea
            class="compose-textarea"
            id="noteInput"
            maxlength="${state.config.limits.note}"
            placeholder="Write something honest for someone in ${esc(activeZoneName || 'Tulunadu')}… e.g. Best rainy evening snack near your bus stop?"
            required
          >${esc(state.composeText)}</textarea>
          <div class="char-row">
            <span>Posting from <strong>${esc(activeZoneName || 'no town set')}</strong></span>
            <span id="noteCharCount">${state.composeText.length}/${state.config.limits.note}</span>
          </div>

          <span class="field-label">Mood</span>
          <div class="filter-row">
            ${moods.map((m) => `
              <button class="chip ${state.composeMood === m.id ? 'is-active is-terra' : ''}" type="button" data-compose-mood="${m.id}">
                <span>${m.emoji}</span><span>${esc(m.label)}</span>
              </button>
            `).join('')}
          </div>

          <span class="field-label">Who can open it?</span>
          <select class="select-compact" id="composeAudienceSelect" style="width:100%; border-radius:12px; padding:0.56rem 0.85rem;">
            ${audiences.map((a) => `
              <option value="${a.id}" ${state.composeAudience === a.id ? 'selected' : ''}>${esc(a.label)} — ${esc(a.description)}</option>
            `).join('')}
          </select>

          <div class="toggle-list">
            <label class="toggle-item">
              <input type="checkbox" id="composePublicCheck" ${state.composePublic ? 'checked' : ''} />
              <span>Also display on the public <strong>Coastal Wall</strong></span>
            </label>
            <label class="toggle-item">
              <input type="checkbox" id="composeDmCheck" ${state.composeAllowChat ? 'checked' : ''} />
              <span>Allow readers to start an anonymous <strong>1-on-1 chat</strong></span>
            </label>
          </div>

          <button class="btn btn-terra btn-lg" type="submit" style="width:100%;">
            ${icons.send}
            <span>Drop Note into the Drift</span>
          </button>
        </form>

        <div class="alias-bar">
          <span>Your alias: <strong id="aliasLabel">${esc(state.session?.alias)}</strong></span>
          <button class="btn btn-ghost btn-sm" type="button" id="shuffleAliasBtn">${icons.shuffle}<span>Shuffle</span></button>
        </div>
      </section>
    </div>
  `;
}

function renderChatMessage(msg) {
  const reactions = state.config.reactions;
  return `
    <div class="chat-msg ${msg.isMine ? 'is-mine' : ''}" data-msg-id="${esc(msg.id)}">
      <div class="chat-msg-head">
        <strong>${esc(msg.alias)}${msg.isMine ? ' (you)' : ''}</strong>
        <span class="chat-zone-tag" style="background:${esc(msg.zoneColor || '#0E5A6B')}">${esc(msg.zoneName)}</span>
        <span class="chat-time">${esc(relativeTime(msg.createdAt))}</span>
      </div>
      ${msg.replyTo ? `
        <div class="chat-reply-quote">
          <strong>${esc(msg.replyTo.alias)}:</strong> ${esc(msg.replyTo.text)}
        </div>
      ` : ''}
      <p class="chat-text">${esc(msg.text)}</p>
      <div class="chat-msg-foot">
        <div class="chat-reacts">
          ${Object.entries(msg.reactions || {}).map(([rid, count]) => {
            const meta = reactions.find((r) => r.id === rid);
            if (!meta || !count) return '';
            return `<button class="mini-react" type="button" data-chat-react="${esc(msg.id)}" data-reaction="${esc(rid)}">${meta.emoji} ${count}</button>`;
          }).join('')}
        </div>
        <div class="chat-hover-actions">
          <button class="tiny-btn" type="button" data-chat-react="${esc(msg.id)}" data-reaction="felt" title="React ❤️">❤️</button>
          <button class="tiny-btn" type="button" data-chat-react="${esc(msg.id)}" data-reaction="chai" title="React ☕">☕</button>
          <button class="tiny-btn" type="button" data-chat-reply="${esc(msg.id)}" data-chat-alias="${esc(msg.alias)}" data-chat-text="${esc(msg.text.slice(0, 70))}" title="Reply">Reply</button>
          ${!msg.isMine ? `<button class="tiny-btn" type="button" data-chat-report="${esc(msg.id)}" title="Report">Flag</button>` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderChatView() {
  const room = state.config.chatRooms.find((r) => r.id === state.activeRoom) || state.config.chatRooms[0];
  return `
    <div class="chat-layout">
      <aside class="rooms-panel">
        <h2 class="rooms-heading">Live Rooms</h2>
        <p class="rooms-sub">Instant real-time coastal chat — zero sign up.</p>
        ${state.config.chatRooms.map((r) => `
          <button class="room-btn ${r.id === state.activeRoom ? 'is-active' : ''}" type="button" data-room="${r.id}">
            <span class="room-btn-top">
              <span>${esc(r.name)}</span>
              <span class="room-online">${state.presence?.byRoom?.[r.id] || 0} live</span>
            </span>
            <small>${esc(r.title)}</small>
          </button>
        `).join('')}
        <div class="rooms-footer">
          <div style="margin-bottom:0.4rem;">Chatting as <strong>${esc(state.session?.alias)}</strong></div>
          <button class="btn btn-sm btn-secondary" type="button" id="shuffleAliasChatBtn" style="width:100%;">
            ${icons.shuffle}<span>Shuffle alias</span>
          </button>
        </div>
      </aside>

      <section class="chat-panel">
        <div class="chat-header">
          <div>
            <h2>${esc(room.name)} — ${esc(room.title)}</h2>
            <p>${esc(room.description)}</p>
          </div>
          <span class="stat-chip"><span class="live-dot"></span> <strong>${state.presence?.byRoom?.[room.id] || 1}</strong> here</span>
        </div>

        <div class="chat-messages" id="chatMessages">
          ${state.chatLoading
            ? `<p style="text-align:center;color:var(--ink-soft);margin:auto;">Loading coastal messages…</p>`
            : state.chatMessages.length === 0
              ? `<p style="text-align:center;color:var(--ink-soft);margin:auto;">Quiet right now — say namaskara to start the room!</p>`
              : state.chatMessages.map(renderChatMessage).join('')}
        </div>

        ${state.chatReplyTo ? `
          <div class="reply-banner">
            <span>Replying to <strong>${esc(state.chatReplyTo.alias)}</strong>: “${esc(state.chatReplyTo.text)}”</span>
            <button class="tiny-btn" type="button" id="cancelChatReplyBtn" style="color:var(--teal);font-weight:700;">Cancel</button>
          </div>
        ` : ''}

        <form class="chat-composer" id="chatForm">
          <input id="chatInput" type="text" maxlength="${state.config.limits.chat}" placeholder="Message ${esc(room.name)} as ${esc(state.session?.alias)}…" autocomplete="off" required />
          <button class="btn btn-primary" type="submit">${icons.send}<span>Send</span></button>
        </form>
      </section>
    </div>
  `;
}

function renderInboxView() {
  const { myNotes, openedNotes, privateThreads, totalUnreadChats } = state.inbox;

  let bodyHtml = '';
  if (state.inboxTab === 'mine') {
    bodyHtml = myNotes.length === 0
      ? `<div class="empty-state"><h3>You haven’t dropped a note yet</h3><p>Head to Drift to leave an anonymous message for people in Udupi, Mangalore, or across Tulunadu.</p><button class="btn btn-terra" type="button" data-goto-tab="drift">Leave your first note</button></div>`
      : `<div class="card-grid">${myNotes.map((n) => renderSummaryCard(n)).join('')}</div>`;
  } else if (state.inboxTab === 'opened') {
    bodyHtml = openedNotes.length === 0
      ? `<div class="empty-state"><h3>No opened notes yet</h3><p>Every drift note you open is saved right here so you can revisit replies or start a chat later.</p><button class="btn btn-primary" type="button" data-goto-tab="drift">Catch a note</button></div>`
      : `<div class="card-grid">${openedNotes.map((n) => renderSummaryCard(n)).join('')}</div>`;
  } else {
    bodyHtml = privateThreads.length === 0
      ? `<div class="empty-state"><h3>No 1-on-1 chats yet</h3><p>When you open a live note that allows direct chat, click “Chat 1-on-1” to talk privately while staying completely anonymous.</p><button class="btn btn-primary" type="button" data-goto-tab="drift">Browse notes</button></div>`
      : `
        <div class="dm-layout">
          <aside class="dm-list">
            ${privateThreads.map((t) => `
              <button class="dm-item ${t.id === state.activeThreadId ? 'is-active' : ''}" type="button" data-open-thread="${esc(t.id)}">
                <div class="dm-item-head">
                  <span>${esc(t.partnerAlias)}</span>
                  ${t.unreadCount > 0 ? `<span class="badge-count">${t.unreadCount}</span>` : `<span class="chat-time">${esc(t.partnerZoneName)}</span>`}
                </div>
                <div class="dm-item-snippet">${esc(t.lastMessage ? t.lastMessage.text : `From note: “${t.noteSnippet}”`)}</div>
              </button>
            `).join('')}
          </aside>
          <section class="dm-view">
            ${state.activeThread ? `
              <div class="chat-header">
                <div>
                  <h2>${esc(state.activeThread.partnerAlias)}</h2>
                  <p>Anonymous 1-on-1 · ${esc(state.activeThread.partnerZoneName)}</p>
                </div>
              </div>
              <div class="dm-note-context">
                Started from drift note: “${esc(state.activeThread.noteSnippet)}…”
              </div>
              <div class="chat-messages" id="dmMessages">
                ${state.activeThread.messages.length === 0
                  ? `<p style="text-align:center;color:var(--ink-soft);margin:auto;">Say hello — both sides stay 100% anonymous.</p>`
                  : state.activeThread.messages.map((m) => `
                    <div class="chat-msg ${m.isMine ? 'is-mine' : ''}">
                      <div class="chat-msg-head">
                        <strong>${esc(m.senderAlias)}${m.isMine ? ' (you)' : ''}</strong>
                        <span class="chat-time">${esc(relativeTime(m.createdAt))}</span>
                      </div>
                      <p class="chat-text">${esc(m.text)}</p>
                    </div>
                  `).join('')}
              </div>
              <form class="chat-composer" id="dmForm">
                <input id="dmInput" type="text" maxlength="${state.config.limits.chat}" placeholder="Write a private anonymous message…" required />
                <button class="btn btn-primary" type="submit">${icons.send}<span>Send</span></button>
              </form>
            ` : `<div style="margin:auto;padding:2rem;text-align:center;color:var(--ink-soft);">Select a conversation to read & reply.</div>`}
          </section>
        </div>
      `;
  }

  return `
    <div style="margin-bottom:0.85rem;">
      <h1 style="font-family:var(--font-display);margin:0 0 0.25rem;font-size:1.85rem;">Your Inbox</h1>
      <p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">Saved privately in this browser — no account needed.</p>
    </div>

    <div class="subtabs">
      <button class="subtab ${state.inboxTab === 'mine' ? 'is-active' : ''}" type="button" data-inbox-tab="mine">My Notes (${myNotes.length})</button>
      <button class="subtab ${state.inboxTab === 'opened' ? 'is-active' : ''}" type="button" data-inbox-tab="opened">Opened (${openedNotes.length})</button>
      <button class="subtab ${state.inboxTab === 'dms' ? 'is-active' : ''}" type="button" data-inbox-tab="dms">
        1-on-1 Chats (${privateThreads.length})
        ${totalUnreadChats > 0 ? `<span class="badge-count">${totalUnreadChats}</span>` : ''}
      </button>
    </div>

    ${bodyHtml}
  `;
}

function renderSummaryCard(note) {
  return `
    <article class="wall-card">
      <div class="meta-badges">
        <span class="town-badge" style="background:${esc(note.zoneColor || '#0E5A6B')}">${esc(note.zoneName)}</span>
        <span class="mood-badge">${esc(note.moodEmoji)} ${esc(note.moodLabel)}</span>
      </div>
      <p class="wall-card-text">“${esc(note.content)}”</p>
      <div class="wall-card-foot">
        <span>${note.openedCount || 0} opened · ${note.replyCount || 0} replies · ${esc(relativeTime(note.createdAt))}</span>
        <button class="btn btn-sm btn-secondary" type="button" data-open-note-modal="${esc(note.id)}">Open</button>
      </div>
    </article>
  `;
}

function renderWallView() {
  const g = state.stats.byGroup || { udupi: 0, mangalore: 0, kasaragod: 0 };
  const belts = [
    { id: 'all', title: 'All Tulunadu', count: state.stats.totalNotes },
    { id: 'udupi', title: 'Udupi Belt', count: g.udupi || 0 },
    { id: 'mangalore', title: 'Mangalore Belt', count: g.mangalore || 0 },
    { id: 'kasaragod', title: 'Kasaragod', count: g.kasaragod || 0 },
  ];

  return `
    <div style="margin-bottom:1.1rem; display:flex; align-items:flex-end; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
      <div>
        <h1 style="font-family:var(--font-display);margin:0 0 0.25rem;font-size:1.85rem;">Coastal Wall</h1>
        <p style="margin:0;color:var(--ink-muted);font-size:0.9rem;">Public notes shared openly across Udupi, Mangalore, and Kasaragod.</p>
      </div>
      <button class="btn btn-terra btn-sm" type="button" data-goto-tab="drift">${icons.send}<span>Post a note</span></button>
    </div>

    <div class="belt-cards">
      ${belts.map((b) => `
        <button class="belt-card ${state.wallGroup === b.id ? 'is-active' : ''}" type="button" data-wall-group="${b.id}">
          <strong>${esc(b.title)}</strong>
          <span>${b.count} drifting notes</span>
        </button>
      `).join('')}
    </div>

    <div class="filter-row" style="margin-bottom:1.15rem;">
      <button class="chip ${state.wallMood === 'all' ? 'is-active' : ''}" type="button" data-wall-mood="all">All moods</button>
      ${state.config.moods.map((m) => `
        <button class="chip ${state.wallMood === m.id ? 'is-active' : ''}" type="button" data-wall-mood="${m.id}">${m.emoji} ${esc(m.label)}</button>
      `).join('')}
    </div>

    ${state.wallNotes.length === 0
      ? `<div class="empty-state"><h3>No public notes here yet</h3><p>Try another coastal belt or mood, or leave the first note for this filter.</p></div>`
      : `<div class="card-grid">${state.wallNotes.map((n) => renderSummaryCard(n)).join('')}</div>`}
  `;
}

async function openNoteModal(noteId) {
  try {
    const res = await api.getNote(noteId);
    openModal(`
      <div class="modal-head">
        <div>
          <h3>Drift Note</h3>
          <p>Anonymous coastal message</p>
        </div>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close">${icons.close}</button>
      </div>
      <div id="modalNoteBody">${renderNoteDetailsInner(res.note, { showNextBtn: false, context: 'modal' })}</div>
    `);
    bindNoteInteractions($('#modalNoteBody'));
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function doCatchNote({ includeOpened = false } = {}) {
  try {
    const res = await api.catchNote({
      mode: state.catchMode,
      mood: state.catchMood,
      includeOpened,
    });
    if (res.note) {
      state.caughtNote = res.note;
      state.caughtNotice = '';
    } else {
      state.caughtNote = null;
      state.caughtNotice = res.exhaustedUnread
        ? 'You already opened all notes matching this filter! Try another belt or reopen past notes.'
        : 'No notes matched this exact town/mood filter yet. Drop the first one or switch to Smart Match!';
    }
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function bindNoteInteractions(container) {
  if (!container) return;

  $$('[data-react-note]', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api.reactNote(btn.dataset.reactNote, btn.dataset.reaction);
        if (btn.dataset.reactContext === 'caught' && state.caughtNote?.id === res.note.id) {
          state.caughtNote = { ...res.note, matchReason: state.caughtNote.matchReason, existingThreadId: state.caughtNote.existingThreadId };
          render();
        } else if (btn.dataset.reactContext === 'modal') {
          $('#modalNoteBody').innerHTML = renderNoteDetailsInner(res.note, { showNextBtn: false, context: 'modal' });
          bindNoteInteractions($('#modalNoteBody'));
        }
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  $$('[data-reply-form]', container).forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = form.querySelector('input');
      const content = input.value.trim();
      if (!content) return;
      try {
        const res = await api.replyNote(form.dataset.replyForm, content);
        state.stats.totalReplies = (state.stats.totalReplies || 0) + 1;
        if (form.dataset.replyContext === 'caught') {
          state.caughtNote = { ...res.note, matchReason: state.caughtNote?.matchReason, existingThreadId: state.caughtNote?.existingThreadId };
          toast('Anonymous reply sent!', 'success');
          render();
        } else {
          toast('Anonymous reply sent!', 'success');
          $('#modalNoteBody').innerHTML = renderNoteDetailsInner(res.note, { showNextBtn: false, context: 'modal' });
          bindNoteInteractions($('#modalNoteBody'));
          if (state.tab === 'inbox') loadInbox();
          if (state.tab === 'wall') loadWall();
        }
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  $$('[data-start-dm]', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api.startPrivateChat(btn.dataset.startDm);
        closeModal();
        state.activeThreadId = res.thread.id;
        state.activeThread = res.thread;
        state.inboxTab = 'dms';
        await switchTab('inbox');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  $$('[data-report-note]', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api.reportNote(btn.dataset.reportNote);
        toast(res.hidden ? 'Note hidden after community reports.' : 'Reported. Thanks for keeping Tulunadu kind.', 'info');
        if (res.hidden && state.caughtNote?.id === btn.dataset.reportNote) {
          state.caughtNote = null;
          render();
        }
        closeModal();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  $$('[data-delete-note]', container).forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api.deleteNote(btn.dataset.deleteNote);
        toast('Your note was removed.', 'success');
        closeModal();
        if (state.tab === 'inbox') await loadInbox();
        if (state.tab === 'wall') await loadWall();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  const nextBtn = $('#nextNoteBtn', container);
  if (nextBtn) nextBtn.addEventListener('click', () => doCatchNote());
}

function bindViewEvents() {
  $$('[data-goto-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.gotoTab));
  });

  if (state.tab === 'drift') {
    const modeSel = $('#catchModeSelect');
    const moodSel = $('#catchMoodSelect');
    if (modeSel) modeSel.addEventListener('change', (e) => { state.catchMode = e.target.value; });
    if (moodSel) moodSel.addEventListener('change', (e) => { state.catchMood = e.target.value; });

    const catchBtn = $('#catchBtn');
    const catchBtnEmpty = $('#catchBtnEmpty');
    const reopenBtn = $('#catchReopenBtn');
    if (catchBtn) catchBtn.addEventListener('click', () => doCatchNote());
    if (catchBtnEmpty) catchBtnEmpty.addEventListener('click', () => doCatchNote());
    if (reopenBtn) reopenBtn.addEventListener('click', () => doCatchNote({ includeOpened: true }));

    bindNoteInteractions($('#catchStage'));

    const noteInput = $('#noteInput');
    const charCount = $('#noteCharCount');
    if (noteInput) {
      noteInput.addEventListener('input', () => {
        state.composeText = noteInput.value;
        charCount.textContent = `${noteInput.value.length}/${state.config.limits.note}`;
      });
    }

    $$('[data-compose-mood]').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.composeMood = chip.dataset.composeMood;
        $$('[data-compose-mood]').forEach((c) => c.classList.toggle('is-active', c === chip));
        $$('[data-compose-mood]').forEach((c) => c.classList.toggle('is-terra', c === chip));
      });
    });

    const audSel = $('#composeAudienceSelect');
    if (audSel) audSel.addEventListener('change', (e) => { state.composeAudience = e.target.value; });
    const pubCheck = $('#composePublicCheck');
    if (pubCheck) pubCheck.addEventListener('change', (e) => { state.composePublic = e.target.checked; });
    const dmCheck = $('#composeDmCheck');
    if (dmCheck) dmCheck.addEventListener('change', (e) => { state.composeAllowChat = e.target.checked; });

    const leaveForm = $('#leaveNoteForm');
    if (leaveForm) {
      leaveForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!state.geo?.effectiveZoneId) {
          openZonePickerModal();
          return;
        }
        const content = noteInput.value.trim();
        if (!content) return;
        try {
          const res = await api.createNote({
            content,
            mood: state.composeMood,
            audience: state.composeAudience,
            isPublic: state.composePublic,
            allowPrivateChat: state.composeAllowChat,
          });
          state.composeText = '';
          state.stats = res.stats;
          toast('Your note is now drifting across Tulunadu!', 'success');
          render();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    const shuffleBtn = $('#shuffleAliasBtn');
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', async () => {
        const res = await api.updateSession({ shuffleAlias: true });
        state.session = res.session;
        $('#aliasLabel').textContent = state.session.alias;
        toast(`Now drifting as ${state.session.alias}`);
      });
    }
  }

  if (state.tab === 'chat') {
    scrollChatBottom('chatMessages');

    $$('[data-room]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.activeRoom = btn.dataset.room;
        state.chatReplyTo = null;
        await loadChatRoom(state.activeRoom);
      });
    });

    const shuffleBtn = $('#shuffleAliasChatBtn');
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', async () => {
        const res = await api.updateSession({ shuffleAlias: true });
        state.session = res.session;
        toast(`Now chatting as ${state.session.alias}`);
        render();
      });
    }

    const cancelReply = $('#cancelChatReplyBtn');
    if (cancelReply) {
      cancelReply.addEventListener('click', () => {
        state.chatReplyTo = null;
        render();
      });
    }

    const chatForm = $('#chatForm');
    if (chatForm) {
      chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = $('#chatInput');
        const text = input.value.trim();
        if (!text) return;
        if (!state.geo?.effectiveZoneId) {
          openZonePickerModal();
          return;
        }
        try {
          input.value = '';
          const replyToId = state.chatReplyTo?.id || null;
          state.chatReplyTo = null;
          const res = await api.sendChatMessage(state.activeRoom, { text, replyToId });
          if (!state.chatMessages.some((m) => m.id === res.message.id)) {
            state.chatMessages.push(res.message);
          }
          render();
          $('#chatInput')?.focus();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    bindChatMessageActions();
  }

  if (state.tab === 'inbox') {
    $$('[data-inbox-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.inboxTab = btn.dataset.inboxTab;
        render();
      });
    });

    $$('[data-open-note-modal]').forEach((btn) => {
      btn.addEventListener('click', () => openNoteModal(btn.dataset.openNoteModal));
    });

    $$('[data-open-thread]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api.getThread(btn.dataset.openThread);
          state.activeThreadId = res.thread.id;
          state.activeThread = res.thread;
          const target = state.inbox.privateThreads.find((t) => t.id === res.thread.id);
          if (target) target.unreadCount = 0;
          state.unreadChats = state.inbox.privateThreads.reduce((s, t) => s + t.unreadCount, 0);
          updateHeaderAndPresence();
          render();
          scrollChatBottom('dmMessages');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    const dmForm = $('#dmForm');
    if (dmForm && state.activeThread) {
      scrollChatBottom('dmMessages');
      dmForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = $('#dmInput');
        const text = input.value.trim();
        if (!text) return;
        try {
          input.value = '';
          const res = await api.sendThreadMessage(state.activeThread.id, text);
          state.activeThread = res.thread;
          const idx = state.inbox.privateThreads.findIndex((t) => t.id === res.thread.id);
          if (idx >= 0) state.inbox.privateThreads[idx] = res.thread;
          render();
          $('#dmInput')?.focus();
          scrollChatBottom('dmMessages');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }
  }

  if (state.tab === 'wall') {
    $$('[data-wall-group]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.wallGroup = btn.dataset.wallGroup;
        await loadWall();
      });
    });

    $$('[data-wall-mood]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.wallMood = btn.dataset.wallMood;
        await loadWall();
      });
    });

    $$('[data-open-note-modal]').forEach((btn) => {
      btn.addEventListener('click', () => openNoteModal(btn.dataset.openNoteModal));
    });
  }
}

function bindChatMessageActions() {
  $$('[data-chat-react]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api.reactChatMessage(state.activeRoom, btn.dataset.chatReact, btn.dataset.reaction);
        const msg = state.chatMessages.find((m) => m.id === btn.dataset.chatReact);
        if (msg) msg.reactions = res.reactions;
        render();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  $$('[data-chat-reply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.chatReplyTo = {
        id: btn.dataset.chatReply,
        alias: btn.dataset.chatAlias,
        text: btn.dataset.chatText,
      };
      render();
      $('#chatInput')?.focus();
    });
  });

  $$('[data-chat-report]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api.reportChatMessage(state.activeRoom, btn.dataset.chatReport);
        toast(res.hidden ? 'Message hidden after reports.' : 'Message reported.', 'info');
        if (res.hidden) {
          state.chatMessages = state.chatMessages.filter((m) => m.id !== btn.dataset.chatReport);
          render();
        }
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

function scrollChatBottom(id) {
  const el = document.getElementById(id);
  if (el) el.scrollTop = el.scrollHeight;
}

function render() {
  if (!state.ready) return;
  updateHeaderAndPresence();
  const main = $('#mainContent');
  if (state.tab === 'drift') main.innerHTML = renderDriftView();
  else if (state.tab === 'chat') main.innerHTML = renderChatView();
  else if (state.tab === 'inbox') main.innerHTML = renderInboxView();
  else if (state.tab === 'wall') main.innerHTML = renderWallView();
  bindViewEvents();
}

async function loadChatRoom(roomId) {
  state.chatLoading = true;
  render();
  try {
    const [hist] = await Promise.all([
      api.getChatHistory(roomId),
      api.switchStreamRoom(roomId).catch(() => {}),
    ]);
    state.chatMessages = hist.messages;
    state.presence = hist.presence;
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    state.chatLoading = false;
    render();
    scrollChatBottom('chatMessages');
  }
}

async function loadInbox() {
  try {
    const inbox = await api.getInbox();
    state.inbox = inbox;
    state.unreadChats = inbox.totalUnreadChats;
    if (state.activeThreadId) {
      const stillThere = inbox.privateThreads.find((t) => t.id === state.activeThreadId);
      if (stillThere) {
        const full = await api.getThread(state.activeThreadId);
        state.activeThread = full.thread;
      }
    }
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadWall() {
  try {
    const res = await api.getPublicNotes({ group: state.wallGroup, mood: state.wallMood });
    state.wallNotes = res.notes;
    state.stats = res.stats;
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function switchTab(tab) {
  state.tab = tab;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (tab === 'chat') return loadChatRoom(state.activeRoom);
  if (tab === 'inbox') return loadInbox();
  if (tab === 'wall') return loadWall();
  render();
}

function connectStream() {
  if (state.eventSource) {
    try { state.eventSource.close(); } catch { /* ignore */ }
  }
  const es = new EventSource(`/api/stream?room=${encodeURIComponent(state.activeRoom)}`);
  state.eventSource = es;

  es.addEventListener('presence', (e) => {
    state.presence = JSON.parse(e.data);
    updateHeaderAndPresence();
    if (state.tab === 'chat') {
      $$('[data-room]').forEach((btn) => {
        const countEl = btn.querySelector('.room-online');
        if (countEl) countEl.textContent = `${state.presence.byRoom?.[btn.dataset.room] || 0} live`;
      });
    }
  });

  es.addEventListener('stats', (e) => {
    state.stats = JSON.parse(e.data);
    if (state.tab === 'drift') render();
  });

  es.addEventListener('wall_note', (e) => {
    const { note } = JSON.parse(e.data);
    if (state.tab === 'wall') {
      const matchesGroup = state.wallGroup === 'all' || note.zoneGroup === state.wallGroup;
      const matchesMood = state.wallMood === 'all' || note.mood === state.wallMood;
      if (matchesGroup && matchesMood && !state.wallNotes.some((n) => n.id === note.id)) {
        state.wallNotes.unshift(note);
        render();
      }
    }
  });

  es.addEventListener('chat_message', (e) => {
    const { roomId, message, senderSessionId } = JSON.parse(e.data);
    if (roomId !== state.activeRoom) return;
    if (state.chatMessages.some((m) => m.id === message.id)) return;
    const isMine = senderSessionId === state.session?.id;
    state.chatMessages.push({ ...message, isMine });
    if (state.tab === 'chat') {
      const container = $('#chatMessages');
      if (container) {
        container.insertAdjacentHTML('beforeend', renderChatMessage({ ...message, isMine }));
        bindChatMessageActions();
        scrollChatBottom('chatMessages');
      }
    }
  });

  es.addEventListener('chat_reaction', (e) => {
    const { roomId, msgId, reactions } = JSON.parse(e.data);
    if (roomId !== state.activeRoom) return;
    const msg = state.chatMessages.find((m) => m.id === msgId);
    if (msg) {
      msg.reactions = reactions;
      if (state.tab === 'chat') render();
    }
  });

  es.addEventListener('chat_hidden', (e) => {
    const { roomId, msgId } = JSON.parse(e.data);
    if (roomId !== state.activeRoom) return;
    state.chatMessages = state.chatMessages.filter((m) => m.id !== msgId);
    if (state.tab === 'chat') render();
  });

  es.addEventListener('note_reply', () => {
    toast('Someone replied anonymously to one of your drift notes!', 'success');
    if (state.tab === 'inbox') loadInbox();
  });

  es.addEventListener('dm_message', (e) => {
    const { threadId, thread } = JSON.parse(e.data);
    const viewingThis = state.tab === 'inbox' && state.inboxTab === 'dms' && state.activeThreadId === threadId;
    if (viewingThis) {
      api.getThread(threadId).then((res) => {
        state.activeThread = res.thread;
        render();
        scrollChatBottom('dmMessages');
      }).catch(() => {});
    } else {
      state.unreadChats += 1;
      updateHeaderAndPresence();
      toast(`New anonymous DM from ${thread.partnerAlias}!`, 'success');
      if (state.tab === 'inbox') loadInbox();
    }
  });
}

async function init() {
  hydrateStaticIcons();

  $('#brandBtn').addEventListener('click', () => switchTab('drift'));
  $('#zonePillBtn').addEventListener('click', openZonePickerModal);
  $('#localBannerBtn').addEventListener('click', openZonePickerModal);
  $('#privacyBtn').addEventListener('click', openPrivacyModal);
  $('#footerPrivacyBtn').addEventListener('click', openPrivacyModal);

  $('#modalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  $$('.nav-tab, .mobile-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  try {
    const data = await api.bootstrap();
    state.session = data.session;
    state.geo = data.geo;
    state.config = data.config;
    state.stats = data.stats;
    state.presence = data.presence;
    state.unreadChats = data.unreadChats || 0;
    state.ready = true;

    render();
    connectStream();
  } catch (err) {
    $('#mainContent').innerHTML = `
      <div class="empty-state" style="margin-top:2rem;">
        <h3>Could not connect to Karavali Drift</h3>
        <p>${esc(err.message)}</p>
        <button class="btn btn-primary" type="button" onclick="location.reload()">Retry</button>
      </div>
    `;
  }
}

init();
