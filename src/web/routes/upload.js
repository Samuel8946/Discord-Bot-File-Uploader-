const express = require('express');
const multer = require('multer');
const path = require('path');
const os = require('os');
const { validateToken, consumeToken } = require('../../utils/tokenGenerator');
const { saveFileFromPath, formatFileSize } = require('../../storage/fileManager');
const { seedFile } = require('../../storage/torrentManager');
const { getGuildSettings } = require('../../utils/permissions');
const config = require('../../utils/config');

const router = express.Router();

const storage = multer.diskStorage({
  destination: os.tmpdir(),
  filename: (req, file, cb) => {
    cb(null, `vaultbot-${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.storage.maxFileSizeMB * 1024 * 1024 },
});

router.get('/:token', (req, res) => {
  const tokenRecord = validateToken(req.params.token);
  if (!tokenRecord) {
    return res.status(403).send(expiredPage());
  }

  res.sendFile(path.join(__dirname, '../public/index.html'));
});

router.post('/:token', upload.single('file'), async (req, res) => {
  const tokenRecord = validateToken(req.params.token);
  if (!tokenRecord) {
    return res.status(403).json({ error: 'Upload link has expired or already been used.' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No file provided.' });
  }

  const settings = getGuildSettings(tokenRecord.guild_id);
  const maxBytes = (settings.max_file_size_mb || config.storage.maxFileSizeMB) * 1024 * 1024;

  if (req.file.size > maxBytes) {
    return res.status(413).json({
      error: `File exceeds the size limit of ${formatFileSize(maxBytes)}.`,
    });
  }

  const isTorrent = tokenRecord.mode === 'torrent';

  try {
    if (isTorrent) {
      const torrentResult = await seedFile(req.file.path, req.file.originalname);
      consumeToken(req.params.token);

      const expiryTs = Math.floor(new Date(torrentResult.expiresAt).getTime() / 1000);
      const { client } = require('../../bot/client');
      try {
        const channel = await client.channels.fetch(tokenRecord.channel_id);
        if (channel) {
          const { EmbedBuilder } = require('discord.js');
          const embed = new EmbedBuilder()
            .setTitle('Torrent Available')
            .setDescription(
              `**${req.file.originalname}**\n` +
              `Size: ${formatFileSize(req.file.size)}\n` +
              `Uploaded by: ${tokenRecord.discord_user_name}\n\n` +
              `**Magnet Link:**\n\`\`\`\n${torrentResult.magnetURI}\n\`\`\`\n` +
              `Expires <t:${expiryTs}:R>`
            )
            .setColor(0xFEE75C)
            .setFooter({ text: `Hash: ${torrentResult.infoHash}` });
          await channel.send({ embeds: [embed] });
        }
      } catch (err) {
        console.error('[Web Upload] Could not notify Discord channel:', err.message);
      }

      res.json({
        success: true,
        mode: 'torrent',
        magnetURI: torrentResult.magnetURI,
        infoHash: torrentResult.infoHash,
        size: formatFileSize(req.file.size),
        expiresAt: torrentResult.expiresAt,
      });
    } else {
      const result = await saveFileFromPath(req.file.path, {
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        uploaderId: tokenRecord.discord_user_id,
        uploaderName: tokenRecord.discord_user_name,
        channelId: tokenRecord.channel_id,
        guildId: tokenRecord.guild_id,
      });

      consumeToken(req.params.token);

      const expiryTs = Math.floor(new Date(result.expiresAt).getTime() / 1000);
      const { client } = require('../../bot/client');
      try {
        const channel = await client.channels.fetch(tokenRecord.channel_id);
        if (channel) {
          const downloadUrl = `${config.web.baseUrl}/download/${result.fileId}`;
          const { EmbedBuilder } = require('discord.js');
          const embed = new EmbedBuilder()
            .setTitle('File Stored in Vault')
            .setDescription(
              `**${req.file.originalname}**\n` +
              `Size: ${formatFileSize(result.size)}\n` +
              `Uploaded by: ${tokenRecord.discord_user_name}\n\n` +
              `**[Download](${downloadUrl})**\n` +
              `Expires <t:${expiryTs}:R>`
            )
            .setColor(0x57F287)
            .setFooter({ text: `ID: ${result.fileId}` });
          await channel.send({ embeds: [embed] });
        }
      } catch (err) {
        console.error('[Web Upload] Could not notify Discord channel:', err.message);
      }

      res.json({
        success: true,
        mode: 'direct',
        fileId: result.fileId,
        size: formatFileSize(result.size),
        downloadUrl: `${config.web.baseUrl}/download/${result.fileId}`,
        expiresAt: result.expiresAt,
      });
    }
  } catch (error) {
    console.error('[Web Upload] Error:', error);
    res.status(500).json({ error: error.message || 'Failed to process file.' });
  }
});

function expiredPage() {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Link Expired — VaultBot</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a2e; color: #e0e0e0;
    display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
  .box { text-align: center; padding: 3rem; }
  h1 { color: #ed4245; }
  p { color: #a0a0b0; }
</style></head><body>
<div class="box"><h1>Link Expired</h1><p>This upload link has expired or has already been used.<br>Use <code>/upload</code> in Discord to get a new one.</p></div>
</body></html>`;
}

module.exports = router;
