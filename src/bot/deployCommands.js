const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('../utils/config');

const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if (command.data) {
    commands.push(command.data.toJSON());
  }
  if (Array.isArray(command.slashAliases)) {
    for (const alias of command.slashAliases) {
      commands.push(alias.toJSON());
    }
  }
}

const rest = new REST().setToken(config.discord.token);

(async () => {
  try {
    console.log(`[Deploy] Registering ${commands.length} slash commands...`);

    await rest.put(
      Routes.applicationCommands(config.discord.clientId),
      { body: commands },
    );

    console.log('[Deploy] Slash commands registered successfully.');
  } catch (error) {
    console.error('[Deploy] Error:', error);
  }
})();
