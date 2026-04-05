const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { queries } = require('../../db/database');
const { canDownload } = require('../../utils/permissions');
const { formatFileSize } = require('../../storage/fileManager');
const config = require('../../utils/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('download')
    .setDescription('Download a file from the vault')
    .addStringOption(option =>
      option.setName('id')
        .setDescription('The file ID to download')
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
    }

    if (!canDownload(interaction.member, interaction.guildId)) {
      return interaction.reply({ content: 'You do not have permission to download files.', flags: MessageFlags.Ephemeral });
    }

    const fileId = interaction.options.getString('id');
    const file = queries.getFile.get(fileId);

    if (!file || file.guild_id !== interaction.guildId) {
      return interaction.reply({ content: 'File not found.', flags: MessageFlags.Ephemeral });
    }

    const downloadUrl = `${config.web.baseUrl}/download/${file.id}`;

    const expiryLine = file.expires_at
      ? `**Expires:** <t:${Math.floor(new Date(file.expires_at).getTime() / 1000)}:R>\n`
      : '';

    const embed = new EmbedBuilder()
      .setTitle(file.original_name)
      .setDescription(
        `**Size:** ${formatFileSize(file.size_bytes)}\n` +
        `**Uploaded by:** ${file.uploader_name}\n` +
        `**Date:** <t:${Math.floor(new Date(file.created_at).getTime() / 1000)}:f>\n` +
        `**Downloads:** ${file.download_count}\n` +
        expiryLine + `\n` +
        `**[Download File](${downloadUrl})**`
      )
      .setColor(0x57F287)
      .setFooter({ text: `ID: ${file.id}` });

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
