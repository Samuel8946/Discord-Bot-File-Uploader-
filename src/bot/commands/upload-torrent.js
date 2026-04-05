const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { canUpload } = require('../../utils/permissions');
const { createUploadToken } = require('../../utils/tokenGenerator');
const config = require('../../utils/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('upload-torrent')
    .setDescription('Share a file via browser P2P — nothing stored on server'),

  async execute(interaction) {
    if (!interaction.guild) {
      return await interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
    }

    if (!canUpload(interaction.member, interaction.guildId)) {
      return await interaction.reply({ content: 'You do not have permission to upload files.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const { token, expiresAt } = createUploadToken(
      interaction.user.id,
      interaction.user.username,
      interaction.guildId,
      interaction.channelId,
      'torrent'
    );

    const uploadUrl = `${config.web.baseUrl}/upload/${token}`;
    const expiryTime = Math.floor(new Date(expiresAt).getTime() / 1000);

    const embed = new EmbedBuilder()
      .setTitle('P2P File Share')
      .setDescription(
        `Share a file **directly from your browser** — nothing is stored on the server.\n\n` +
        `**[Open Share Portal](${uploadUrl})**\n\n` +
        `Your browser will seed the file via WebTorrent. Keep the tab open while others download.\n` +
        `Link valid until <t:${expiryTime}:f> (one-time use).`
      )
      .setColor(0xFEE75C)
      .setFooter({ text: 'VaultBot — Browser P2P (zero server storage)' });

    await interaction.editReply({ embeds: [embed] });
  },
};
