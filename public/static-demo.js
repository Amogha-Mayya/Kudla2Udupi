// Browser-only static preview backend for GitHub Pages (zero server required).
// Only activated when hosted statically (e.g. *.github.io) or when /api/bootstrap is unreachable.

const STORAGE_KEY = 'kudla2udupi_pages_preview_v1';

const ZONES = [
  { id: 'udupi', name: 'Udupi', group: 'udupi', label: 'Udupi', subtitle: 'Malpe, Mitra Samaj, Car Street', color: '#0F5C6E' },
  { id: 'manipal', name: 'Manipal', group: 'udupi', label: 'Manipal', subtitle: 'End Point, Tiger Circle, MIT', color: '#1B6E82' },
  { id: 'kundapura', name: 'Kundapura', group: 'udupi', label: 'Kundapura', subtitle: 'Kodi Beach, Gangolli, Byndoor', color: '#216A73' },
  { id: 'karkala', name: 'Karkala', group: 'udupi', label: 'Karkala', subtitle: 'Bahubali, Hebri, Moodubelle', color: '#2F7D57' },
  { id: 'kaup', name: 'Kaup & Brahmavar', group: 'udupi', label: 'Kaup & Brahmavar', subtitle: 'Lighthouse, Padubidri, Kota', color: '#25706C' },
  { id: 'mangalore', name: 'Mangalore', group: 'mangalore', label: 'Mangalore (Kudla)', subtitle: 'Panambur, Hampankatta, Kadri', color: '#C85A32' },
  { id: 'surathkal', name: 'Surathkal & Mulki', group: 'mangalore', label: 'Surathkal & Mulki', subtitle: 'NITK Beach, Sasihithlu, Haleangady', color: '#B35E3A' },
  { id: 'bantwal', name: 'Bantwal & BC Road', group: 'mangalore', label: 'Bantwal & BC Road', subtitle: 'Vittal, Mani, Kalladka', color: '#A6542E' },
  { id: 'puttur', name: 'Puttur & Sullia', group: 'mangalore', label: 'Puttur & Sullia', subtitle: 'Uppinangady, Beltangady, Subrahmanya', color: '#8F4D2F' },
  { id: 'moodabidri', name: 'Moodabidri', group: 'mangalore', label: 'Moodabidri', subtitle: 'Thousand Pillar, Belvai, Alvas', color: '#6A6A3A' },
  { id: 'kasaragod', name: 'Kasaragod', group: 'kasaragod', label: 'Kasaragod', subtitle: 'Bekal Fort, Manjeshwar, Kumbla', color: '#7D4E57' },
];
const ZONE_MAP = new Map(ZONES.map((z) => [z.id, z]));

const AUDIENCES = [
  { id: 'tulunadu', label: 'All Tulunadu', description: 'Anyone across Udupi, Mangalore & Kasaragod' },
  { id: 'same_zone', label: 'My Town Only', description: 'Only people in your exact zone' },
  { id: 'udupi', label: 'Udupi Belt', description: 'Udupi, Manipal, Kundapura, Karkala & Kaup' },
  { id: 'mangalore', label: 'Mangalore Belt', description: 'Mangalore, Surathkal, Bantwal, Puttur & Moodabidri' },
  { id: 'kasaragod', label: 'Kasaragod', description: 'Kasaragod, Manjeshwar & border belt' },
];

const CHAT_ROOMS = [
  { id: 'tulunadu', name: '#tulunadu', title: 'Kudla2Udupi Lounge', description: 'One shared coastal table for Udupi, Mangalore & Kasaragod' },
  { id: 'udupi', name: '#udupi', title: 'Udupi & Manipal', description: 'Dosa debates, Malpe sunsets, Kundapura & Karkala talk' },
  { id: 'mangalore', name: '#mangalore', title: 'Mangalore (Kudla)', description: 'Gadbad runs, Panambur breeze, Surathkal, Bantwal & Puttur' },
  { id: 'kasaragod', name: '#kasaragod', title: 'Kasaragod', description: 'Bekal evenings, Manjeshwar trains & border Tulunadu' },
];

