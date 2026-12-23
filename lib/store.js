import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  AUDIENCE_IDS,
  CHAT_ROOM_IDS,
  MAX_DM_MESSAGES,
  MAX_HISTORY_CHAT,
  MAX_SESSIONS,
  MOOD_MAP,
  REACTION_IDS,
  REPORT_HIDE_THRESHOLD,
  ZONE_MAP,
  ZONES,
  generateAlias,
} from './config.js';

function nowIso(offsetMs = 0) {
  return new Date(Date.now() + offsetMs).toISOString();
}

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function createInitialSeedData() {
  const min = 60 * 1000;
  const hr = 60 * min;

  const seedNotes = [
    {
      id: 'note_seed_01',
      content: 'Evening wind at Malpe sea walk after a long week hits completely differently. If you are heading there tonight, grab a plate of hot corn and just watch the boats come in.',
      zoneId: 'udupi',
      audience: 'tulunadu',
      mood: 'vibe',
      authorAlias: 'MalpeTide21',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-42 * min),
      replies: [
        {
          id: 'rep_seed_01',
          authorAlias: 'KundapuraShell14',
          zoneId: 'kundapura',
          content: 'Nothing beats that orange sky near St. Mary’s side. Saving this vibe for Sunday!',
          createdAt: nowIso(-20 * min),
        },
      ],
      reactions: { felt: 7, wave: 5, chai: 2 },
    },
    {
      id: 'note_seed_02',
      content: 'Honest question for fellow Udupi people: which spot still makes the crispest masala dosa at 7 AM? Mitra Samaj is classic, but I want to hear your quiet neighborhood favorites too.',
      zoneId: 'udupi',
      audience: 'udupi',
      mood: 'question',
      authorAlias: 'CarStreetDosa09',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-3 * hr),
      replies: [],
      reactions: { chai: 9, felt: 3, laugh: 1 },
    },
    {
      id: 'note_seed_03',
      content: 'To whoever is stressed about exams near End Point — take a 15-minute walk before sunset and drink a cutting chai. You are doing better than you think.',
      zoneId: 'manipal',
      audience: 'tulunadu',
      mood: 'advice',
      authorAlias: 'SwarnaBreeze44',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-5 * hr),
      replies: [],
      reactions: { felt: 11, respect: 8 },
    },
    {
      id: 'note_seed_04',
      content: 'Just walked out of Pabba’s with a full Gadbad and zero regrets. Mangalore heat temporarily defeated.',
      zoneId: 'mangalore',
      audience: 'tulunadu',
      mood: 'chai',
      authorAlias: 'KudlaGadbad88',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-1 * hr),
      replies: [
        {
          id: 'rep_seed_02',
          authorAlias: 'SurathkalWave32',
          zoneId: 'surathkal',
          content: 'Try Tiramisu next time too, pure happiness in a glass.',
          createdAt: nowIso(-35 * min),
        },
      ],
      reactions: { chai: 12, laugh: 4, wave: 6 },
    },
    {
      id: 'note_seed_05',
      content: 'I moved away for work twice and both times the thing I missed most wasn’t even a big landmark — it was hearing people casually switch between Tulu, Kannada, and Konkani in the same sentence at a bus stop.',
      zoneId: 'mangalore',
      audience: 'tulunadu',
      mood: 'nostalgia',
      authorAlias: 'NetravatiCloud57',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-7 * hr),
      replies: [],
      reactions: { felt: 18, respect: 9, wave: 7 },
    },
    {
      id: 'note_seed_06',
      content: 'Unpopular opinion: driving past Maravanthe beach when the sun is low makes even a boring errand feel like a cinema scene.',
      zoneId: 'kundapura',
      audience: 'tulunadu',
      mood: 'vibe',
      authorAlias: 'KodiLantern63',
      verification: 'ip_verified',
      isPublic: false,
      allowPrivateChat: true,
      createdAt: nowIso(-2 * hr),
      replies: [],
      reactions: { felt: 8, wave: 9 },
    },
    {
      id: 'note_seed_07',
      content: 'Karkala mornings smell like wet laterite, jasmine, and strong filter coffee. If you’re reading this from your desk, hope your afternoon feels half as calm.',
      zoneId: 'karkala',
      audience: 'tulunadu',
      mood: 'nostalgia',
      authorAlias: 'KarkalaJasmine19',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-4 * hr),
      replies: [],
      reactions: { felt: 10, chai: 5 },
    },
    {
      id: 'note_seed_08',
      content: 'Secret confession: I still walk all the way to the lighthouse rocks at Kaup just to clear my head when my phone feels too loud.',
      zoneId: 'kaup',
      audience: 'udupi',
      mood: 'confession',
      authorAlias: 'PadubidriPebble27',
      verification: 'ip_verified',
      isPublic: false,
      allowPrivateChat: true,
      createdAt: nowIso(-6 * hr),
      replies: [],
      reactions: { felt: 6, wave: 4 },
    },
    {
      id: 'note_seed_09',
      content: 'Surathkal & Mulki folks — is the tide good for a quiet walk near Sasihithlu this weekend? Asking before I convince my sleepy friends.',
      zoneId: 'surathkal',
      audience: 'mangalore',
      mood: 'question',
      authorAlias: 'SasihithluKite51',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-95 * min),
      replies: [],
      reactions: { wave: 4, chai: 1 },
    },
    {
      id: 'note_seed_10',
      content: 'Kalladka KT tea on a rainy afternoon is officially a Tulunadu healing ritual. No arguments accepted.',
      zoneId: 'bantwal',
      audience: 'mangalore',
      mood: 'chai',
      authorAlias: 'BantwalMonsoon72',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: false,
      createdAt: nowIso(-8 * hr),
      replies: [],
      reactions: { chai: 14, laugh: 5, wave: 6 },
    },
    {
      id: 'note_seed_11',
      content: 'Sending good energy to everyone taking the late KSRTC bus up the ghat tonight. Put on your playlist, grab a window seat, stay safe.',
      zoneId: 'puttur',
      audience: 'tulunadu',
      mood: 'advice',
      authorAlias: 'PutturFirefly36',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-9 * hr),
      replies: [],
      reactions: { respect: 12, felt: 6 },
    },
    {
      id: 'note_seed_12',
      content: 'Sitting near Bekal fort breeze wondering if anyone in Udupi or Kudla actually sleeps before midnight, or if we’re all just thinking about snacks.',
      zoneId: 'kasaragod',
      audience: 'tulunadu',
      mood: 'meme',
      authorAlias: 'BekalCoconut90',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-55 * min),
      replies: [],
      reactions: { laugh: 13, chai: 4, wave: 5 },
    },
    {
      id: 'note_seed_13',
      content: 'Quiet note just for someone in Mangalore: if you’ve been putting off calling your parents or that one old friend, send them a quick voice note today.',
      zoneId: 'mangalore',
      audience: 'same_zone',
      mood: 'advice',
      authorAlias: 'PanamburSparrow12',
      verification: 'ip_verified',
      isPublic: false,
      allowPrivateChat: false,
      createdAt: nowIso(-11 * hr),
      replies: [],
      reactions: { felt: 9, respect: 7 },
    },
    {
      id: 'note_seed_14',
      content: 'Moodabidri fog on early mornings hits like a mini hill station nobody talks about. Appreciate our tiny green corners while they last.',
      zoneId: 'moodabidri',
      audience: 'tulunadu',
      mood: 'vibe',
      authorAlias: 'MoodabidriDrift64',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-13 * hr),
      replies: [],
      reactions: { felt: 7, wave: 4 },
    },
    {
      id: 'note_seed_15',
      content: 'Note for someone in Udupi town: you probably saw a golden sunset today and forgot to pause for 10 seconds. Do it tomorrow.',
      zoneId: 'udupi',
      audience: 'same_zone',
      mood: 'confession',
      authorAlias: 'KaravaliHarbour33',
      verification: 'ip_verified',
      isPublic: false,
      allowPrivateChat: true,
      createdAt: nowIso(-14 * hr),
      replies: [],
      reactions: { felt: 8 },
    },
    {
      id: 'note_seed_16',
      content: 'Cross-border Tulunadu love from Manjeshwar side! Best evening snack between Kasaragod and Mangalore — drop your picks.',
      zoneId: 'kasaragod',
      audience: 'kasaragod',
      mood: 'question',
      authorAlias: 'BekalChai48',
      verification: 'ip_verified',
      isPublic: true,
      allowPrivateChat: true,
      createdAt: nowIso(-3 * hr),
      replies: [],
      reactions: { chai: 6, wave: 3 },
    },
  ];

  return {
    meta: {
      salt: crypto.randomBytes(32).toString('hex'),
      createdAt: nowIso(),
    },
    sessions: {},
    notes: seedNotes.map((n, idx) => {
      const reactionTotal = Object.values(n.reactions || {}).reduce((sum, v) => sum + v, 0);
      const openedSeedCount = Math.max(reactionTotal + (n.replies?.length || 0) * 2, 4 + ((idx * 3) % 11));
      const openedBy = Array.from({ length: openedSeedCount }, (_, i) => `seed_reader_${idx}_${i}`);
      return {
        ...n,
        authorSessionId: 'seed',
        authorIpHash: 'seed',
        openedBy,
        reactionBySession: {},
        reports: [],
        hidden: false,
        deleted: false,
        isSeed: true,
        replies: n.replies.map((r) => ({
          ...r,
          authorSessionId: 'seed',
          reports: [],
          hidden: false,
        })),
      };
    }),
    chatMessages: {
      tulunadu: [
        {
          id: 'msg_seed_01',
          roomId: 'tulunadu',
          alias: 'MalpeTide21',
          zoneId: 'udupi',
          verification: 'ip_verified',
          text: 'Namaskara Tulunadu! Where are you tuning in from today?',
          createdAt: nowIso(-38 * min),
          sessionId: 'seed',
          reactions: { wave: 4, felt: 2 },
          reactionBySession: {},
          reports: [],
          hidden: false,
          replyTo: null,
        },
        {
          id: 'msg_seed_02',
          roomId: 'tulunadu',
          alias: 'KudlaGadbad88',
          zoneId: 'mangalore',
          verification: 'ip_verified',
          text: 'Mangalore side! Just survived the afternoon sun with iced lime soda.',
          createdAt: nowIso(-26 * min),
          sessionId: 'seed',
          reactions: { chai: 3 },
          reactionBySession: {},
          reports: [],
          hidden: false,
          replyTo: null,
        },
        {
          id: 'msg_seed_03',
          roomId: 'tulunadu',
          alias: 'BekalCoconut90',
          zoneId: 'kasaragod',
          verification: 'ip_verified',
          text: 'Checking in from Kasaragod — coastal breeze finally kicked in.',
          createdAt: nowIso(-12 * min),
          sessionId: 'seed',
          reactions: { felt: 2, wave: 2 },
          reactionBySession: {},
          reports: [],
          hidden: false,
          replyTo: null,
        },
      ],
      udupi: [
        {
          id: 'msg_seed_04',
          roomId: 'udupi',
          alias: 'CarStreetDosa09',
          zoneId: 'udupi',
          verification: 'ip_verified',
          text: 'Anyone headed to Malpe or Kaup this evening?',
          createdAt: nowIso(-24 * min),
          sessionId: 'seed',
          reactions: { wave: 2 },
          reactionBySession: {},
          reports: [],
          hidden: false,
          replyTo: null,
        },
      ],
      mangalore: [
        {
          id: 'msg_seed_05',
          roomId: 'mangalore',
          alias: 'PanamburSparrow12',
          zoneId: 'mangalore',
          verification: 'ip_verified',
          text: 'Goli baje + strong chai weather incoming or still blazing hot?',
          createdAt: nowIso(-18 * min),
          sessionId: 'seed',
          reactions: { chai: 4, laugh: 1 },
          reactionBySession: {},
          reports: [],
          hidden: false,
          replyTo: null,
        },
      ],
      kasaragod: [
        {
          id: 'msg_seed_06',
          roomId: 'kasaragod',
          alias: 'BekalChai48',
          zoneId: 'kasaragod',
          verification: 'ip_verified',
          text: 'Hello everyone on the southern coast! Quiet evening around Bekal.',
          createdAt: nowIso(-30 * min),
          sessionId: 'seed',
          reactions: { felt: 2 },
          reactionBySession: {},
          reports: [],
          hidden: false,
          replyTo: null,
        },
      ],
    },
    privateThreads: [],
  };
}

