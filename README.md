<p align="center">
  <img src="./assets/banner.svg" alt="Kudla2Udupi — Mangalore2Udupi anonymous notes and live chat for Tulunadu" width="100%" />
</p>

<p align="center">
  <strong>Kudla2Udupi</strong> (<em>Mangalore2Udupi</em>) is a zero-dependency, privacy-first anonymous notes and real-time coastal chat app built for <strong>Tulunadu</strong> — spanning Udupi, Manipal, Mangalore (Kudla), Surathkal, Kundapura, Karkala, Kaup, Bantwal, Puttur, Moodabidri, and Kasaragod.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18%2B-0E5A6B?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/Dependencies-Zero-2E7D57?style=flat-square" alt="Zero npm dependencies" />
  <img src="https://img.shields.io/badge/Real--Time-SSE-C45732?style=flat-square" alt="Server-Sent Events real-time" />
  <img src="https://img.shields.io/badge/Privacy-No%20Raw%20IP%20Stored-0E5A6B?style=flat-square" alt="No raw IP stored" />
  <img src="https://img.shields.io/badge/License-MIT-526367?style=flat-square" alt="MIT License" />
</p>

<p align="center">
  <a href="https://amogha-mayya.github.io/Kudla2Udupi/"><strong>Live Preview on GitHub Pages →</strong></a>
</p>

