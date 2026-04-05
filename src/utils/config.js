const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const crypto = require('crypto');
const fs = require('fs');

function ensureEncryptionKey() {
  if (process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length === 64) {
    return process.env.ENCRYPTION_KEY;
  }

  const key = crypto.randomBytes(32).toString('hex');
  const envPath = path.resolve(__dirname, '../../.env');

  if (fs.existsSync(envPath)) {
    let content = fs.readFileSync(envPath, 'utf-8');
    content = content.replace(/^ENCRYPTION_KEY=.*$/m, `ENCRYPTION_KEY=${key}`);
    fs.writeFileSync(envPath, content);
  }

  process.env.ENCRYPTION_KEY = key;
  console.log('[VaultBot] Generated new encryption key and saved to .env');
  return key;
}

const config = {
  discord: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.DISCORD_CLIENT_ID,
  },
  encryption: {
    key: ensureEncryptionKey(),
  },
  web: {
    port: parseInt(process.env.PORT, 10) || 3000,
    baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  },
  storage: {
    path: path.resolve(__dirname, '../../', process.env.STORAGE_PATH || './data/files'),
    dbPath: path.resolve(__dirname, '../../', process.env.DB_PATH || './data/vaultbot.db'),
    maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 2048,
    maxTotalStorageGB: parseInt(process.env.MAX_TOTAL_STORAGE_GB, 10) || 30,
  },
  fileTTLHours: parseInt(process.env.FILE_TTL_HOURS, 10) || 48,
  uploadTokenExpiryMinutes: parseInt(process.env.UPLOAD_TOKEN_EXPIRY_MINUTES, 10) || 15,
  torrent: {
    seedHours: parseInt(process.env.TORRENT_SEED_HOURS, 10) || 2,
    port: parseInt(process.env.TORRENT_PORT, 10) || 6881,
  },
  autoDeleteMessages: process.env.AUTO_DELETE_MESSAGES === 'true',
};

if (!fs.existsSync(config.storage.path)) {
  fs.mkdirSync(config.storage.path, { recursive: true });
}

module.exports = config;
