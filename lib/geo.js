import crypto from 'node:crypto';
import net from 'node:net';
import { ENABLE_EXTERNAL_GEO, GEO_TIMEOUT_MS, TRUST_PROXY, ZONE_MAP } from './config.js';

const IP_CACHE = new Map();
const MAX_CACHE_ENTRIES = 2000;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export function extractClientIp(req) {
  if (TRUST_PROXY) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      const first = normalizeIp(forwarded.split(',')[0].trim());
      if (net.isIP(first)) return first;
    }
    const realIp = req.headers['x-real-ip'];
    if (typeof realIp === 'string' && realIp.trim()) {
      const normalized = normalizeIp(realIp.trim());
      if (net.isIP(normalized)) return normalized;
    }
  }
  const sock = normalizeIp(req.socket?.remoteAddress || '127.0.0.1');
  return net.isIP(sock) ? sock : '127.0.0.1';
}

export function normalizeIp(raw) {
  if (!raw) return '127.0.0.1';
  let ip = String(raw).trim();
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (ip === '::1') return '127.0.0.1';
  return ip;
}

export function isPrivateOrLocalIp(ip) {
  if (!ip) return true;
  if (ip === '127.0.0.1' || ip === 'localhost' || ip === '::1' || ip === '0.0.0.0') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) return true;
  if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) return true;
  const match172 = /^172\.(\d+)\./.exec(ip);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  // Carrier-grade NAT range 100.64.0.0/10
  const match100 = /^100\.(\d+)\./.exec(ip);
  if (match100) {
    const second = Number(match100[1]);
    if (second >= 64 && second <= 127) return true;
  }
  return false;
}

export function hashIp(ip, salt) {
  return crypto.createHash('sha256').update(`${salt}:${normalizeIp(ip)}`).digest('hex').slice(0, 24);
}

export function maskIpHint(ip) {
  if (isPrivateOrLocalIp(ip)) return 'local network';
  if (net.isIPv4(ip)) {
    const parts = ip.split('.');
    return `${parts[0]}.${parts[1]}.•.•`;
  }
  return 'IPv6 ••••';
}

export function mapCityToTulunaduZone(city = '', region = '', lat = null, lon = null) {
  const haystack = `${city} ${region}`.toLowerCase();

  if (/manipal/.test(haystack)) return 'manipal';
  if (/kundapura|kundapur|byndoor|gangolli|koteshwar|brahmavar/.test(haystack)) {
    return /brahmavar/.test(haystack) ? 'kaup' : 'kundapura';
  }
  if (/karkala|karkal|hebri/.test(haystack)) return 'karkala';
  if (/\b(?:kaup|kapu|padubidri|shirva|kota)\b/.test(haystack)) return 'kaup';
  if (/udupi|malpe|santhekatte/.test(haystack)) return 'udupi';

  if (/surathkal|mulki|haleangady|sasihithlu/.test(haystack)) return 'surathkal';
  if (/bantwal|bc road|vittal|kalladka|\bmani\b/.test(haystack)) return 'bantwal';
  if (/puttur|sullia|belthangady|beltangady|uppinangady|subrahmanya/.test(haystack)) return 'puttur';
  if (/moodabidri|moodbidri|mudbidri|belvai/.test(haystack)) return 'moodabidri';
  if (/mangalore|mangaluru|ullal|panambur|deralakatte|kadri|bejai|thokkottu/.test(haystack)) return 'mangalore';

  if (/kasaragod|kasargod|bekal|manjeshwar|manjeshwara|kumbla|kanhangad|uppala/.test(haystack)) return 'kasaragod';

  // Approximate bounding box fallback for Dakshina Kannada / Udupi / Kasaragod coast
  if (typeof lat === 'number' && typeof lon === 'number' && lon >= 74.4 && lon <= 75.7) {
    if (lat >= 13.45 && lat <= 13.95) return 'kundapura';
    if (lat >= 13.2 && lat < 13.45) return lon > 74.85 ? 'karkala' : 'udupi';
    if (lat >= 12.78 && lat < 13.2) return lon > 75.05 ? 'puttur' : 'mangalore';
    if (lat >= 12.3 && lat < 12.78) return 'kasaragod';
  }

  return null;
}

export async function lookupIpLocation(ip) {
  const normalized = normalizeIp(ip);
  const masked = maskIpHint(normalized);

  if (!net.isIP(normalized) || isPrivateOrLocalIp(normalized)) {
    return {
      isLocal: true,
      detectedCity: 'Localhost / Private Network',
      detectedRegion: 'Karnataka',
      detectedCountry: 'IN',
      detectedZoneId: null,
      inTulunadu: false,
      source: 'local',
      ipHint: masked,
    };
  }

  const cached = IP_CACHE.get(normalized);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  if (!ENABLE_EXTERNAL_GEO) {
    return {
      isLocal: false,
      detectedCity: 'Unknown (geo lookup disabled)',
      detectedRegion: '',
      detectedCountry: '',
      detectedZoneId: null,
      inTulunadu: false,
      source: 'disabled',
      ipHint: masked,
    };
  }

  let result = {
    isLocal: false,
    detectedCity: 'Unknown location',
    detectedRegion: '',
    detectedCountry: '',
    detectedZoneId: null,
    inTulunadu: false,
    source: 'fallback',
    ipHint: masked,
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GEO_TIMEOUT_MS);
    try {
      const resp = await fetch(`https://ipwho.is/${encodeURIComponent(normalized)}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.success !== false) {
          const zoneId = mapCityToTulunaduZone(data.city, data.region, data.latitude, data.longitude);
          result = {
            isLocal: false,
            detectedCity: data.city || data.region || 'Unknown city',
            detectedRegion: data.region || '',
            detectedCountry: data.country_code || '',
            detectedZoneId: zoneId,
            inTulunadu: Boolean(zoneId),
            source: 'ipwho.is',
            ipHint: masked,
          };
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Graceful fallback when network is unreachable or times out
  }

  if (IP_CACHE.size >= MAX_CACHE_ENTRIES) {
    const firstKey = IP_CACHE.keys().next().value;
    IP_CACHE.delete(firstKey);
  }
  IP_CACHE.set(normalized, { value: result, expiresAt: Date.now() + CACHE_TTL_MS });
  return result;
}

export function resolveEffectiveZone(geo, sessionZoneOverride) {
  if (sessionZoneOverride && ZONE_MAP.has(sessionZoneOverride)) {
    const matchesIp = geo.detectedZoneId === sessionZoneOverride;
    return {
      zoneId: sessionZoneOverride,
      zone: ZONE_MAP.get(sessionZoneOverride),
      verification: matchesIp ? 'ip_verified' : 'manual',
    };
  }
  if (geo.detectedZoneId && ZONE_MAP.has(geo.detectedZoneId)) {
    return {
      zoneId: geo.detectedZoneId,
      zone: ZONE_MAP.get(geo.detectedZoneId),
      verification: 'ip_verified',
    };
  }
  return {
    zoneId: null,
    zone: null,
    verification: 'unassigned',
  };
}
