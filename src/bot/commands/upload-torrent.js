const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { canUpload } = require('../../utils/permissions');
const { createUploadToken } = require('../../utils/tokenGenerator');
const config = require('../../utils/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('upload-torrent')
    .setDescription('Upload a file and share it via torrent (time-limited P2P)'),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
    }

    if (!canUpload(interaction.member, interaction.guildId)) {
      return interaction.reply({ content: 'You do not have permission to upload files.', ephemeral: true });
    }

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
      .setTitle('Torrent Upload Portal')
      .setDescription(
        `Upload a file to share via **peer-to-peer torrent**.\n\n` +
        `**[Open Upload Portal](${uploadUrl})**\n\n` +
        `The file will be seeded for **${config.torrent.seedHours} hour(s)** then automatically removed.\n` +
        `This link expires <t:${expiryTime}:R> and can only be used once.`
      )
      .setColor(0xFEE75C)
      .setFooter({ text: 'VaultBot — Torrent mode (no permanent storage)' });

    try {
      await interaction.user.send({ embeds: [embed] });
      await interaction.reply({ content: 'Check your DMs for the torrent upload link!', ephemeral: true });
    } catch {
      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
