const { Events } = require('discord.js');

module.exports = {
  name: Events.MessageCreate,
  async execute() {
    // Files are shared via /upload-torrent (browser P2P)
  },
};
