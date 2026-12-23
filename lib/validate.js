const BANNED_PATTERNS = [
  /\b(?:https?:\/\/|www\.)\S{18,}/gi,
  /\b(?:kill yourself|kys|go die)\b/gi,
];

export function sanitizeText(input, maxLen) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLen);
}

export function checkAbuse(text) {
  if (!text) return { ok: false, reason: 'Message cannot be empty.' };
  if (text.length < 2) return { ok: false, reason: 'Write at least a couple of characters.' };
  // Block repetitive character spam like "aaaaaaaaaaaaaaa"
  if (/(.)\1{14,}/.test(text)) {
    return { ok: false, reason: 'Please avoid excessive repeated characters.' };
  }
  for (const pattern of BANNED_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(text)) {
      return { ok: false, reason: 'Message flagged by our simple safety filter.' };
    }
  }
  return { ok: true };
}

export function sanitizeAlias(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 22);
  return cleaned;
}

export class RateLimiter {
  constructor() {
    this.buckets = new Map();
  }

  check(key, maxHits, windowMs) {
    const now = Date.now();
    let entry = this.buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      this.buckets.set(key, entry);
    }
    if (entry.count >= maxHits) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    }
    entry.count += 1;
    // Periodic lightweight cleanup
    if (this.buckets.size > 5000) {
      for (const [k, v] of this.buckets) {
        if (v.resetAt <= now) this.buckets.delete(k);
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  }
}
