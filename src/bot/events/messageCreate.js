const { Events } = require('discord.js');

module.exports = {
  name: Events.MessageCreate,
  async execute() {
    // Auto-capture disabled — files are only stored via /upload or /upload-torrent
  },
};
