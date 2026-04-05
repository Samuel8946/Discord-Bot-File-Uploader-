const { Events } = require('discord.js');
const { handleUtMessage } = require('../commands/upload-torrent');

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (message.author.bot) return;
    try {
      await handleUtMessage(message);
    } catch (err) {
      console.error('[VaultBot] messageCreate:', err);
      try {
        await message.reply('Something went wrong. Check bot logs.');
      } catch {
        // Channel may disallow replies or message deleted
      }
    }
  },
};
