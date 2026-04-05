# VaultBot Test Log

**Date:** 2026-04-05  
**Tester:** Automated (Agent)  
**Server:** Node.js v24.11.1 on Windows 10  
**Tunnel:** ngrok → localhost:3000

---

## 1. Health Endpoint

| Test | Method | URL | Expected | Result |
|------|--------|-----|----------|--------|
| Health check | GET | `/health` | 200 `{"status":"ok"}` | PASS |

---

## 2. Upload Route — Error Paths

| Test | Method | URL | Expected | Result |
|------|--------|-----|----------|--------|
| Invalid token (GET) | GET | `/upload/invalid-token-12345` | 403 (expired page) | PASS |
| Consumed token (GET) | GET | `/upload/<consumed>` | 403 (expired page) | PASS |
| Torrent token on POST upload | POST | `/upload/<torrent-token>` | 400 (wrong mode) | PASS |

---

## 3. Direct Upload — Full Flow

| Test | Method | URL | Expected | Result |
|------|--------|-----|----------|--------|
| Create token | Script | `createUploadToken('direct')` | UUID returned | PASS |
| Load upload portal | GET | `/upload/<token>` | 200 (index.html) | PASS |
| Upload file (45 B text file) | POST | `/upload/<token>` | 200 `{"success":true, "mode":"direct"}` | PASS |
| Download uploaded file | GET | `/download/<fileId>` | 200 (file content matches) | PASS |
| Token consumed (reuse GET) | GET | `/upload/<consumed-token>` | 403 | PASS |

---

## 4. Download Route — Error Paths

| Test | Method | URL | Expected | Result |
|------|--------|-----|----------|--------|
| Non-existent file ID | GET | `/download/nonexistent-file-id` | 404 | PASS |

---

## 5. P2P / Torrent Route — Full Flow

| Test | Method | URL | Expected | Result |
|------|--------|-----|----------|--------|
| Create torrent token | Script | `createUploadToken('torrent')` | UUID returned | PASS |
| Load seed portal | GET | `/upload/<torrent-token>` | 200 (seed.html) | PASS |
| Submit magnet URI | POST | `/api/torrent/<token>` | 200 `{"success":true, "shareId":"..."}` | PASS |
| Retrieve magnet URI | GET | `/api/p2p/<shareId>` | 200 (magnetURI + fileName + fileSize) | PASS |
| Load download page | GET | `/p2p/<shareId>` | 200 (peer-download.html) | PASS |
| Reuse consumed torrent token | POST | `/api/torrent/<consumed>` | 403 | PASS |

---

## 6. P2P / Torrent Route — Error Paths

| Test | Method | URL | Expected | Result |
|------|--------|-----|----------|--------|
| Invalid share ID (page) | GET | `/p2p/invalidid` | 410 (expired page) | PASS |
| Invalid share ID (API) | GET | `/api/p2p/invalidid` | 200 `{"error":"Share expired or not found."}` | PASS |

---

## 7. Server Stability

| Test | Expected | Result |
|------|----------|--------|
| Server stays up after all tests | No crashes | PASS |
| Server logs clean (only expected errors from fake channel IDs) | No unexpected errors | PASS |

---

## Bugs Found & Fixed

### Bug 1: Crash on interaction timeout (CRITICAL)
- **Symptom:** `DiscordAPIError[10062]: Unknown interaction` followed by unhandled `DiscordAPIError[40060]: Interaction has already been acknowledged` — crashes the entire process.
- **Root cause:** The error handler in `client.js` tried to reply with an error message on an expired interaction, which threw a second error that was unhandled.
- **Fix:** Wrapped the error handler's reply in its own try/catch (`client.js` lines 36-45).

### Bug 2: Deprecated `ephemeral` option (WARNING)
- **Symptom:** `Warning: Supplying "ephemeral" for interaction response options is deprecated. Utilize flags instead.`
- **Fix:** Replaced `ephemeral: true` with `flags: MessageFlags.Ephemeral` in all 7 command files and `client.js`.

### Bug 3: Temp file leak on torrent token rejection (MINOR)
- **Symptom:** If someone POSTs a file to `/upload/:token` with a torrent-mode token, multer saves the file to temp, then the handler returns 400 without deleting the temp file.
- **Fix:** Added `fs.unlink(req.file.path, () => {})` before the 400 response in `upload.js`.

### Bug 4: Dead torrent code in index.html (CLEANUP)
- **Symptom:** `index.html` still had a `data.mode === 'torrent'` branch from the old server-side torrent mode. Now unreachable since torrent tokens serve `seed.html`.
- **Fix:** Removed the dead branch, kept only the direct download success handler.

---

## Test Environment Notes

- Discord notification errors (`channel_id[NUMBER_TYPE_COERCE]: Value "test-channel" is not snowflake`) are expected — test tokens used fake channel IDs. Real Discord commands provide valid snowflake IDs.
- ngrok tunnel active at `https://disgustfully-lichenoid-albertha.ngrok-free.dev`.
- All 16 tests passed. 4 bugs found and fixed.
