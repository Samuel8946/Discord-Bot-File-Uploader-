const { Events } = require('discord.js');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    console.log(`[VaultBot] Logged in as ${client.user.tag}`);
    console.log(`[VaultBot] Serving ${client.guilds.cache.size} server(s)`);
    console.log(
      '[VaultBot] Private upload links: /ut (slash). !ut is a reminder only. Keep Message Content Intent on. Redeploy slash commands after updates.'
    );
  },
};
