const { Events, EmbedBuilder } = require('discord.js');
const https = require('https');
const http = require('http');
const { saveFileFromBuffer, formatFileSize } = require('../../storage/fileManager');
const { canUpload, getGuildSettings } = require('../../utils/permissions');
const config = require('../../utils/config');

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (message.author.bot) return;
    if (!message.guild) return;
    if (message.attachments.size === 0) return;

    if (!canUpload(message.member, message.guildId)) return;

    const settings = getGuildSettings(message.guildId);
    const maxBytes = (settings.max_file_size_mb || config.storage.maxFileSizeMB) * 1024 * 1024;

    for (const attachment of message.attachments.values()) {
      if (attachment.size > maxBytes) {
        await message.reply({
          content: `\`${attachment.name}\` exceeds the size limit (${formatFileSize(maxBytes)}). Use \`/upload\` for large files.`,
        });
        continue;
      }

      try {
        const buffer = await downloadAttachment(attachment.url);

        const result = await saveFileFromBuffer(buffer, {
          originalName: attachment.name,
          mimeType: attachment.contentType || 'application/octet-stream',
          uploaderId: message.author.id,
          uploaderName: message.author.username,
          channelId: message.channelId,
          guildId: message.guildId,
        });

        const downloadUrl = `${config.web.baseUrl}/download/${result.fileId}`;
        const expiryTs = Math.floor(new Date(result.expiresAt).getTime() / 1000);

        const embed = new EmbedBuilder()
          .setTitle('File Stored in Vault')
          .setDescription(
            `**${attachment.name}**\n` +
            `Size: ${formatFileSize(result.size)}\n\n` +
            `**[Download](${downloadUrl})**\n` +
            `Expires <t:${expiryTs}:R>`
          )
          .setColor(0x57F287)
          .setFooter({ text: `ID: ${result.fileId}` });

        await message.reply({ embeds: [embed] });

        if (settings.auto_delete_messages || config.autoDeleteMessages) {
          try {
            await message.delete();
          } catch {
            // Missing permissions to delete — that's fine
          }
        }
      } catch (error) {
        console.error(`[Upload Error] Failed to save ${attachment.name}:`, error);
        await message.reply({ content: `Failed to store \`${attachment.name}\`. Please try again.` });
      }
    }
  },
};

function downloadAttachment(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    client.get(url, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return downloadAttachment(res.headers.location).then(resolve).catch(reject);
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}