export class AppStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.dirPath = path.dirname(filePath);
    this.data = null;
    this.saveTimer = null;
    this.load();
  }

  load() {
    fs.mkdirSync(this.dirPath, { recursive: true });
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        this.data = JSON.parse(raw);
        this.ensureShape();
        return;
      } catch (err) {
        console.error('[store] Failed to parse existing DB, backing up and re-seeding:', err.message);
        const backupPath = `${this.filePath}.bak.${Date.now()}`;
        try {
          fs.copyFileSync(this.filePath, backupPath);
        } catch {
          // ignore
        }
      }
    }
    this.data = createInitialSeedData();
    this.flushSync();
  }

  ensureShape() {
    if (!this.data.meta?.salt) {
      this.data.meta = { salt: crypto.randomBytes(32).toString('hex'), createdAt: nowIso() };
    }
    if (!this.data.sessions) this.data.sessions = {};
    if (!Array.isArray(this.data.notes)) this.data.notes = [];
    if (!this.data.chatMessages) this.data.chatMessages = {};
    for (const roomId of CHAT_ROOM_IDS) {
      if (!Array.isArray(this.data.chatMessages[roomId])) this.data.chatMessages[roomId] = [];
    }
    if (!Array.isArray(this.data.privateThreads)) this.data.privateThreads = [];
  }

  scheduleSave() {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      try {
        this.flushSync();
      } catch (err) {
        console.error('[store] Failed to persist DB:', err.message);
      }
    }, 120);
  }

  flushSync() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  pruneSessionsIfNeeded() {
    const keys = Object.keys(this.data.sessions);
    if (keys.length <= MAX_SESSIONS) return;

    const protectedIds = new Set();
    for (const n of this.data.notes) {
      if (!n.deleted) protectedIds.add(n.authorSessionId);
    }
    for (const t of this.data.privateThreads) {
      protectedIds.add(t.authorSessionId);
      protectedIds.add(t.starterSessionId);
    }

    const removable = keys
      .filter((k) => !protectedIds.has(k))
      .sort((a, b) => Date.parse(this.data.sessions[a]?.lastSeenAt || 0) - Date.parse(this.data.sessions[b]?.lastSeenAt || 0));

    const excess = keys.length - MAX_SESSIONS;
    for (const k of removable.slice(0, excess)) {
      delete this.data.sessions[k];
    }
  }

  getSalt() {
    return this.data.meta.salt;
  }

  ensureSession(sessionId, fallbackAlias = null) {
    let s = sessionId && this.data.sessions[sessionId];
    if (!s) {
      const id = sessionId && /^ses_[a-f0-9]{16,32}$/.test(sessionId)
        ? sessionId
        : `ses_${crypto.randomBytes(12).toString('hex')}`;
      s = {
        id,
        alias: fallbackAlias || generateAlias(),
        zoneOverride: null,
        openedNoteIds: [],
        createdAt: nowIso(),
        lastSeenAt: nowIso(),
      };
      this.data.sessions[id] = s;
      this.pruneSessionsIfNeeded();
      this.scheduleSave();
      return s;
    }
    s.lastSeenAt = nowIso();
    return s;
  }

  updateSession(sessionId, patch) {
    const s = this.ensureSession(sessionId);
    if (typeof patch.alias === 'string' && patch.alias.trim()) {
      s.alias = patch.alias.trim().slice(0, 22);
    }
    if (patch.zoneOverride === null) {
      s.zoneOverride = null;
    } else if (typeof patch.zoneOverride === 'string' && ZONE_MAP.has(patch.zoneOverride)) {
      s.zoneOverride = patch.zoneOverride;
    }
    s.lastSeenAt = nowIso();
    this.scheduleSave();
    return s;
  }

  serializeNote(note, viewerSessionId, extra = {}) {
    const zone = ZONE_MAP.get(note.zoneId) || { id: note.zoneId, name: note.zoneId, group: 'tulunadu', color: '#0F5C6E' };
    const mood = MOOD_MAP.get(note.mood) || MOOD_MAP.get('vibe');
    const visibleReplies = (note.replies || []).filter((r) => !r.hidden);
    const myReactions = viewerSessionId ? (note.reactionBySession?.[viewerSessionId] || []) : [];

    return {
      id: note.id,
      content: note.content,
      zoneId: note.zoneId,
      zoneName: zone.name,
      zoneGroup: zone.group,
      zoneColor: zone.color,
      audience: note.audience,
      mood: mood.id,
      moodLabel: mood.label,
      moodEmoji: mood.emoji,
      authorAlias: note.authorAlias,
      verification: note.verification || 'manual',
      isPublic: Boolean(note.isPublic),
      allowPrivateChat: Boolean(note.allowPrivateChat),
      createdAt: note.createdAt,
      openedCount: (note.openedBy || []).length,
      reactions: { ...(note.reactions || {}) },
      myReactions,
      replyCount: visibleReplies.length,
      replies: extra.includeReplies
        ? visibleReplies.map((r) => ({
            id: r.id,
            authorAlias: r.authorAlias,
            zoneId: r.zoneId,
            zoneName: ZONE_MAP.get(r.zoneId)?.name || 'Tulunadu',
            content: r.content,
            createdAt: r.createdAt,
            isMine: viewerSessionId === r.authorSessionId,
          }))
        : undefined,
      isMine: viewerSessionId === note.authorSessionId,
      isSeed: Boolean(note.isSeed),
      matchReason: extra.matchReason || null,
      existingThreadId: extra.existingThreadId || null,
    };
  }

  isAudienceCompatible(note, viewerZoneId) {
    if (!note || note.audience === 'tulunadu') return true;
    if (!viewerZoneId) return true; // unassigned viewers can still drift across Tulunadu
    const viewerZone = ZONE_MAP.get(viewerZoneId);
    if (!viewerZone) return true;
    if (note.audience === 'same_zone') return note.zoneId === viewerZoneId;
    if (note.audience === 'udupi' || note.audience === 'mangalore' || note.audience === 'kasaragod') {
      return viewerZone.group === note.audience;
    }
    return true;
  }

  createNote({ session, ipHash, effectiveZone, content, audience, mood, isPublic, allowPrivateChat }) {
    const safeAudience = AUDIENCE_IDS.has(audience) ? audience : 'tulunadu';
    const safeMood = MOOD_MAP.has(mood) ? mood : 'vibe';
    const note = {
      id: makeId('note'),
      content,
      zoneId: effectiveZone.zoneId,
      audience: safeAudience,
      mood: safeMood,
      authorAlias: session.alias,
      authorSessionId: session.id,
      authorIpHash: ipHash,
      verification: effectiveZone.verification,
      isPublic: Boolean(isPublic),
      allowPrivateChat: Boolean(allowPrivateChat),
      createdAt: nowIso(),
      openedBy: [],
      reactions: {},
      reactionBySession: {},
      replies: [],
      reports: [],
      hidden: false,
      deleted: false,
      isSeed: false,
    };
    this.data.notes.unshift(note);
    this.scheduleSave();
    return this.serializeNote(note, session.id, { includeReplies: true });
  }

  catchNote({ session, ipHash, viewerZoneId, mode = 'smart', moodFilter = null, includeOpened = false }) {
    const viewerZone = viewerZoneId ? ZONE_MAP.get(viewerZoneId) : null;
    const openedSet = new Set(session.openedNoteIds || []);

    const baseCandidates = this.data.notes.filter((n) => {
      if (n.deleted || n.hidden) return false;
      if (n.authorSessionId === session.id) return false;
      if (moodFilter && moodFilter !== 'all' && n.mood !== moodFilter) return false;
      if (!this.isAudienceCompatible(n, viewerZoneId)) return false;
      if (!includeOpened && openedSet.has(n.id)) return false;
      return true;
    });

    if (baseCandidates.length === 0) {
      // Try relaxing "already opened" once so the user gets a helpful signal
      const alreadyOpenedPool = this.data.notes.filter((n) => {
        if (n.deleted || n.hidden) return false;
        if (n.authorSessionId === session.id) return false;
        if (moodFilter && moodFilter !== 'all' && n.mood !== moodFilter) return false;
        return this.isAudienceCompatible(n, viewerZoneId);
      });
      return {
        note: null,
        exhaustedUnread: alreadyOpenedPool.length > 0,
        totalAvailable: alreadyOpenedPool.length,
      };
    }

    // Score candidates according to catch mode & IP zone
    const scored = baseCandidates.map((n) => {
      const noteZone = ZONE_MAP.get(n.zoneId);
      const sameTown = Boolean(viewerZone && n.zoneId === viewerZone.id);
      const sameBelt = Boolean(viewerZone && noteZone && viewerZone.group === noteZone.group);
      const isFreshUserNote = !n.isSeed;
      const differentIp = n.authorIpHash !== ipHash;

      let matchScore = 0;
      let matchReason = 'Tulunadu Drift';

      if (mode === 'same_zone' && viewerZone) {
        if (sameTown) {
          matchScore += 100;
          matchReason = `Same town · ${viewerZone.name}`;
        } else if (sameBelt) {
          matchScore += 45;
          matchReason = `Nearby · ${noteZone?.name || 'Tulunadu'}`;
        } else {
          matchScore -= 500; // strongly exclude non-matching when strict same_zone
        }
      } else if (mode === 'udupi' || mode === 'mangalore' || mode === 'kasaragod') {
        if (noteZone?.group === mode) {
          matchScore += 80;
          matchReason = `${mode.charAt(0).toUpperCase() + mode.slice(1)} Belt`;
        } else {
          matchScore -= 500;
        }
      } else {
        // Smart IP-priority matching
        if (sameTown) {
          matchScore += 60;
          matchReason = `Matched to your town · ${viewerZone.name}`;
        } else if (sameBelt) {
          matchScore += 35;
          matchReason = `Same coastal belt · ${noteZone?.name || 'Tulunadu'}`;
        } else {
          matchScore += 20;
          matchReason = `Across Tulunadu · ${noteZone?.name || 'Tulunadu'}`;
        }
      }

      if (isFreshUserNote) matchScore += 22;
      if (differentIp) matchScore += 10;
      matchScore += Math.random() * 28; // organic variety

      return { note: n, score: matchScore, matchReason };
    });

    const filtered = mode === 'same_zone' || mode === 'udupi' || mode === 'mangalore' || mode === 'kasaragod'
      ? scored.filter((item) => item.score > -100)
      : scored;

    if (filtered.length === 0) {
      return { note: null, exhaustedUnread: false, totalAvailable: 0 };
    }

    filtered.sort((a, b) => b.score - a.score);
    const chosen = filtered[0];

    if (!openedSet.has(chosen.note.id)) {
      session.openedNoteIds = [chosen.note.id, ...(session.openedNoteIds || [])].slice(0, 300);
    }
    if (!chosen.note.openedBy.includes(session.id)) {
      chosen.note.openedBy.push(session.id);
    }
    this.scheduleSave();

    const existingThread = this.findPrivateThread(chosen.note.id, session.id);
    return {
      note: this.serializeNote(chosen.note, session.id, {
        includeReplies: true,
        matchReason: chosen.matchReason,
        existingThreadId: existingThread?.id || null,
      }),
      exhaustedUnread: false,
      remainingUnread: Math.max(0, filtered.length - 1),
    };
  }

  getNoteById(noteId, viewerSessionId, viewerSession = null) {
    const note = this.data.notes.find((n) => n.id === noteId && !n.deleted && !n.hidden);
    if (!note) return null;
    if (!note.isPublic && note.authorSessionId !== viewerSessionId) {
      const openedIds = viewerSession?.openedNoteIds || [];
      if (!openedIds.includes(note.id)) return null;
    }
    const existingThread = this.findPrivateThread(note.id, viewerSessionId);
    return this.serializeNote(note, viewerSessionId, {
      includeReplies: true,
      existingThreadId: existingThread?.id || null,
    });
  }

  reactToNote(noteId, sessionId, reactionId) {
    if (!REACTION_IDS.has(reactionId)) return null;
    const note = this.data.notes.find((n) => n.id === noteId && !n.deleted && !n.hidden);
    if (!note) return null;
    if (!note.reactionBySession) note.reactionBySession = {};
    if (!note.reactions) note.reactions = {};

    const userSet = new Set(note.reactionBySession[sessionId] || []);
    if (userSet.has(reactionId)) {
      userSet.delete(reactionId);
      note.reactions[reactionId] = Math.max(0, (note.reactions[reactionId] || 1) - 1);
      if (note.reactions[reactionId] === 0) delete note.reactions[reactionId];
    } else {
      userSet.add(reactionId);
      note.reactions[reactionId] = (note.reactions[reactionId] || 0) + 1;
    }
    note.reactionBySession[sessionId] = [...userSet];
    this.scheduleSave();
    return this.serializeNote(note, sessionId, { includeReplies: true });
  }

  addReplyToNote(noteId, session, zoneId, content) {
    const note = this.data.notes.find((n) => n.id === noteId && !n.deleted && !n.hidden);
    if (!note) return null;
    const reply = {
      id: makeId('rep'),
      authorAlias: session.alias,
      authorSessionId: session.id,
      zoneId: ZONE_MAP.has(zoneId) ? zoneId : 'udupi',
      content,
      createdAt: nowIso(),
      reports: [],
      hidden: false,
    };
    note.replies.push(reply);
    this.scheduleSave();
    return {
      note: this.serializeNote(note, session.id, { includeReplies: true }),
      reply: {
        id: reply.id,
        authorAlias: reply.authorAlias,
        zoneId: reply.zoneId,
        zoneName: ZONE_MAP.get(reply.zoneId)?.name || 'Tulunadu',
        content: reply.content,
        createdAt: reply.createdAt,
        isMine: true,
      },
      noteAuthorSessionId: note.authorSessionId,
    };
  }

  deleteNote(noteId, sessionId) {
    const note = this.data.notes.find((n) => n.id === noteId && !n.deleted);
    if (!note) return { ok: false, status: 404, error: 'Note not found.' };
    if (note.authorSessionId !== sessionId) {
      return { ok: false, status: 403, error: 'You can only delete your own notes.' };
    }
    note.deleted = true;
    this.scheduleSave();
    return { ok: true };
  }

  reportNote(noteId, reporterKey) {
    const note = this.data.notes.find((n) => n.id === noteId && !n.deleted);
    if (!note) return null;
    if (!Array.isArray(note.reports)) note.reports = [];
    if (!note.reports.includes(reporterKey)) {
      note.reports.push(reporterKey);
    }
    if (note.reports.length >= REPORT_HIDE_THRESHOLD) {
      note.hidden = true;
    }
    this.scheduleSave();
    return { reportCount: note.reports.length, hidden: Boolean(note.hidden) };
  }

  listPublicNotes({ viewerSessionId, group = 'all', mood = 'all', limit = 40 }) {
    const filtered = this.data.notes.filter((n) => {
      if (n.deleted || n.hidden || !n.isPublic) return false;
      if (group !== 'all') {
        const z = ZONE_MAP.get(n.zoneId);
        if (!z || (z.group !== group && z.id !== group)) return false;
      }
      if (mood !== 'all' && n.mood !== mood) return false;
      return true;
    });
    return filtered
      .slice(0, Math.min(limit, 80))
      .map((n) => this.serializeNote(n, viewerSessionId, { includeReplies: false }));
  }

  getInbox(session) {
    const myNotes = this.data.notes
      .filter((n) => !n.deleted && n.authorSessionId === session.id)
      .map((n) => this.serializeNote(n, session.id, { includeReplies: true }));

    const openedIds = session.openedNoteIds || [];
    const openedNotes = [];
    for (const id of openedIds.slice(0, 50)) {
      const note = this.data.notes.find((n) => n.id === id && !n.deleted && !n.hidden);
      if (note) {
        const existingThread = this.findPrivateThread(note.id, session.id);
        openedNotes.push(this.serializeNote(note, session.id, {
          includeReplies: true,
          existingThreadId: existingThread?.id || null,
        }));
      }
    }

    const privateThreads = this.listPrivateThreadsForSession(session.id);
    const totalUnreadChats = privateThreads.reduce((acc, t) => acc + t.unreadCount, 0);

    return {
      myNotes,
      openedNotes,
      privateThreads,
      totalUnreadChats,
    };
  }

  // Private 1-on-1 anonymous chats triggered from a Drift Note
  findPrivateThread(noteId, sessionId) {
    return this.data.privateThreads.find(
      (t) => t.noteId === noteId && (t.starterSessionId === sessionId || t.authorSessionId === sessionId),
    ) || null;
  }

  startOrGetPrivateThread({ noteId, starterSession, starterZoneId }) {
    const note = this.data.notes.find((n) => n.id === noteId && !n.deleted && !n.hidden);
    if (!note) return { error: 'Note not found.', status: 404 };
    if (!note.allowPrivateChat) return { error: 'The author kept direct chat turned off for this note.', status: 403 };
    if (note.authorSessionId === starterSession.id) {
      return { error: 'You cannot start a private chat with yourself.', status: 400 };
    }
    if (note.isSeed) {
      return { error: 'Starter coastal notes are read-only for 1-on-1 DMs — leave a public reply, or catch a live user note!', status: 400 };
    }

    let thread = this.findPrivateThread(note.id, starterSession.id);
    if (!thread) {
      thread = {
        id: makeId('dm'),
        noteId: note.id,
        noteSnippet: note.content.slice(0, 100),
        noteZoneId: note.zoneId,
        authorSessionId: note.authorSessionId,
        authorAlias: note.authorAlias,
        authorZoneId: note.zoneId,
        starterSessionId: starterSession.id,
        starterAlias: starterSession.alias,
        starterZoneId: starterZoneId || 'udupi',
        messages: [],
        lastReadBy: {
          [starterSession.id]: nowIso(),
          [note.authorSessionId]: null,
        },
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      this.data.privateThreads.unshift(thread);
      this.scheduleSave();
    }
    return { thread: this.serializeThread(thread, starterSession.id) };
  }

  serializeThread(thread, viewerSessionId) {
    const isAuthor = viewerSessionId === thread.authorSessionId;
    const partnerAlias = isAuthor ? thread.starterAlias : thread.authorAlias;
    const partnerZoneId = isAuthor ? thread.starterZoneId : thread.authorZoneId;
    const lastReadIso = thread.lastReadBy?.[viewerSessionId] || null;
    const lastReadTs = lastReadIso ? Date.parse(lastReadIso) : 0;

    const unreadCount = thread.messages.filter(
      (m) => m.senderSessionId !== viewerSessionId && Date.parse(m.createdAt) > lastReadTs,
    ).length;

    const lastMessage = thread.messages[thread.messages.length - 1] || null;

    return {
      id: thread.id,
      noteId: thread.noteId,
      noteSnippet: thread.noteSnippet,
      partnerAlias,
      partnerZoneId,
      partnerZoneName: ZONE_MAP.get(partnerZoneId)?.name || 'Tulunadu',
      role: isAuthor ? 'author' : 'reader',
      unreadCount,
      lastMessage: lastMessage
        ? {
            text: lastMessage.text,
            createdAt: lastMessage.createdAt,
            isMine: lastMessage.senderSessionId === viewerSessionId,
          }
        : null,
      messages: thread.messages.map((m) => ({
        id: m.id,
        senderAlias: m.senderAlias,
        text: m.text,
        createdAt: m.createdAt,
        isMine: m.senderSessionId === viewerSessionId,
      })),
      createdAt: thread.createdAt,
      updatedAt: thread.updatedAt,
    };
  }

  listPrivateThreadsForSession(sessionId) {
    return this.data.privateThreads
      .filter((t) => t.authorSessionId === sessionId || t.starterSessionId === sessionId)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      .map((t) => this.serializeThread(t, sessionId));
  }

  getPrivateThreadForSession(threadId, sessionId) {
    const thread = this.data.privateThreads.find((t) => t.id === threadId);
    if (!thread) return null;
    if (thread.authorSessionId !== sessionId && thread.starterSessionId !== sessionId) return null;
    thread.lastReadBy[sessionId] = nowIso();
    this.scheduleSave();
    return this.serializeThread(thread, sessionId);
  }

  sendPrivateMessage(threadId, session, text) {
    const thread = this.data.privateThreads.find((t) => t.id === threadId);
    if (!thread) return { error: 'Thread not found.', status: 404 };
    if (thread.authorSessionId !== session.id && thread.starterSessionId !== session.id) {
      return { error: 'Forbidden.', status: 403 };
    }
    const msg = {
      id: makeId('dmm'),
      senderSessionId: session.id,
      senderAlias: session.alias,
      text,
      createdAt: nowIso(),
    };
    thread.messages.push(msg);
    if (thread.messages.length > MAX_DM_MESSAGES) {
      thread.messages = thread.messages.slice(-MAX_DM_MESSAGES);
    }
    thread.updatedAt = msg.createdAt;
    thread.lastReadBy[session.id] = msg.createdAt;
    this.scheduleSave();

    const recipientSessionId = thread.authorSessionId === session.id
      ? thread.starterSessionId
      : thread.authorSessionId;

    return {
      thread: this.serializeThread(thread, session.id),
      recipientSessionId,
      recipientThread: this.serializeThread(thread, recipientSessionId),
      message: {
        id: msg.id,
        senderAlias: msg.senderAlias,
        text: msg.text,
        createdAt: msg.createdAt,
      },
    };
  }

  // Public live chat rooms
  serializeChatMessage(msg, viewerSessionId) {
    const zone = ZONE_MAP.get(msg.zoneId);
    return {
      id: msg.id,
      roomId: msg.roomId,
      alias: msg.alias,
      zoneId: msg.zoneId,
      zoneName: zone?.name || 'Tulunadu',
      zoneColor: zone?.color || '#0F5C6E',
      verification: msg.verification || 'manual',
      text: msg.text,
      createdAt: msg.createdAt,
      reactions: { ...(msg.reactions || {}) },
      myReactions: viewerSessionId ? (msg.reactionBySession?.[viewerSessionId] || []) : [],
      replyTo: msg.replyTo || null,
      isMine: viewerSessionId === msg.sessionId,
    };
  }

  getChatHistory(roomId, viewerSessionId) {
    if (!CHAT_ROOM_IDS.has(roomId)) return [];
    const list = (this.data.chatMessages[roomId] || []).filter((m) => !m.hidden);
    return list.slice(-MAX_HISTORY_CHAT).map((m) => this.serializeChatMessage(m, viewerSessionId));
  }

  addChatMessage({ roomId, session, zoneId, verification, text, replyToId = null }) {
    if (!CHAT_ROOM_IDS.has(roomId)) return null;
    if (!Array.isArray(this.data.chatMessages[roomId])) this.data.chatMessages[roomId] = [];

    let replyTo = null;
    if (replyToId) {
      const target = this.data.chatMessages[roomId].find((m) => m.id === replyToId && !m.hidden);
      if (target) {
        replyTo = {
          id: target.id,
          alias: target.alias,
          text: target.text.slice(0, 80),
        };
      }
    }

    const msg = {
      id: makeId('msg'),
      roomId,
      alias: session.alias,
      zoneId: ZONE_MAP.has(zoneId) ? zoneId : 'udupi',
      verification,
      text,
      createdAt: nowIso(),
      sessionId: session.id,
      reactions: {},
      reactionBySession: {},
      reports: [],
      hidden: false,
      replyTo,
    };

    this.data.chatMessages[roomId].push(msg);
    if (this.data.chatMessages[roomId].length > MAX_HISTORY_CHAT * 2) {
      this.data.chatMessages[roomId] = this.data.chatMessages[roomId].slice(-MAX_HISTORY_CHAT);
    }
    this.scheduleSave();
    return this.serializeChatMessage(msg, null);
  }

  reactToChatMessage(roomId, msgId, sessionId, reactionId) {
    if (!CHAT_ROOM_IDS.has(roomId) || !REACTION_IDS.has(reactionId)) return null;
    const msg = (this.data.chatMessages[roomId] || []).find((m) => m.id === msgId && !m.hidden);
    if (!msg) return null;
    if (!msg.reactionBySession) msg.reactionBySession = {};
    if (!msg.reactions) msg.reactions = {};

    const userSet = new Set(msg.reactionBySession[sessionId] || []);
    if (userSet.has(reactionId)) {
      userSet.delete(reactionId);
      msg.reactions[reactionId] = Math.max(0, (msg.reactions[reactionId] || 1) - 1);
      if (msg.reactions[reactionId] === 0) delete msg.reactions[reactionId];
    } else {
      userSet.add(reactionId);
      msg.reactions[reactionId] = (msg.reactions[reactionId] || 0) + 1;
    }
    msg.reactionBySession[sessionId] = [...userSet];
    this.scheduleSave();
    return this.serializeChatMessage(msg, sessionId);
  }

  reportChatMessage(roomId, msgId, reporterKey) {
    if (!CHAT_ROOM_IDS.has(roomId)) return null;
    const msg = (this.data.chatMessages[roomId] || []).find((m) => m.id === msgId);
    if (!msg) return null;
    if (!Array.isArray(msg.reports)) msg.reports = [];
    if (!msg.reports.includes(reporterKey)) msg.reports.push(reporterKey);
    if (msg.reports.length >= REPORT_HIDE_THRESHOLD) msg.hidden = true;
    this.scheduleSave();
    return { reportCount: msg.reports.length, hidden: Boolean(msg.hidden) };
  }

  getStats() {
    const activeNotes = this.data.notes.filter((n) => !n.deleted && !n.hidden);
    const byZone = {};
    const byGroup = { udupi: 0, mangalore: 0, kasaragod: 0 };
    const chatByRoom = {};
    for (const z of ZONES) byZone[z.id] = 0;
    for (const n of activeNotes) {
      byZone[n.zoneId] = (byZone[n.zoneId] || 0) + 1;
      const group = ZONE_MAP.get(n.zoneId)?.group;
      if (group && byGroup[group] !== undefined) byGroup[group] += 1;
    }
    let totalChatMessages = 0;
    for (const roomId of CHAT_ROOM_IDS) {
      const count = (this.data.chatMessages[roomId] || []).filter((m) => !m.hidden).length;
      chatByRoom[roomId] = count;
      totalChatMessages += count;
    }
    const totalReplies = activeNotes.reduce(
      (sum, n) => sum + (n.replies || []).filter((r) => !r.hidden).length,
      0,
    );
    const totalReactions = activeNotes.reduce(
      (sum, n) => sum + Object.values(n.reactions || {}).reduce((acc, v) => acc + v, 0),
      0,
    );
    const totalOpens = activeNotes.reduce(
      (sum, n) => sum + (n.openedBy || []).length,
      0,
    );
    const activeTowns = Object.values(byZone).filter((c) => c > 0).length;
    return {
      totalNotes: activeNotes.length,
      publicNotes: activeNotes.filter((n) => n.isPublic).length,
      totalReplies,
      totalChatMessages,
      totalReactions,
      totalOpens,
      activeTowns,
      chatByRoom,
      byZone,
      byGroup,
    };
  }
}
