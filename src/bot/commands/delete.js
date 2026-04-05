const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { queries } = require('../../db/database');
const { canDelete } = require('../../utils/permissions');
const { deleteFileFromDisk, formatFileSize } = require('../../storage/fileManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('delete')
    .setDescription('Delete a file from the vault')
    .addStringOption(option =>
      option.setName('id')
        .setDescription('The file ID to delete')
        .setRequired(true)
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
    }

    const fileId = interaction.options.getString('id');
    const file = queries.getFile.get(fileId);

    if (!file || file.guild_id !== interaction.guildId) {
      return interaction.reply({ content: 'File not found.', flags: MessageFlags.Ephemeral });
    }

    if (!canDelete(interaction.member, file)) {
      return interaction.reply({ content: 'You do not have permission to delete this file.', flags: MessageFlags.Ephemeral });
    }

    deleteFileFromDisk(file);

    const embed = new EmbedBuilder()
      .setTitle('File Deleted')
      .setDescription(
        `**${file.original_name}** (${formatFileSize(file.size_bytes)}) has been removed from the vault.`
      )
      .setColor(0xED4245);

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
