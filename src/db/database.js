const Database = require('better-sqlite3');
const config = require('../utils/config');
const path = require('path');
const fs = require('fs');

const dbDir = path.dirname(config.storage.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(config.storage.dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY,
    original_name TEXT NOT NULL,
    encrypted_name TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    mime_type TEXT DEFAULT 'application/octet-stream',
    uploader_discord_id TEXT NOT NULL,
    uploader_name TEXT NOT NULL,
    channel_id TEXT,
    guild_id TEXT NOT NULL,
    iv TEXT NOT NULL,
    auth_tag TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT,
    download_count INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS upload_tokens (
    token TEXT PRIMARY KEY,
    discord_user_id TEXT NOT NULL,
    discord_user_name TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER DEFAULT 0,
    mode TEXT DEFAULT 'direct'
  );

  CREATE TABLE IF NOT EXISTS settings (
    guild_id TEXT PRIMARY KEY,
    max_file_size_mb INTEGER DEFAULT 2048,
    allowed_upload_roles TEXT DEFAULT '',
    allowed_download_roles TEXT DEFAULT '',
    auto_delete_messages INTEGER DEFAULT 0,
    retention_days INTEGER DEFAULT 0
  );
`);

try { db.exec('ALTER TABLE files ADD COLUMN expires_at TEXT'); } catch {}
try { db.exec('ALTER TABLE upload_tokens ADD COLUMN mode TEXT DEFAULT \'direct\''); } catch {}

const queries = {
  insertFile: db.prepare(`
    INSERT INTO files (id, original_name, encrypted_name, size_bytes, mime_type,
      uploader_discord_id, uploader_name, channel_id, guild_id, iv, auth_tag, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `),

  getFile: db.prepare('SELECT * FROM files WHERE id = ?'),

  getFilesByGuild: db.prepare(
    'SELECT id, original_name, size_bytes, mime_type, uploader_name, created_at, expires_at, download_count FROM files WHERE guild_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ),

  getFileCountByGuild: db.prepare('SELECT COUNT(*) as count FROM files WHERE guild_id = ?'),

  deleteFile: db.prepare('DELETE FROM files WHERE id = ?'),

  incrementDownloads: db.prepare('UPDATE files SET download_count = download_count + 1 WHERE id = ?'),

  insertUploadToken: db.prepare(`
    INSERT INTO upload_tokens (token, discord_user_id, discord_user_name, guild_id, channel_id, expires_at, mode)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `),

  getUploadToken: db.prepare('SELECT * FROM upload_tokens WHERE token = ? AND used = 0'),

  markTokenUsed: db.prepare('UPDATE upload_tokens SET used = 1 WHERE token = ?'),

  cleanExpiredTokens: db.prepare("DELETE FROM upload_tokens WHERE expires_at < datetime('now') OR used = 1"),

  getSettings: db.prepare('SELECT * FROM settings WHERE guild_id = ?'),

  upsertSettings: db.prepare(`
    INSERT INTO settings (guild_id, max_file_size_mb, allowed_upload_roles, allowed_download_roles, auto_delete_messages, retention_days)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(guild_id) DO UPDATE SET
      max_file_size_mb = excluded.max_file_size_mb,
      allowed_upload_roles = excluded.allowed_upload_roles,
      allowed_download_roles = excluded.allowed_download_roles,
      auto_delete_messages = excluded.auto_delete_messages,
      retention_days = excluded.retention_days
  `),

  getStorageUsage: db.prepare('SELECT COALESCE(SUM(size_bytes), 0) as total_bytes, COUNT(*) as file_count FROM files WHERE guild_id = ?'),

  getTotalStorageBytes: db.prepare('SELECT COALESCE(SUM(size_bytes), 0) as total_bytes FROM files'),

  getOldestFiles: db.prepare('SELECT * FROM files ORDER BY created_at ASC'),

  getExpiredFilesForCleanup: db.prepare("SELECT * FROM files WHERE expires_at IS NOT NULL AND datetime(expires_at) < datetime('now')"),
};

module.exports = { db, queries };
