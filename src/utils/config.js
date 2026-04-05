const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  discord: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.DISCORD_CLIENT_ID,
  },
  web: {
    port: parseInt(process.env.PORT, 10) || 3000,
    baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  },
  storage: {
    dbPath: path.resolve(__dirname, '../../', process.env.DB_PATH || './data/vaultbot.db'),
  },
  uploadTokenExpiryMinutes: parseInt(process.env.UPLOAD_TOKEN_EXPIRY_MINUTES, 10) || 15,
  p2pShareTTLHours: 24,
};

module.exports = config;
