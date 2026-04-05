const { Client, GatewayIntentBits, Collection, Events, MessageFlags } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('../utils/config');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if (command.data && command.execute) {
    client.commands.set(command.data.name, command);
    if (Array.isArray(command.slashAliases)) {
      for (const alias of command.slashAliases) {
        client.commands.set(alias.name, command);
      }
    }
  }
}

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) {
    try {
      await interaction.reply({
        content:
          'That slash command is not available. Use **`/ut`** or **`/upload-torrent`** for a P2P link, or run **`/vault-settings`**. Redeploy commands if you just updated the bot.',
        flags: MessageFlags.Ephemeral,
      });
    } catch {
      // Already acknowledged or expired
    }
    return;
  }

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(`[Command Error] ${interaction.commandName}:`, error);
    try {
      const reply = { content: 'Something went wrong executing that command.', flags: MessageFlags.Ephemeral };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply);
      } else {
        await interaction.reply(reply);
      }
    } catch {
      // Interaction expired or already handled — nothing we can do
    }
  }
});

const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(f => f.endsWith('.js'));

for (const file of eventFiles) {
  const event = require(path.join(eventsPath, file));
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
}

function startBot() {
  return client.login(config.discord.token);
}

module.exports = { client, startBot };
