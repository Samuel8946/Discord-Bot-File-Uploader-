const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { canUpload } = require('../../utils/permissions');
const { createUploadToken } = require('../../utils/tokenGenerator');
const config = require('../../utils/config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('upload')
    .setDescription('Get a link to upload large files to the vault'),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
    }

    if (!canUpload(interaction.member, interaction.guildId)) {
      return interaction.reply({ content: 'You do not have permission to upload files.', flags: MessageFlags.Ephemeral });
    }

    const { token, expiresAt } = createUploadToken(
      interaction.user.id,
      interaction.user.username,
      interaction.guildId,
      interaction.channelId
    );

    const uploadUrl = `${config.web.baseUrl}/upload/${token}`;
    const expiryTime = Math.floor(new Date(expiresAt).getTime() / 1000);

    const embed = new EmbedBuilder()
      .setTitle('Upload Portal')
      .setDescription(
        `Click the link below to upload your file. Max size: **${(config.storage.maxFileSizeMB / 1024).toFixed(0)} GB**.\n\n` +
        `**[Open Upload Portal](${uploadUrl})**\n\n` +
        `Link valid until <t:${expiryTime}:f> (one-time use).`
      )
      .setColor(0x5865F2)
      .setFooter({ text: 'VaultBot — Your files, your server' });

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
