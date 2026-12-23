export const PORT = Number(process.env.PORT) || 3000;
export const HOST = process.env.HOST || '0.0.0.0';
export const ENABLE_EXTERNAL_GEO = process.env.DISABLE_EXTERNAL_GEO !== '1';
export const GEO_TIMEOUT_MS = Number(process.env.GEO_TIMEOUT_MS) || 2500;
export const REPORT_HIDE_THRESHOLD = 3;
export const MAX_NOTE_LENGTH = 500;
export const MAX_REPLY_LENGTH = 300;
export const MAX_CHAT_LENGTH = 360;
export const MAX_HISTORY_CHAT = 120;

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
  { id: 'tulunadu', name: '#tulunadu', title: 'All Tulunadu', description: 'One shared coastal table for Udupi, Kudla & Kasaragod' },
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

export function generateAlias(seed = Math.random()) {
  const r1 = typeof seed === 'number' ? seed : Math.random();
  const r2 = Math.random();
  const prefix = ALIAS_PREFIXES[Math.floor(r1 * ALIAS_PREFIXES.length) % ALIAS_PREFIXES.length];
  const noun = ALIAS_NOUNS[Math.floor(r2 * ALIAS_NOUNS.length) % ALIAS_NOUNS.length];
  const num = Math.floor(10 + Math.random() * 89);
  return `${prefix}${noun}${num}`;
}
