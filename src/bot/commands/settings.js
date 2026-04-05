const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { queries } = require('../../db/database');
const { getGuildSettings } = require('../../utils/permissions');
const { formatFileSize } = require('../../storage/fileManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('vault-settings')
    .setDescription('View or configure vault settings (admin only)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sub =>
      sub.setName('view').setDescription('View current settings')
    )
    .addSubcommand(sub =>
      sub.setName('set')
        .setDescription('Update a setting')
        .addStringOption(opt =>
          opt.setName('key')
            .setDescription('Setting to change')
            .setRequired(true)
            .addChoices(
              { name: 'max_file_size_mb', value: 'max_file_size_mb' },
              { name: 'upload_roles', value: 'allowed_upload_roles' },
              { name: 'download_roles', value: 'allowed_download_roles' },
              { name: 'auto_delete_messages', value: 'auto_delete_messages' },
              { name: 'retention_days', value: 'retention_days' },
            )
        )
        .addStringOption(opt =>
          opt.setName('value')
            .setDescription('New value (role names comma-separated, or a number)')
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
    }

    const sub = interaction.options.getSubcommand();
    const settings = getGuildSettings(interaction.guildId);
    const usage = queries.getStorageUsage.get(interaction.guildId);

    if (sub === 'view') {
      const embed = new EmbedBuilder()
        .setTitle('Vault Settings')
        .addFields(
          { name: 'Max file size', value: `${settings.max_file_size_mb} MB`, inline: true },
          { name: 'Upload roles', value: settings.allowed_upload_roles || 'Everyone', inline: true },
          { name: 'Download roles', value: settings.allowed_download_roles || 'Everyone', inline: true },
          { name: 'Auto-delete messages', value: settings.auto_delete_messages ? 'Yes' : 'No', inline: true },
          { name: 'Retention (days)', value: settings.retention_days ? `${settings.retention_days}` : 'Forever', inline: true },
          { name: 'Storage used', value: `${formatFileSize(usage.total_bytes)} (${usage.file_count} files)`, inline: true },
        )
        .setColor(0x5865F2);

      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (sub === 'set') {
      const key = interaction.options.getString('key');
      const value = interaction.options.getString('value');

      const numericKeys = ['max_file_size_mb', 'auto_delete_messages', 'retention_days'];
      let parsedValue = value;

      if (numericKeys.includes(key)) {
        parsedValue = parseInt(value, 10);
        if (isNaN(parsedValue)) {
          return interaction.reply({ content: `\`${key}\` must be a number.`, flags: MessageFlags.Ephemeral });
        }
      }

      const updated = { ...settings, [key]: parsedValue };
      queries.upsertSettings.run(
        interaction.guildId,
        updated.max_file_size_mb,
        updated.allowed_upload_roles,
        updated.allowed_download_roles,
        updated.auto_delete_messages ? 1 : 0,
        updated.retention_days
      );

      return interaction.reply({
        content: `Updated **${key}** to \`${value}\`.`,
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
