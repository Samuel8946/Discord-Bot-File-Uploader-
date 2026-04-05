const { v4: uuidv4 } = require('uuid');
const { queries } = require('../db/database');
const config = require('./config');

function createUploadToken(userId, userName, guildId, channelId, mode = 'direct') {
  const token = uuidv4();
  const expiresAt = new Date(Date.now() + config.uploadTokenExpiryMinutes * 60 * 1000).toISOString();

  queries.insertUploadToken.run(token, userId, userName, guildId, channelId, expiresAt, mode);
  queries.cleanExpiredTokens.run();

  return { token, expiresAt };
}

function validateToken(token) {
  const record = queries.getUploadToken.get(token);
  if (!record) return null;
  if (new Date(record.expires_at) < new Date()) {
    queries.markTokenUsed.run(token);
    return null;
  }
  return record;
}

function consumeToken(token) {
  queries.markTokenUsed.run(token);
}

module.exports = { createUploadToken, validateToken, consumeToken };