> **GitHub Pages vs Full Live Server:** GitHub Pages only hosts static files, so the [live preview](https://amogha-mayya.github.io/Kudla2Udupi/) automatically switches to a browser-local demo (`localStorage`, no cross-user sync or 1-on-1 DMs). For full multi-user real-time chat, SSE events, and IP-matched persistence across visitors, run `npm start` or deploy `server.js` on Render (`render.yaml` included), Railway, or Fly.io.

---

## Why Kudla2Udupi?

Drop an anonymous note from your town, open an unread note left by someone else on the coast matched by IP region, or hop into live Tulunadu chat rooms — with **zero sign-up, zero phone numbers, zero passwords, and zero raw IP storage**.

Whether you're on Malpe beach, near End Point in Manipal, grabbing a Gadbad in Kudla, taking a bus from Kundapura or Puttur, or sitting by Bekal fort in Kasaragod, it's a lightweight digital *katte* for the whole coast.

---

## Features

| Feature | What it does |
| :--- | :--- |
| **Catch a Drift (Open a Note)** | Pulls an unread anonymous note prioritized by **same town → same coastal belt → all Tulunadu**, never returning your own note. |
| **Leave a Note** | Post anonymously (up to 500 chars) with mood tags, audience targeting (*All Tulunadu*, *My Town Only*, *Udupi Belt*, *Mangalore Belt*, *Kasaragod*), starter prompts, and toggles for **Coastal Wall** visibility and **1-on-1 DM** replies. |
| **Live Chat Rooms (SSE)** | Real-time chat rooms (`#tulunadu`, `#udupi`, `#mangalore`, `#kasaragod`) with live presence indicators, room message counts, icebreaker questions, reply quoting, quick reactions, reporting, and shuffleable coastal aliases. |
| **Private 1-on-1 Anonymous DMs** | Start a live private thread straight from any community note where the author enabled direct chat — both sides stay anonymous. |
| **Personal Inbox** | Tracks notes you dropped (with opens, replies, and delete), notes you opened, and private 1-on-1 chats via a private `HttpOnly` browser cookie. |
| **Coastal Pulse & Wall** | Shows real activity numbers across towns (notes, opens, reactions, replies, chat messages), belt breakdown bars, featured coastal highlights, and a filterable public wall so the site always feels lively even on solo visits. |
| **Safety & Moderation** | Per-IP-hash rate limiting, input sanitization, basic abuse/spam filtering, CSP & security headers, and community report auto-hiding (3 distinct reports hide an item). |

---

## Covered Tulunadu Towns (11 Zones)

- **Udupi Belt:** `Udupi`, `Manipal`, `Kundapura`, `Karkala`, `Kaup & Brahmavar`
- **Mangalore (Kudla) Belt:** `Mangalore`, `Surathkal & Mulki`, `Bantwal & BC Road`, `Puttur & Sullia`, `Moodabidri`
- **Southern Belt:** `Kasaragod` (including Manjeshwar, Bekal & Kumbla)

---

## How Privacy & IP Matching Work

- **No raw IPs stored or exposed.** Incoming client IPs are validated with `node:net`, mapped to an approximate Tulunadu town via `ipwho.is` (with 2.5s timeout, 6-hour LRU-style cache, and offline fallback), and immediately converted to a **truncated salted SHA-256 hash** using a random persistent salt generated on first run.
- **No accounts required.** Your Inbox, alias, and opened notes persist through an `HttpOnly; SameSite=Lax` cookie (`kudla2udupi_sid`), with `Secure` automatically enabled behind HTTPS reverse proxies.
- **Localhost & ISP routing fallback.** On `localhost`, private LANs, CGNAT (`100.64.0.0/10`), VPNs, or carriers that route coastal traffic through Bengaluru, visitors see an honest notice and can pick their town manually from the top bar anytime.
- **Private note access control.** Non-public notes can only be fetched by their author or visitors who organically caught them.

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser SPA (Vanilla ES Modules)"] -->|REST API /api/*| Server["Node.js HTTP Server (server.js)"]
  Browser <-->|SSE /api/stream| Server
  Server --> Geo["lib/geo.js (IP validation + zone map + SHA-256 hash)"]
  Server --> Validate["lib/validate.js (Sanitizer + RateLimiter)"]
  Server --> Store["lib/store.js (Atomic JSON persistence)"]
  Store --> DB[("data/db.json (auto-seeded, gitignored)")]
  Geo -.->|Optional lookup| IPWho["ipwho.is"]
```

---

## Project Structure

```text
.
├── assets/
│   └── banner.svg          # Custom coastal GitHub banner
├── lib/
│   ├── config.js           # Brand constants, 11 zones, rooms, moods, prompts, aliases
│   ├── geo.js              # IP extraction (TRUST_PROXY-aware), hashing, geo lookup
│   ├── store.js            # Atomic JSON DB, seed data, matching engine, DMs & stats
│   └── validate.js         # Sanitization, abuse filter, sliding-window rate limiter
├── public/
│   ├── index.html          # Semantic SPA shell & Open Graph metadata
│   ├── styles.css          # Warm coastal design system (responsive desktop & mobile)
│   ├── app.js              # SPA state, in-place DOM updates & SSE real-time client
│   ├── api.js              # Fetch wrapper
│   └── icons.js            # Inline SVG icons & Kudla2Udupi wave-bridge mark
├── tests/
│   └── smoke.test.js       # Automated end-to-end API, privacy, auth & SSE tests
├── server.js               # HTTP server, REST router, SSE hub & security headers
├── package.json
├── LICENSE                 # MIT
└── README.md
```

---

## Quick Start

**Prerequisites:** Node.js `18+` (no `npm install` needed — zero external dependencies!).

```bash
git clone https://github.com/Amogha-Mayya/Kudla2Udupi.git
cd Kudla2Udupi
npm start
```

Open **http://localhost:3000** in your browser.

For auto-reload during local development:

```bash
npm run dev
```

---

## Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port to listen on |
| `HOST` | `0.0.0.0` | Network interface to bind |
| `DB_PATH` | `./data/db.json` | Path for atomic JSON persistence (auto-seeded on first start) |
| `TRUST_PROXY` | `1` | Trust `X-Forwarded-For` / `X-Real-IP` headers (`0` to ignore proxy headers when exposed directly) |
| `DISABLE_EXTERNAL_GEO` | unset | Set to `1` to disable outbound `ipwho.is` lookups |
| `GEO_TIMEOUT_MS` | `2500` | Timeout in ms for IP geolocation requests |

---

## API Overview

| Method & Route | Purpose |
| :--- | :--- |
| `GET /api/health` | Health check, uptime, and live presence counts |
| `GET /api/bootstrap` | Session info, IP-detected zone, stats, highlights, and app config |
| `POST /api/session` | Update/reset town override or shuffle anonymous alias |
| `GET /api/notes/catch` | Catch an unread IP-matched drift note (`mode`, `mood`, `includeOpened`) |
| `POST /api/notes` | Leave a new anonymous drift note |
| `GET /api/notes/public` | List public Coastal Wall notes (`group`, `mood`) |
| `GET /api/notes/inbox` | Fetch caller's sent notes, opened notes, and 1-on-1 DM threads |
| `GET /api/notes/:id` | Fetch note details with replies (enforces private note access control) |
| `DELETE /api/notes/:id` | Delete a note authored by the caller |
| `POST /api/notes/:id/react` | Toggle reaction on a note |
| `POST /api/notes/:id/replies` | Add an anonymous reply (triggers live SSE notification to author) |
| `POST /api/notes/:id/report` | Report a note (auto-hides after 3 distinct IP hashes) |
| `POST /api/notes/:id/chat` | Start or retrieve a private 1-on-1 DM thread for a live note |
| `GET /api/threads/:id` | Read a private DM thread and mark messages read |
| `POST /api/threads/:id/messages` | Send a message in a private DM thread (live SSE delivery) |
| `GET /api/chat/:roomId` | Load recent history for `tulunadu`, `udupi`, `mangalore`, or `kasaragod` |
| `POST /api/chat/:roomId` | Post a message to a live chat room (broadcast via SSE) |
| `POST /api/chat/:roomId/:msgId/react` | Toggle reaction on a chat message (broadcast via SSE) |
| `POST /api/chat/:roomId/:msgId/report` | Report a chat message (auto-hides after 3 distinct IP hashes) |
| `GET /api/stream?room=<id>` | Server-Sent Events stream (`presence`, `stats`, `wall_note`, `chat_message`, `chat_reaction`, `chat_hidden`, `note_reply`, `dm_message`) |
| `POST /api/stream/room` | Switch active SSE room without reconnecting |

---

## Testing

Run the automated end-to-end smoke suite:

```bash
npm test
```

It spins up an isolated temporary server & database and verifies static serving, security headers, malformed cookie handling, anonymous sessions, zero raw-IP leakage in API & persisted DB, town-based audience matching, private note access control, reactions (including chat `myReactions`), replies, 1-on-1 private chats, live SSE events, delete authorization, Coastal Wall filtering, `HEAD /` support, and 3-report auto-hiding.

---

## Deploying Online

Because Kudla2Udupi uses zero npm dependencies and standard Node.js HTTP + SSE:

- **Render / Railway / Fly.io:** Deploy straight from this GitHub repo with start command `npm start` and health check `/api/health`. Mount a persistent disk/volume and point `DB_PATH` to it (e.g., `/data/db.json`) so notes survive redeploys.
- **VPS / Self-hosted:** Run behind Nginx or Caddy with proxy buffering disabled (`proxy_buffering off;` for `/api/stream` SSE) and `X-Forwarded-For` / `X-Forwarded-Proto` enabled. Set `TRUST_PROXY=0` only if Node listens directly on the public internet with no reverse proxy.

> **Note:** On free single-node hosting without persistent disks, `data/db.json` resets on redeploy and automatically re-seeds the 16 Tulunadu starter notes and room messages.

---

## License

Released under the [MIT License](./LICENSE).
