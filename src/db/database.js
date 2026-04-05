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

db.exec(`
  CREATE TABLE IF NOT EXISTS upload_tokens (
    token TEXT PRIMARY KEY,
    discord_user_id TEXT NOT NULL,
    discord_user_name TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER DEFAULT 0,
    mode TEXT DEFAULT 'torrent'
  );

  CREATE TABLE IF NOT EXISTS settings (
    guild_id TEXT PRIMARY KEY,
    allowed_upload_roles TEXT DEFAULT ''
  );
`);

const queries = {
  insertUploadToken: db.prepare(`
    INSERT INTO upload_tokens (token, discord_user_id, discord_user_name, guild_id, channel_id, expires_at, mode)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `),

  getUploadToken: db.prepare('SELECT * FROM upload_tokens WHERE token = ? AND used = 0'),

  markTokenUsed: db.prepare('UPDATE upload_tokens SET used = 1 WHERE token = ?'),

  cleanExpiredTokens: db.prepare("DELETE FROM upload_tokens WHERE expires_at < datetime('now') OR used = 1"),

  getSettings: db.prepare('SELECT * FROM settings WHERE guild_id = ?'),

  upsertSettings: db.prepare(`
    INSERT INTO settings (guild_id, allowed_upload_roles)
    VALUES (?, ?)
    ON CONFLICT(guild_id) DO UPDATE SET
      allowed_upload_roles = excluded.allowed_upload_roles
  `),
};

module.exports = { db, queries };