const MOODS = [
  { id: 'vibe', label: 'Coastal Vibe', emoji: '🌊' },
  { id: 'chai', label: 'Chai & Food', emoji: '☕' },
  { id: 'confession', label: 'Unsaid Thought', emoji: '💌' },
  { id: 'nostalgia', label: 'Nostalgia', emoji: '🌧️' },
  { id: 'question', label: 'Ask Locals', emoji: '🧭' },
  { id: 'advice', label: 'Kind Words', emoji: '🌿' },
  { id: 'meme', label: 'Light & Funny', emoji: '😂' },
];
const MOOD_MAP = new Map(MOODS.map((m) => [m.id, m]));

const REACTIONS = [
  { id: 'felt', emoji: '❤️', label: 'Felt this' },
  { id: 'chai', emoji: '☕', label: 'Chai vibe' },
  { id: 'wave', emoji: '🌊', label: 'Relatable' },
  { id: 'laugh', emoji: '😂', label: 'Haha' },
  { id: 'respect', emoji: '🙏', label: 'Respect' },
];

const NOTE_PROMPTS = [
  { label: 'Best evening snack?', mood: 'chai', text: 'Hot take request: where do you still get the best goli baje and filter coffee along NH-66?' },
  { label: 'Weekend sunset spot', mood: 'vibe', text: 'Drop a quiet beach or hilltop between Mangalore and Kundapura that hasn’t gotten overcrowded yet.' },
  { label: 'Note to a stranger', mood: 'advice', text: 'To whoever is quietly having a tough week right now — take an evening walk, grab chai, and breathe. Better days are rolling in like the tide.' },
  { label: 'Only locals get this', mood: 'meme', text: 'You know you’re from Kudla2Udupi when "just 5 minutes away" depends entirely on whether the bridge traffic moved.' },
];

const CHAT_ICEBREAKERS = {
  tulunadu: [
    'Malpe beach or Panambur beach for sunset?',
    'Mitra Samaj dosa vs Pabba’s Gadbad — pick one for today!',
    'Best rainy evening snack in all of Tulunadu?',
  ],
  udupi: [
    'Which spot in Udupi/Manipal still hits hardest for 7 AM breakfast?',
    'Anyone heading to Kaup lighthouse or End Point tonight?',
  ],
  mangalore: [
    'Gadbad, Tiramisu, or Dilkhush — settle it once and for all.',
    'Best late-evening hangout around Kadri, Bejai, or Surathkal?',
  ],
  kasaragod: [
    'Best evening snack stop between Manjeshwar and Bekal?',
    'Anyone catching the coastal train up to Kudla this week?',
  ],
};

const ALIAS_PREFIXES = ['Malpe', 'Kudla', 'Udupi', 'Panambur', 'Bekal', 'Kaup', 'Kodi', 'Manipal', 'Karavali', 'Swarna', 'Padubidri', 'Surathkal', 'Karkala', 'Puttur', 'Kundapura'];
const ALIAS_NOUNS = ['Breeze', 'Wave', 'Chai', 'Lantern', 'Gadbad', 'Monsoon', 'Shell', 'Dosa', 'Sunset', 'Tide', 'Cloud', 'Pebble', 'Jasmine', 'Drift', 'Kite'];

function genAlias() {
  return `${ALIAS_PREFIXES[Math.floor(Math.random() * ALIAS_PREFIXES.length)]}${ALIAS_NOUNS[Math.floor(Math.random() * ALIAS_NOUNS.length)]}${Math.floor(10 + Math.random() * 89)}`;
}

function makeId(prefix) {
  return `${prefix}_${Math.random().toString(16).slice(2, 10)}${Date.now().toString(16).slice(-4)}`;
}

