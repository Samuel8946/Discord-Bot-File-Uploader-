const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { getGuildSettings } = require('../../utils/permissions');
const { queries } = require('../../db/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('vault-settings')
    .setDescription('View or configure VaultBot settings (admin only)')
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
              { name: 'upload_roles', value: 'allowed_upload_roles' },
            )
        )
        .addStringOption(opt =>
          opt.setName('value')
            .setDescription('Role names (comma-separated), or leave empty for everyone')
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return await interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
    }

    const sub = interaction.options.getSubcommand();
    const settings = getGuildSettings(interaction.guildId);

    if (sub === 'view') {
      const embed = new EmbedBuilder()
        .setTitle('VaultBot Settings')
        .addFields(
          { name: 'Upload roles', value: settings.allowed_upload_roles || 'Everyone', inline: true },
        )
        .setColor(0xFEE75C)
        .setFooter({ text: 'VaultBot — Browser P2P file sharing' });

      return await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (sub === 'set') {
      const key = interaction.options.getString('key');
      const value = interaction.options.getString('value');

      queries.upsertSettings.run(interaction.guildId, key === 'allowed_upload_roles' ? value : settings.allowed_upload_roles);

      return await interaction.reply({
        content: `Updated **${key}** to \`${value}\`.`,
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
