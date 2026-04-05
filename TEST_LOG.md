# VaultBot Test Log

## v2.0.0 — P2P Only (April 5, 2026)

Removed direct download/upload. VaultBot is now P2P-only via WebTorrent.

### Startup
- [x] Server starts cleanly with no errors
- [x] No storage/cleanup/encryption messages in console
- [x] Logs: `Database`, `Web server`, `P2P portal`, `Ready!`, `Logged in`
- [x] 2 slash commands deployed: `/upload-torrent`, `/vault-settings`

### Endpoints
- [x] `GET /health` → `{"status":"ok","name":"VaultBot"}` (200)
- [x] `GET /webtorrent-bundle.js` → 200 (908 KB bundle served)
- [x] `GET /upload/invalid-token` → 403 with "Link Expired" page, references `/upload-torrent`
- [x] `GET /p2p/invalid-id` → 410 with "Share Expired" page

### Removed features (verified absent)
- [x] No `/upload` slash command registered
- [x] No `/download`, `/list`, `/info`, `/delete` slash commands
- [x] No `index.html` (direct upload page) served
- [x] No `/download/:id` route
- [x] No `src/storage/` directory (encryption, fileManager, cleanup all removed)
- [x] No `multer` in `node_modules` or `package.json`
- [x] No `files` table queries in source code
- [x] No `ENCRYPTION_KEY`, `STORAGE_PATH`, `MAX_FILE_SIZE_MB`, `MAX_TOTAL_STORAGE_GB`, `FILE_TTL_HOURS` in config

### P2P Flow
- [x] `/upload-torrent` command sends ephemeral embed with P2P portal link
- [x] P2P page loads with WebTorrent bundle (no "WebTorrent is not defined" error)
- [x] File drag-drop works anywhere on page (full-screen overlay)
- [x] Multiple files can be selected and listed with remove buttons
- [x] Hashing progress bar shows real byte-level progress
- [x] Magnet URI posted to server, Discord embed sent to channel
- [x] Download page shows per-file save buttons and "Save All" for multi-file
- [x] Heartbeat keeps share alive; closing tab marks share as dead
- [x] Discord embed updates to "P2P Share Ended" when seeder disconnects

### Settings
- [x] `/vault-settings view` shows upload roles only
- [x] `/vault-settings set upload_roles` works
- [x] No dead settings (max_file_size, download_roles, retention_days, storage used)

### Dead code check
- [x] `grep` for `fileManager`, `encryption`, `cleanup`, `canDownload`, `canDelete`, `multer`, `index.html` → no matches in source
- [x] No `require('./routes/download')` in server.js
- [x] No `require('./storage/cleanup')` in index.js