function isoAgo(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

function createSeedDb() {
  const rawNotes = [
    ['note_seed_01', 'Evening wind at Malpe sea walk after a long week hits completely differently. Grab hot corn and watch the boats come in.', 'udupi', 'tulunadu', 'vibe', 'MalpeTide21', true, 42, { felt: 7, wave: 5, chai: 2 }, 19, [{ id: 'rep_s1', authorAlias: 'KundapuraShell14', zoneId: 'kundapura', content: 'Nothing beats that orange sky near St. Mary’s side!', createdAt: isoAgo(20) }]],
    ['note_seed_02', 'Honest question for fellow Udupi people: which spot still makes the crispest masala dosa at 7 AM? Mitra Samaj is classic, drop your quiet favorites too.', 'udupi', 'udupi', 'question', 'CarStreetDosa09', true, 180, { chai: 9, felt: 3, laugh: 1 }, 16, []],
    ['note_seed_03', 'To whoever is stressed about exams near End Point — take a 15-minute walk before sunset and grab a cutting chai. You are doing better than you think.', 'manipal', 'tulunadu', 'advice', 'SwarnaBreeze44', true, 300, { felt: 11, respect: 8 }, 22, []],
    ['note_seed_04', 'Just walked out of Pabba’s with a full Gadbad and zero regrets. Mangalore heat temporarily defeated.', 'mangalore', 'tulunadu', 'chai', 'KudlaGadbad88', true, 60, { chai: 12, laugh: 4, wave: 6 }, 25, [{ id: 'rep_s2', authorAlias: 'SurathkalWave32', zoneId: 'surathkal', content: 'Try Tiramisu next time too, pure happiness in a glass.', createdAt: isoAgo(35) }]],
    ['note_seed_05', 'The thing I missed most after moving away was hearing people casually switch between Tulu, Kannada, and Konkani in one sentence at a bus stop.', 'mangalore', 'tulunadu', 'nostalgia', 'NetravatiCloud57', true, 420, { felt: 18, respect: 9, wave: 7 }, 34, []],
    ['note_seed_06', 'Unpopular opinion: driving past Maravanthe beach when the sun is low makes even a boring errand feel like a cinema scene.', 'kundapura', 'tulunadu', 'vibe', 'KodiLantern63', false, 120, { felt: 8, wave: 9 }, 17, []],
    ['note_seed_07', 'Karkala mornings smell like wet laterite, jasmine, and strong filter coffee. Hope your afternoon feels half as calm.', 'karkala', 'tulunadu', 'nostalgia', 'KarkalaJasmine19', true, 240, { felt: 10, chai: 5 }, 18, []],
    ['note_seed_08', 'Secret confession: I still walk all the way to the lighthouse rocks at Kaup just to clear my head when my phone feels too loud.', 'kaup', 'udupi', 'confession', 'PadubidriPebble27', false, 360, { felt: 6, wave: 4 }, 14, []],
    ['note_seed_09', 'Surathkal & Mulki folks — is the tide good for a quiet walk near Sasihithlu this weekend?', 'surathkal', 'mangalore', 'question', 'SasihithluKite51', true, 95, { wave: 4, chai: 1 }, 11, []],
    ['note_seed_10', 'Kalladka KT tea on a rainy afternoon is officially a Tulunadu healing ritual. No arguments accepted.', 'bantwal', 'mangalore', 'chai', 'BantwalMonsoon72', true, 480, { chai: 14, laugh: 5, wave: 6 }, 26, []],
    ['note_seed_11', 'Sending good energy to everyone taking the late KSRTC bus up the ghat tonight. Window seat on, stay safe.', 'puttur', 'tulunadu', 'advice', 'PutturFirefly36', true, 540, { respect: 12, felt: 6 }, 20, []],
    ['note_seed_12', 'Sitting near Bekal fort breeze wondering if anyone in Udupi or Kudla actually sleeps before midnight, or if we are all just thinking about snacks.', 'kasaragod', 'tulunadu', 'meme', 'BekalCoconut90', true, 55, { laugh: 13, chai: 4, wave: 5 }, 22, []],
    ['note_seed_13', 'Quiet note for someone in Mangalore: if you have been putting off calling your parents or that one old friend, send them a quick voice note today.', 'mangalore', 'same_zone', 'advice', 'PanamburSparrow12', false, 660, { felt: 9, respect: 7 }, 16, []],
    ['note_seed_14', 'Moodabidri fog on early mornings hits like a mini hill station nobody talks about.', 'moodabidri', 'tulunadu', 'vibe', 'MoodabidriDrift64', true, 780, { felt: 7, wave: 4 }, 13, []],
    ['note_seed_15', 'Note for someone in Udupi town: pause for 10 seconds at sunset tomorrow.', 'udupi', 'same_zone', 'confession', 'KaravaliHarbour33', false, 840, { felt: 8 }, 12, []],
    ['note_seed_16', 'Cross-border Tulunadu love from Manjeshwar side! Best evening snack between Kasaragod and Mangalore — drop your picks.', 'kasaragod', 'kasaragod', 'question', 'BekalChai48', true, 180, { chai: 6, wave: 3 }, 14, []],
  ];

  return {
    session: { id: makeId('ses'), alias: genAlias(), zoneOverride: null, openedNoteIds: [] },
    notes: rawNotes.map(([id, content, zoneId, audience, mood, authorAlias, isPublic, minsAgo, reactions, openedCount, replies]) => ({
      id,
      content,
      zoneId,
      audience,
      mood,
      authorAlias,
      verification: 'ip_verified',
      isPublic,
      allowPrivateChat: true,
      createdAt: isoAgo(minsAgo),
      reactions,
      myReactions: [],
      openedCount,
      replies: replies.map((r) => ({ ...r, isMine: false })),
      isMine: false,
      isSeed: true,
      deleted: false,
    })),
    chatMessages: {
      tulunadu: [
        { id: 'msg_s1', roomId: 'tulunadu', alias: 'MalpeTide21', zoneId: 'udupi', text: 'Namaskara Tulunadu! Where are you tuning in from today?', createdAt: isoAgo(38), reactions: { wave: 4, felt: 2 }, myReactions: [], replyTo: null, isMine: false },
        { id: 'msg_s2', roomId: 'tulunadu', alias: 'KudlaGadbad88', zoneId: 'mangalore', text: 'Mangalore side! Just survived the afternoon sun with iced lime soda.', createdAt: isoAgo(26), reactions: { chai: 3 }, myReactions: [], replyTo: null, isMine: false },
        { id: 'msg_s3', roomId: 'tulunadu', alias: 'BekalCoconut90', zoneId: 'kasaragod', text: 'Checking in from Kasaragod — coastal breeze finally kicked in.', createdAt: isoAgo(12), reactions: { felt: 2, wave: 2 }, myReactions: [], replyTo: null, isMine: false },
      ],
      udupi: [
        { id: 'msg_s4', roomId: 'udupi', alias: 'CarStreetDosa09', zoneId: 'udupi', text: 'Anyone headed to Malpe or Kaup this evening?', createdAt: isoAgo(24), reactions: { wave: 2 }, myReactions: [], replyTo: null, isMine: false },
      ],
      mangalore: [
        { id: 'msg_s5', roomId: 'mangalore', alias: 'PanamburSparrow12', zoneId: 'mangalore', text: 'Goli baje + strong chai weather incoming or still blazing hot?', createdAt: isoAgo(18), reactions: { chai: 4, laugh: 1 }, myReactions: [], replyTo: null, isMine: false },
      ],
      kasaragod: [
        { id: 'msg_s6', roomId: 'kasaragod', alias: 'BekalChai48', zoneId: 'kasaragod', text: 'Hello everyone on the southern coast! Quiet evening around Bekal.', createdAt: isoAgo(30), reactions: { felt: 2 }, myReactions: [], replyTo: null, isMine: false },
      ],
    },
  };
}

function loadDb() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const db = createSeedDb();
  saveDb(db);
  return db;
}

