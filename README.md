# VaultBot

Self-hosted, peer-to-peer file sharing for Discord. Files go directly from browser to browser — nothing is stored on the server.

- **Zero server storage** — files are never uploaded to or stored on the server
- **Browser-to-browser P2P** — powered by WebTorrent (WebRTC)
- **Multi-file support** — share multiple files at once as a single torrent
- **Self-hosted** — you control the signaling server
- **One-command deploy** — Docker and you're running

---

## Quick Start

### 1. Create a Discord Bot

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications)
2. Click **New Application**, name it "VaultBot"
3. Go to **Bot** → click **Reset Token** → copy the token
4. Under **Privileged Gateway Intents**, enable **Message Content Intent** (so the bot can respond to the `!ut` reminder). If needed for your server, enable **Server Members Intent**.
5. Go to **OAuth2** → **URL Generator**:
   - Scopes: `bot`, `applications.commands`
   - Bot Permissions: `Send Messages`, `Read Message History`, `Manage Messages`, `Embed Links`, `Add Reactions`
6. Open the generated URL in your browser to invite the bot to your server

### 2. Configure

```bash
cp .env.example .env
```

Edit `.env` and fill in:

| Variable | Required | Description |
|---|---|---|
| `DISCORD_TOKEN` | Yes | Bot token from step 1 |
| `DISCORD_CLIENT_ID` | Yes | Application ID from the developer portal |
| `PORT` | No | Web server port (default: 3000) |
| `BASE_URL` | No | Public URL of your server (default: http://localhost:3000) |
| `DB_PATH` | No | SQLite database path (default: ./data/vaultbot.db) |
| `UPLOAD_TOKEN_EXPIRY_MINUTES` | No | How long share links stay valid (default: 15) |

### 3. Build and Run

**With Docker (recommended):**

```bash
docker-compose up -d
```

**Without Docker:**

```bash
npm install
npm run build
npm run deploy-commands
npm start
```

`npm run build` bundles WebTorrent for the browser. Run it once after install and after any dependency updates.

### 4. Register Slash Commands

Deploy once so **`/ut`** (private P2P link) and **`/vault-settings`** are registered:

If running without Docker, register commands once:

```bash
npm run deploy-commands
```

With Docker, run:

```bash
docker-compose exec vaultbot node src/bot/deployCommands.js
```

---

## Commands

| Command | Description |
|---|---|
| `/ut` | One-time P2P share link, **only visible to you** in the channel (slash / ephemeral) |
| `/upload-torrent` | Same behavior as `/ut` (kept for older habits / docs) |
| `!ut` | Reminder to use `/ut` (plain messages cannot be ephemeral on Discord) |
| `/vault-settings view` | View server settings (admin only) |
| `/vault-settings set <key> <value>` | Change a setting (admin only) |

## How It Works

```
Discord User                          Downloader
  │                                       │
  ├── /ut (ephemeral)                       │
  │     └── Bot shows P2P portal link       │
  │                                       │
  ├── Opens link, drops file(s)           │
  │     └── Browser hashes & seeds        │
  │         via WebTorrent (WebRTC)        │
  │                                       │
  ├── Server relays magnet URI            │
  │     └── Bot posts download link       │
  │         in Discord channel ──────────→├── Opens download link
  │                                       │     └── Browser downloads
  │    (keep tab open while sharing)      │         directly from sharer
  │                                       │
  └── Close tab = share ends              └── Saves file(s)
      └── Bot updates Discord message
          to "P2P Share Ended"
```

1. User runs **`/ut`** in Discord (link appears only to them in that channel)
2. Bot sends a one-time P2P portal link as an ephemeral reply
3. User opens the link, drags in one or more files
4. Browser hashes the files and starts seeding via WebTorrent
5. Server receives the magnet URI and posts a download link in the Discord channel
6. Anyone clicking the link downloads directly from the sharer's browser
7. When the sharer closes the tab, the bot edits the Discord message to show "P2P Share Ended"

The server only relays the magnet URI — **no file data touches the server**.

---

## Settings

Admins can configure per-server settings with `/vault-settings set`:

| Key | Description | Example |
|---|---|---|
| `upload_roles` | Comma-separated role names allowed to share (empty = everyone) | `Members,VIPs` |

---

## Architecture

```
src/
├── bot/
│   ├── client.js            # Discord bot setup (slash + interactions)
│   ├── deployCommands.js     # Registers slash commands with Discord
│   ├── commands/
│   │   ├── upload-torrent.js # /ut slash + !ut reminder
│   │   └── settings.js       # /vault-settings command
│   └── events/
│       ├── ready.js
│       └── messageCreate.js
├── db/
│   └── database.js           # SQLite: tokens + settings
├── utils/
│   ├── config.js             # Environment config
│   ├── format.js             # formatFileSize helper
│   ├── permissions.js        # Role-based upload permissions
│   └── tokenGenerator.js     # One-time upload token management
├── web/
│   ├── server.js             # Express server
│   ├── routes/
│   │   ├── upload.js         # Serves P2P page for valid tokens
│   │   └── torrent.js        # Magnet relay, heartbeat, share lifecycle
│   └── public/
│       ├── p2p.html          # Single-page: seed mode + download mode
│       └── webtorrent-bundle.js  # Locally bundled WebTorrent
├── index.js                  # Entry point
scripts/
├── build-webtorrent.js       # esbuild script to bundle WebTorrent
├── webtorrent-entry.js       # Bundle entry point
└── shims.js                  # Browser polyfills for Node builtins
```

---

## License

[MIT](LICENSE)
