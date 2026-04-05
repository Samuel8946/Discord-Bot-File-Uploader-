const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { queries } = require('../../db/database');
const { canDownload } = require('../../utils/permissions');
const { formatFileSize } = require('../../storage/fileManager');

const PAGE_SIZE = 10;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('list')
    .setDescription('Browse files in the vault')
    .addIntegerOption(option =>
      option.setName('page')
        .setDescription('Page number')
        .setMinValue(1)
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
    }

    if (!canDownload(interaction.member, interaction.guildId)) {
      return interaction.reply({ content: 'You do not have permission to view files.', flags: MessageFlags.Ephemeral });
    }

    const page = (interaction.options.getInteger('page') || 1) - 1;
    const offset = page * PAGE_SIZE;

    const { count: totalFiles } = queries.getFileCountByGuild.get(interaction.guildId);
    const files = queries.getFilesByGuild.all(interaction.guildId, PAGE_SIZE, offset);

    if (files.length === 0) {
      return interaction.reply({
        content: totalFiles === 0
          ? 'The vault is empty. Upload a file to get started!'
          : 'No files on this page.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const totalPages = Math.ceil(totalFiles / PAGE_SIZE);

    const fileList = files.map((f, i) => {
      const num = offset + i + 1;
      const date = `<t:${Math.floor(new Date(f.created_at).getTime() / 1000)}:d>`;
      const expiry = f.expires_at
        ? ` · expires <t:${Math.floor(new Date(f.expires_at).getTime() / 1000)}:R>`
        : '';
      return `**${num}.** \`${f.original_name}\`\n   ${formatFileSize(f.size_bytes)} · ${f.uploader_name} · ${date}${expiry}\n   ID: \`${f.id}\``;
    }).join('\n\n');

    const embed = new EmbedBuilder()
      .setTitle(`Vault — ${interaction.guild.name}`)
      .setDescription(fileList)
      .setColor(0x5865F2)
      .setFooter({ text: `Page ${page + 1}/${totalPages} · ${totalFiles} files total` });

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