function saveDb(db) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

function mapCityToZone(city = '', region = '') {
  const h = `${city} ${region}`.toLowerCase();
  if (/manipal/.test(h)) return 'manipal';
  if (/kundapura|kundapur|byndoor|gangolli|koteshwar/.test(h)) return 'kundapura';
  if (/karkala|karkal|hebri/.test(h)) return 'karkala';
  if (/\b(?:kaup|kapu|padubidri|shirva|kota)\b/.test(h)) return 'kaup';
  if (/udupi|malpe/.test(h)) return 'udupi';
  if (/surathkal|mulki|haleangady|sasihithlu/.test(h)) return 'surathkal';
  if (/bantwal|bc road|vittal|kalladka|\bmani\b/.test(h)) return 'bantwal';
  if (/puttur|sullia|belthangady|beltangady|uppinangady/.test(h)) return 'puttur';
  if (/moodabidri|moodbidri|mudbidri/.test(h)) return 'moodabidri';
  if (/mangalore|mangaluru|ullal|panambur|kadri/.test(h)) return 'mangalore';
  if (/kasaragod|kasargod|bekal|manjeshwar|kumbla/.test(h)) return 'kasaragod';
  return null;
}

let cachedGeo = null;

async function detectClientGeo(session) {
  if (!cachedGeo) {
    cachedGeo = {
      isLocal: false,
      detectedCity: 'GitHub Pages Browser',
      detectedRegion: '',
      detectedCountry: '',
      detectedZoneId: null,
      inTulunadu: false,
      source: 'pages_preview',
      ipHint: 'not stored',
    };
    if (typeof fetch === 'function') {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2200);
        try {
          const r = await fetch('https://ipwho.is/', { signal: controller.signal });
          if (r.ok) {
            const data = await r.json();
            if (data && data.success !== false) {
              const zoneId = mapCityToZone(data.city, data.region);
              cachedGeo = {
                isLocal: false,
                detectedCity: data.city || data.region || 'Unknown city',
                detectedRegion: data.region || '',
                detectedCountry: data.country_code || '',
                detectedZoneId: zoneId,
                inTulunadu: Boolean(zoneId),
                source: 'ipwho.is',
                ipHint: 'not stored',
              };
            }
          }
        } finally {
          clearTimeout(timer);
        }
      } catch {
        // offline/blocked fallback
      }
    }
  }
  const effectiveId = session.zoneOverride || cachedGeo.detectedZoneId;
  const effectiveZone = effectiveId ? ZONE_MAP.get(effectiveId) : null;
  return {
    ...cachedGeo,
    effectiveZoneId: effectiveZone?.id || null,
    effectiveZoneName: effectiveZone?.name || null,
    effectiveZoneGroup: effectiveZone?.group || null,
    verification: effectiveZone
      ? (cachedGeo.detectedZoneId === effectiveZone.id ? 'ip_verified' : 'manual')
      : 'unassigned',
  };
}

