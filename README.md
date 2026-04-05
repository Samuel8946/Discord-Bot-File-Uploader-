# VaultBot

Self-hosted, encrypted file sharing for Discord. Your files, your server.

- **Encrypted at rest** — every file is AES-256-GCM encrypted before touching disk
- **No file size limits** — bounded only by your server's storage
- **Self-hosted** — files never leave your infrastructure
- **One-command deploy** — Docker and you're running

---

## Quick Start

### 1. Create a Discord Bot

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications)
2. Click **New Application**, name it "VaultBot"
3. Go to **Bot** → click **Reset Token** → copy the token
4. Under **Privileged Gateway Intents**, enable **Message Content Intent**
5. Go to **OAuth2** → **URL Generator**:
   - Scopes: `bot`, `applications.commands`
   - Bot Permissions: `Send Messages`, `Read Message History`, `Manage Messages`, `Attach Files`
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
| `ENCRYPTION_KEY` | No | Auto-generated on first run if left blank |
| `PORT` | No | Web server port (default: 3000) |
| `BASE_URL` | No | Public URL of your server (default: http://localhost:3000) |
| `MAX_FILE_SIZE_MB` | No | Max upload size in MB (default: 2048) |
| `UPLOAD_TOKEN_EXPIRY_MINUTES` | No | How long upload links last (default: 15) |
| `AUTO_DELETE_MESSAGES` | No | Delete original messages after capture (default: false) |

### 3. Run

**With Docker (recommended):**

```bash
docker-compose up -d
```

**Without Docker:**

```bash
npm install
npm run deploy-commands
npm start
```

### 4. Register Slash Commands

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
| `/upload` | Get a one-time link to upload large files via the web portal |
| `/download <id>` | Get a download link for a file |
| `/list [page]` | Browse all files in the vault |
| `/info <id>` | View file details (size, uploader, downloads) |
| `/delete <id>` | Delete a file (owner or admin only) |
| `/vault-settings view` | View server settings (admin only) |
| `/vault-settings set <key> <value>` | Change a setting (admin only) |

## How It Works

**Small files (under Discord's limit):** Drag a file into any channel where VaultBot is present. The bot automatically captures it, encrypts it, stores it, and replies with a download link.

**Large files:** Use `/upload` to get a one-time upload link. Open the link in your browser, drag your file in — it uploads directly to the server with no size limits. The bot posts the download link in the channel.

**Downloading:** Click the download link or use `/download <id>`. The file is decrypted on-the-fly and streamed to your browser.

---

## Settings

Admins can configure per-server settings with `/vault-settings set`:

| Key | Description | Example |
|---|---|---|
| `max_file_size_mb` | Max file size per upload | `500` |
| `upload_roles` | Comma-separated role names that can upload (empty = everyone) | `Members,VIPs` |
| `download_roles` | Comma-separated role names that can download (empty = everyone) | `Members` |
| `auto_delete_messages` | Delete original messages after file capture (1/0) | `1` |
| `retention_days` | Auto-delete files after N days (0 = forever) | `30` |

---

## Architecture

```
Discord User
  │
  ├── drag-drop file ──→ Bot captures attachment ──→ Encrypt ──→ Store
  │
  ├── /upload ──→ Bot DMs upload link ──→ Web portal ──→ Encrypt ──→ Store
  │
  └── /download ──→ Decrypt on-the-fly ──→ HTTPS stream to browser
```

All files are encrypted with AES-256-GCM before being written to disk. The encryption key is stored in your `.env` file. The SQLite database stores only metadata (file names, sizes, IDs) — never file contents.

---

## Publish to GitHub

This folder is already a Git repository with an initial commit on branch `main`.

1. Create a **new empty** repository on GitHub (no README/license if you already have them here).
2. Add the remote and push:

```bash
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Replace the URL with your repository. Do not commit `.env`, `.env.local`, or `data/` — they stay local (see `.gitignore`).

---

## License

[MIT](LICENSE)
