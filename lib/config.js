export const APP_NAME = 'Kudla2Udupi';
export const APP_TAGLINE = 'Mangalore2Udupi • Kasaragod • Tulunadu';
export const SESSION_COOKIE_NAME = 'kudla2udupi_sid';

export const PORT = Number(process.env.PORT) || 3000;
export const HOST = process.env.HOST || '0.0.0.0';
export const TRUST_PROXY = process.env.TRUST_PROXY !== '0';
export const ENABLE_EXTERNAL_GEO = process.env.DISABLE_EXTERNAL_GEO !== '1';
export const GEO_TIMEOUT_MS = Number(process.env.GEO_TIMEOUT_MS) || 2500;
export const REPORT_HIDE_THRESHOLD = 3;
export const MAX_NOTE_LENGTH = 500;
export const MAX_REPLY_LENGTH = 300;
export const MAX_CHAT_LENGTH = 360;
export const MAX_HISTORY_CHAT = 120;
export const MAX_DM_MESSAGES = 200;
export const MAX_SESSIONS = 5000;

export const ZONES = [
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

export const ZONE_MAP = new Map(ZONES.map((z) => [z.id, z]));

export const AUDIENCES = [
  { id: 'tulunadu', label: 'All Tulunadu', description: 'Anyone across Udupi, Mangalore & Kasaragod' },
  { id: 'same_zone', label: 'My Town Only', description: 'Only people in your exact zone' },
  { id: 'udupi', label: 'Udupi Belt', description: 'Udupi, Manipal, Kundapura, Karkala & Kaup' },
  { id: 'mangalore', label: 'Mangalore Belt', description: 'Mangalore, Surathkal, Bantwal, Puttur & Moodabidri' },
  { id: 'kasaragod', label: 'Kasaragod', description: 'Kasaragod, Manjeshwar & border belt' },
];

export const AUDIENCE_IDS = new Set(AUDIENCES.map((a) => a.id));

export const CHAT_ROOMS = [
  { id: 'tulunadu', name: '#tulunadu', title: 'Kudla2Udupi Lounge', description: 'One shared coastal table for Udupi, Mangalore & Kasaragod' },
  { id: 'udupi', name: '#udupi', title: 'Udupi & Manipal', description: 'Dosa debates, Malpe sunsets, Kundapura & Karkala talk' },
  { id: 'mangalore', name: '#mangalore', title: 'Mangalore (Kudla)', description: 'Gadbad runs, Panambur breeze, Surathkal, Bantwal & Puttur' },
  { id: 'kasaragod', name: '#kasaragod', title: 'Kasaragod', description: 'Bekal evenings, Manjeshwar trains & border Tulunadu' },
];

export const CHAT_ROOM_IDS = new Set(CHAT_ROOMS.map((r) => r.id));

export const MOODS = [
  { id: 'vibe', label: 'Coastal Vibe', emoji: '🌊' },
  { id: 'chai', label: 'Chai & Food', emoji: '☕' },
  { id: 'confession', label: 'Unsaid Thought', emoji: '💌' },
  { id: 'nostalgia', label: 'Nostalgia', emoji: '🌧️' },
  { id: 'question', label: 'Ask Locals', emoji: '🧭' },
  { id: 'advice', label: 'Kind Words', emoji: '🌿' },
  { id: 'meme', label: 'Light & Funny', emoji: '😂' },
];

export const MOOD_MAP = new Map(MOODS.map((m) => [m.id, m]));

export const REACTIONS = [
  { id: 'felt', emoji: '❤️', label: 'Felt this' },
  { id: 'chai', emoji: '☕', label: 'Chai vibe' },
  { id: 'wave', emoji: '🌊', label: 'Relatable' },
  { id: 'laugh', emoji: '😂', label: 'Haha' },
  { id: 'respect', emoji: '🙏', label: 'Respect' },
];

export const REACTION_IDS = new Set(REACTIONS.map((r) => r.id));

export const NOTE_PROMPTS = [
  { label: 'Best evening snack?', mood: 'chai', text: 'Hot take request: where do you still get the best goli baje and filter coffee along NH-66?' },
  { label: 'Weekend sunset spot', mood: 'vibe', text: 'Drop a quiet beach or hilltop between Mangalore and Kundapura that hasn’t gotten overcrowded yet.' },
  { label: 'Note to a stranger', mood: 'advice', text: 'To whoever is quietly having a tough week right now — take an evening walk, grab chai, and breathe. Better days are rolling in like the tide.' },
  { label: 'Only locals get this', mood: 'meme', text: 'You know you’re from Kudla2Udupi when "just 5 minutes away" depends entirely on whether the bridge traffic moved.' },
];

export const CHAT_ICEBREAKERS = {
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

const ALIAS_PREFIXES = [
  'Malpe', 'Kudla', 'Udupi', 'Panambur', 'Bekal', 'Kaup', 'Kodi', 'Manipal',
  'Karavali', 'Netravati', 'Swarna', 'Padubidri', 'Surathkal', 'Karkala',
  'Puttur', 'Sasihithlu', 'Moodabidri', 'Bantwal', 'Kundapura', 'Maravanthe',
];

const ALIAS_NOUNS = [
  'Breeze', 'Wave', 'Chai', 'Lantern', 'Gadbad', 'Monsoon', 'Shell', 'Dosa',
  'Sunset', 'Tide', 'Canoe', 'Sparrow', 'Cloud', 'Pebble', 'Jasmine', 'Drift',
  'Harbour', 'Coconut', 'Firefly', 'Kite',
];

export function generateAlias() {
  const prefix = ALIAS_PREFIXES[Math.floor(Math.random() * ALIAS_PREFIXES.length)];
  const noun = ALIAS_NOUNS[Math.floor(Math.random() * ALIAS_NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${prefix}${noun}${num}`;
}