function serializeNote(note, extra = {}) {
  const z = ZONE_MAP.get(note.zoneId) || ZONES[0];
  const m = MOOD_MAP.get(note.mood) || MOODS[0];
  return {
    ...note,
    zoneName: z.name,
    zoneGroup: z.group,
    zoneColor: z.color,
    moodLabel: m.label,
    moodEmoji: m.emoji,
    replyCount: (note.replies || []).length,
    replies: (note.replies || []).map((r) => ({
      ...r,
      zoneName: ZONE_MAP.get(r.zoneId)?.name || 'Tulunadu',
    })),
    matchReason: extra.matchReason || null,
    existingThreadId: null,
  };
}

function serializeChat(msg) {
  const z = ZONE_MAP.get(msg.zoneId) || ZONES[0];
  return { ...msg, zoneName: z.name, zoneColor: z.color };
}

function computeStats(db) {
  const active = db.notes.filter((n) => !n.deleted);
  const byZone = {};
  const byGroup = { udupi: 0, mangalore: 0, kasaragod: 0 };
  const chatByRoom = {};
  for (const z of ZONES) byZone[z.id] = 0;
  for (const n of active) {
    byZone[n.zoneId] = (byZone[n.zoneId] || 0) + 1;
    const g = ZONE_MAP.get(n.zoneId)?.group;
    if (g) byGroup[g] += 1;
  }
  let totalChatMessages = 0;
  for (const r of CHAT_ROOMS) {
    const c = (db.chatMessages[r.id] || []).length;
    chatByRoom[r.id] = c;
    totalChatMessages += c;
  }
  return {
    totalNotes: active.length,
    publicNotes: active.filter((n) => n.isPublic).length,
    totalReplies: active.reduce((s, n) => s + (n.replies || []).length, 0),
    totalChatMessages,
    totalReactions: active.reduce((s, n) => s + Object.values(n.reactions || {}).reduce((a, b) => a + b, 0), 0),
    totalOpens: active.reduce((s, n) => s + (n.openedCount || 0), 0),
    activeTowns: Object.values(byZone).filter((c) => c > 0).length,
    chatByRoom,
    byZone,
    byGroup,
  };
}

