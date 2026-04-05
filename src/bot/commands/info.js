const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { queries } = require('../../db/database');
const { canDownload } = require('../../utils/permissions');
const { formatFileSize } = require('../../storage/fileManager');
const config = require('../../utils/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('info')
    .setDescription('Get details about a file in the vault')
    .addStringOption(option =>
      option.setName('id')
        .setDescription('The file ID')
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
    }

    if (!canDownload(interaction.member, interaction.guildId)) {
      return interaction.reply({ content: 'You do not have permission to view files.', flags: MessageFlags.Ephemeral });
    }

    const fileId = interaction.options.getString('id');
    const file = queries.getFile.get(fileId);

    if (!file || file.guild_id !== interaction.guildId) {
      return interaction.reply({ content: 'File not found.', flags: MessageFlags.Ephemeral });
    }

    const downloadUrl = `${config.web.baseUrl}/download/${file.id}`;
    const createdTs = Math.floor(new Date(file.created_at).getTime() / 1000);

    const fields = [
      { name: 'Size', value: formatFileSize(file.size_bytes), inline: true },
      { name: 'Type', value: file.mime_type, inline: true },
      { name: 'Downloads', value: String(file.download_count), inline: true },
      { name: 'Uploaded by', value: file.uploader_name, inline: true },
      { name: 'Date', value: `<t:${createdTs}:f>`, inline: true },
    ];

    if (file.expires_at) {
      const expiryTs = Math.floor(new Date(file.expires_at).getTime() / 1000);
      fields.push({ name: 'Expires', value: `<t:${expiryTs}:R>`, inline: true });
    }

    fields.push({ name: 'ID', value: `\`${file.id}\``, inline: false });

    const embed = new EmbedBuilder()
      .setTitle(file.original_name)
      .addFields(fields)
      .setDescription(`**[Download](${downloadUrl})**`)
      .setColor(0x5865F2)
      .setFooter({ text: 'VaultBot — Encrypted at rest' });

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
