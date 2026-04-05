const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { canUpload } = require('../../utils/permissions');
const { createUploadToken } = require('../../utils/tokenGenerator');
const config = require('../../utils/config');

function buildP2PUploadEmbed(userId, username, guildId, channelId) {
  const { token, expiresAt } = createUploadToken(userId, username, guildId, channelId, 'torrent');
  const uploadUrl = `${config.web.baseUrl}/upload/${token}`;
  const expiryTime = Math.floor(new Date(expiresAt).getTime() / 1000);

  return new EmbedBuilder()
    .setTitle('P2P File Share')
    .setDescription(
      `Share a file **directly from your browser** - nothing is stored on the server.\n\n` +
        `**[Open Share Portal](${uploadUrl})**\n\n` +
        `Your browser will seed the file via WebTorrent. Keep the tab open while others download.\n` +
        `Link valid until <t:${expiryTime}:f> (one-time use).`
    )
    .setColor(0xfee75c)
    .setFooter({ text: 'VaultBot - Browser P2P (zero server storage)' });
}

function isUtTrigger(content) {
  return /^!ut$/i.test(String(content).trim());
}

async function handleUtMessage(message) {
  if (!isUtTrigger(message.content)) return;

  if (!message.guild) {
    await message.reply('Use **`/ut`** in a server. The upload link is shown only to you.');
    return;
  }

  await message.reply(
    'Discord only allows "only you can see this" replies for **slash commands**. Use **`/ut`** or **`/upload-torrent`** in this channel for your private P2P link.'
  );
}

const slashUt = new SlashCommandBuilder()
  .setName('ut')
  .setDescription('Get a one-time P2P share link (visible only to you in this channel)');

const slashUploadTorrent = new SlashCommandBuilder()
  .setName('upload-torrent')
  .setDescription('Same as /ut: private P2P share link in this channel');

module.exports = {
  data: slashUt,

  /** Same handler; registered under both names for Discord + bot lookup */
  slashAliases: [slashUploadTorrent],

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({
        content: 'Use this command in a server.',
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    let member = interaction.member;
    if (!member) {
      member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    }

    if (!member || !canUpload(member, interaction.guildId)) {
      return interaction.editReply({ content: 'You do not have permission to upload files.' });
    }

    try {
      const embed = buildP2PUploadEmbed(
        interaction.user.id,
        interaction.user.username,
        interaction.guildId,
        interaction.channelId
      );
      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      console.error('[VaultBot] /ut upload-torrent:', err);
      await interaction.editReply({
        content: 'Could not create an upload link. Check bot logs and try again.',
      });
    }
  },

  handleUtMessage,
};