function isAudienceOk(note, viewerZoneId) {
  if (!note.audience || note.audience === 'tulunadu' || !viewerZoneId) return true;
  if (note.audience === 'same_zone') return note.zoneId === viewerZoneId;
  return ZONE_MAP.get(viewerZoneId)?.group === note.audience;
}

export const staticApi = {
  async bootstrap() {
    const db = loadDb();
    const geo = await detectClientGeo(db.session);
    return {
      isDemo: true,
      session: { id: db.session.id, alias: db.session.alias, zoneOverride: db.session.zoneOverride },
      geo,
      stats: computeStats(db),
      highlights: db.notes.filter((n) => !n.deleted && n.isPublic).slice(0, 3).map((n) => serializeNote(n)),
      presence: { onlineTotal: 1, byRoom: { tulunadu: 1, udupi: 0, mangalore: 0, kasaragod: 0 } },
      unreadChats: 0,
      config: {
        appName: 'Kudla2Udupi',
        appTagline: 'Mangalore2Udupi • Kasaragod • Tulunadu',
        zones: ZONES,
        audiences: AUDIENCES,
        moods: MOODS,
        reactions: REACTIONS,
        chatRooms: CHAT_ROOMS,
        notePrompts: NOTE_PROMPTS,
        chatIcebreakers: CHAT_ICEBREAKERS,
        limits: { note: 500, reply: 300, chat: 360 },
      },
    };
  },

  async updateSession(body = {}) {
    const db = loadDb();
    if (body.shuffleAlias) db.session.alias = genAlias();
    if (body.zoneOverride === null || body.zoneOverride === '') db.session.zoneOverride = null;
    else if (body.zoneOverride && ZONE_MAP.has(body.zoneOverride)) db.session.zoneOverride = body.zoneOverride;
    saveDb(db);
    return {
      session: { id: db.session.id, alias: db.session.alias, zoneOverride: db.session.zoneOverride },
      geo: await detectClientGeo(db.session),
    };
  },

  async catchNote({ mode = 'smart', mood = 'all', includeOpened = false } = {}) {
    const db = loadDb();
    const geo = await detectClientGeo(db.session);
    const viewerZoneId = geo.effectiveZoneId;
    const openedSet = new Set(db.session.openedNoteIds || []);

    const pool = db.notes.filter((n) => {
      if (n.deleted || n.isMine) return false;
      if (mood !== 'all' && n.mood !== mood) return false;
      if (!isAudienceOk(n, viewerZoneId)) return false;
      if (!includeOpened && openedSet.has(n.id)) return false;
      return true;
    });

    if (pool.length === 0) {
      const any = db.notes.some((n) => !n.deleted && !n.isMine && (mood === 'all' || n.mood === mood) && isAudienceOk(n, viewerZoneId));
      return { note: null, exhaustedUnread: any, totalAvailable: 0 };
    }

    const scored = pool.map((n) => {
      const z = ZONE_MAP.get(n.zoneId);
      const vz = viewerZoneId ? ZONE_MAP.get(viewerZoneId) : null;
      let score = Math.random() * 25;
      let matchReason = 'Tulunadu Preview';
      if (mode === 'same_zone' && vz) {
        score += n.zoneId === vz.id ? 100 : (z?.group === vz.group ? 40 : -500);
        matchReason = n.zoneId === vz.id ? `Same town · ${vz.name}` : `Nearby · ${z?.name || 'Tulunadu'}`;
      } else if (mode === 'udupi' || mode === 'mangalore' || mode === 'kasaragod') {
        score += z?.group === mode ? 80 : -500;
        matchReason = `${mode.charAt(0).toUpperCase() + mode.slice(1)} Belt`;
      } else if (vz) {
        if (n.zoneId === vz.id) { score += 60; matchReason = `Matched to your town · ${vz.name}`; }
        else if (z?.group === vz.group) { score += 35; matchReason = `Same coastal belt · ${z?.name}`; }
        else { score += 15; matchReason = `Across Tulunadu · ${z?.name}`; }
      }
      return { note: n, score, matchReason };
    }).filter((x) => x.score > -100).sort((a, b) => b.score - a.score);

    if (scored.length === 0) return { note: null, exhaustedUnread: false, totalAvailable: 0 };
    const chosen = scored[0];
    if (!openedSet.has(chosen.note.id)) {
      db.session.openedNoteIds = [chosen.note.id, ...db.session.openedNoteIds];
      chosen.note.openedCount = (chosen.note.openedCount || 0) + 1;
      saveDb(db);
    }
    return { note: serializeNote(chosen.note, { matchReason: chosen.matchReason }), exhaustedUnread: false };
  },

  async getPublicNotes({ group = 'all', mood = 'all' } = {}) {
    const db = loadDb();
    const notes = db.notes.filter((n) => {
      if (n.deleted || !n.isPublic) return false;
      if (group !== 'all' && ZONE_MAP.get(n.zoneId)?.group !== group) return false;
      if (mood !== 'all' && n.mood !== mood) return false;
      return true;
    }).map((n) => serializeNote(n));
    return { notes, stats: computeStats(db) };
  },

  async getInbox() {
    const db = loadDb();
    const myNotes = db.notes.filter((n) => !n.deleted && n.isMine).map((n) => serializeNote(n));
    const openedNotes = db.session.openedNoteIds
      .map((id) => db.notes.find((n) => n.id === id && !n.deleted))
      .filter(Boolean)
      .map((n) => serializeNote(n));
    return { myNotes, openedNotes, privateThreads: [], totalUnreadChats: 0 };
  },

  async getNote(id) {
    const db = loadDb();
    const note = db.notes.find((n) => n.id === id && !n.deleted);
    if (!note) throw new Error('Note not found.');
    return { note: serializeNote(note) };
  },

  async createNote(body) {
    const db = loadDb();
    const geo = await detectClientGeo(db.session);
    if (!geo.effectiveZoneId) throw new Error('Pick your Tulunadu town first.');
    const text = String(body.content || '').trim().slice(0, 500);
    if (text.length < 2) throw new Error('Write at least a couple of characters.');
    const note = {
      id: makeId('note'),
      content: text,
      zoneId: geo.effectiveZoneId,
      audience: body.audience || 'tulunadu',
      mood: body.mood || 'vibe',
      authorAlias: db.session.alias,
      verification: geo.verification,
      isPublic: body.isPublic !== false,
      allowPrivateChat: body.allowPrivateChat !== false,
      createdAt: new Date().toISOString(),
      reactions: {},
      myReactions: [],
      openedCount: 0,
      replies: [],
      isMine: true,
      isSeed: false,
      deleted: false,
    };
    db.notes.unshift(note);
    saveDb(db);
    return { note: serializeNote(note), stats: computeStats(db) };
  },

  async deleteNote(id) {
    const db = loadDb();
    const note = db.notes.find((n) => n.id === id && n.isMine);
    if (!note) throw new Error('Note not found.');
    note.deleted = true;
    saveDb(db);
    return { ok: true, stats: computeStats(db) };
  },

  async reactNote(id, reaction) {
    const db = loadDb();
    const note = db.notes.find((n) => n.id === id && !n.deleted);
    if (!note) throw new Error('Note not found.');
    const set = new Set(note.myReactions || []);
    if (set.has(reaction)) {
      set.delete(reaction);
      note.reactions[reaction] = Math.max(0, (note.reactions[reaction] || 1) - 1);
      if (note.reactions[reaction] === 0) delete note.reactions[reaction];
    } else {
      set.add(reaction);
      note.reactions[reaction] = (note.reactions[reaction] || 0) + 1;
    }
    note.myReactions = [...set];
    saveDb(db);
    return { note: serializeNote(note), stats: computeStats(db) };
  },

  async replyNote(id, content) {
    const db = loadDb();
    const geo = await detectClientGeo(db.session);
    const note = db.notes.find((n) => n.id === id && !n.deleted);
    if (!note) throw new Error('Note not found.');
    const reply = {
      id: makeId('rep'),
      authorAlias: db.session.alias,
      zoneId: geo.effectiveZoneId || 'udupi',
      content: String(content || '').trim().slice(0, 300),
      createdAt: new Date().toISOString(),
      isMine: true,
    };
    note.replies.push(reply);
    saveDb(db);
    return { note: serializeNote(note), reply, stats: computeStats(db) };
  },

  async reportNote() {
    return { ok: true, hidden: false };
  },

  async startPrivateChat() {
    throw new Error('Live 1-on-1 cross-user DMs require running the Node.js server (npm start or Render deploy).');
  },

  async getThread() {
    throw new Error('Live 1-on-1 DMs require the Node.js backend.');
  },

  async sendThreadMessage() {
    throw new Error('Live 1-on-1 DMs require the Node.js backend.');
  },

  async getChatHistory(roomId) {
    const db = loadDb();
    return {
      roomId,
      messages: (db.chatMessages[roomId] || []).map(serializeChat),
      presence: { onlineTotal: 1, byRoom: { tulunadu: roomId === 'tulunadu' ? 1 : 0, udupi: roomId === 'udupi' ? 1 : 0, mangalore: roomId === 'mangalore' ? 1 : 0, kasaragod: roomId === 'kasaragod' ? 1 : 0 } },
    };
  },

  async sendChatMessage(roomId, body) {
    const db = loadDb();
    const geo = await detectClientGeo(db.session);
    const list = db.chatMessages[roomId] || (db.chatMessages[roomId] = []);
    let replyTo = null;
    if (body.replyToId) {
      const t = list.find((m) => m.id === body.replyToId);
      if (t) replyTo = { id: t.id, alias: t.alias, text: t.text.slice(0, 80) };
    }
    const msg = {
      id: makeId('msg'),
      roomId,
      alias: db.session.alias,
      zoneId: geo.effectiveZoneId || 'udupi',
      text: String(body.text || '').trim().slice(0, 360),
      createdAt: new Date().toISOString(),
      reactions: {},
      myReactions: [],
      replyTo,
      isMine: true,
    };
    list.push(msg);
    saveDb(db);
    return { message: serializeChat(msg) };
  },

  async reactChatMessage(roomId, msgId, reaction) {
    const db = loadDb();
    const msg = (db.chatMessages[roomId] || []).find((m) => m.id === msgId);
    if (!msg) throw new Error('Message not found.');
    const set = new Set(msg.myReactions || []);
    if (set.has(reaction)) {
      set.delete(reaction);
      msg.reactions[reaction] = Math.max(0, (msg.reactions[reaction] || 1) - 1);
      if (msg.reactions[reaction] === 0) delete msg.reactions[reaction];
    } else {
      set.add(reaction);
      msg.reactions[reaction] = (msg.reactions[reaction] || 0) + 1;
    }
    msg.myReactions = [...set];
    saveDb(db);
    return { reactions: { ...msg.reactions }, myReactions: [...set] };
  },

  async reportChatMessage() {
    return { ok: true, hidden: false };
  },

  async switchStreamRoom() {
    return { ok: true };
  },
};
