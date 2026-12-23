# Karavali Drift

Anonymous IP-matched notes & real-time chat for **Tulunadu** — Udupi, Manipal, Mangalore (Kudla), Kundapura, Karkala, Kaup, Surathkal, Bantwal, Puttur, Moodabidri, and Kasaragod.

Zero accounts, zero passwords, zero external npm dependencies, and **zero raw IP storage**.

## Features

- **Catch a Drift (Open a Note)**: Open an unread anonymous note matched to your town via IP lookup (prioritizes same town → coastal belt → all Tulunadu). React, leave anonymous replies, report, or open the next note.
- **Leave a Note**: Drop an anonymous message for *All Tulunadu*, *My Town Only*, *Udupi Belt*, *Mangalore Belt*, or *Kasaragod*, with mood tags and optional Coastal Wall & 1-on-1 DM toggles.
- **Live Chat Rooms (SSE Real-Time)**: Instant rooms for `#tulunadu`, `#udupi`, `#mangalore`, and `#kasaragod` with live presence counters, reply quoting, quick reactions, report filtering, and shuffleable coastal aliases.
- **Private 1-on-1 Anonymous Chats**: Start a real-time private conversation directly from any live Drift Note where the author enabled direct chat.
- **Inbox**: Keep track of notes you dropped, notes you opened, and private 1-on-1 threads — saved privately via an HttpOnly session cookie.
- **Coastal Wall**: Browse public notes across Tulunadu filtered by belt and mood.
- **Privacy & Safety**: Raw IP addresses are never stored or displayed. IPs are mapped to an approximate region and converted into a salted SHA-256 hash solely for rate limiting and report thresholds (auto-hides after 3 reports).

## Quick Start

Requires **Node.js 18+**.

```bash
npm start
```

Open **http://localhost:3000** in your browser.

### Optional Environment Variables

- `PORT` (default: `3000`)
- `HOST` (default: `0.0.0.0`)
- `DB_PATH` (default: `./data/db.json`)
- `DISABLE_EXTERNAL_GEO=1` — disable outbound IP geolocation lookup via `ipwho.is`
- `GEO_TIMEOUT_MS` (default: `2500`)

## Testing

```bash
npm test
```

Runs the automated smoke suite covering static serving, anonymous sessions, zero-IP leakage, town-based audience matching, reactions, replies, 1-on-1 private chat, live chat rooms, authorization, and report auto-hiding.

## Note on Localhost & Mobile ISPs

When running on `localhost` or private LAN IPs (or when an ISP routes Udupi/Mangalore traffic through Bengaluru), automatic IP lookup cannot pinpoint your exact Tulunadu town. Click the town pill in the top bar anytime to select your town manually.
