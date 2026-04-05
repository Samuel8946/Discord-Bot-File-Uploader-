const express = require('express');
const path = require('path');
const { validateToken, consumeToken } = require('../../utils/tokenGenerator');
const { formatFileSize } = require('../../storage/fileManager');
const config = require('../../utils/config');

const router = express.Router();

const activeShares = new Map();

router.post('/api/torrent/:token', express.json(), async (req, res) => {
  const tokenRecord = validateToken(req.params.token);
  if (!tokenRecord || tokenRecord.mode !== 'torrent') {
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }

  const { magnetURI, fileName, fileSize } = req.body;
  if (!magnetURI) {
    return res.status(400).json({ error: 'No magnet URI provided.' });
  }

  const shareId = req.params.token.slice(0, 8);
  const ttlMs = config.p2pShareTTLHours * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);

  activeShares.set(shareId, { magnetURI, fileName, fileSize, expiresAt });

  setTimeout(() => {
    activeShares.delete(shareId);
  }, ttlMs);

  consumeToken(req.params.token);

  const { client } = require('../../bot/client');
  const { EmbedBuilder } = require('discord.js');

  try {
    const channel = await client.channels.fetch(tokenRecord.channel_id);
    if (channel) {
      const downloadUrl = `${config.web.baseUrl}/p2p/${shareId}`;

      const embed = new EmbedBuilder()
        .setTitle('P2P File Available')
        .setDescription(
          `**${fileName}**\n` +
          `Size: ${formatFileSize(fileSize)}\n` +
          `Shared by: ${tokenRecord.discord_user_name}\n\n` +
          `**[Download via P2P](${downloadUrl})**\n\n` +
          `Available while the sharer keeps their browser tab open.`
        )
        .setColor(0xFEE75C)
        .setFooter({ text: 'VaultBot — Browser P2P (nothing stored on server)' });

      await channel.send({ embeds: [embed] });
    }
  } catch (err) {
    console.error('[Torrent] Could not notify Discord:', err.message);
  }

  res.json({ success: true, shareId });
});

router.get('/api/p2p/:id', (req, res) => {
  const share = activeShares.get(req.params.id);
  if (!share || new Date() > share.expiresAt) {
    activeShares.delete(req.params.id);
    return res.json({ error: 'Share expired or not found.' });
  }
  res.json({
    magnetURI: share.magnetURI,
    fileName: share.fileName,
    fileSize: share.fileSize,
  });
});

router.get('/p2p/:id', (req, res) => {
  const share = activeShares.get(req.params.id);
  if (!share || new Date() > share.expiresAt) {
    activeShares.delete(req.params.id);
    return res.status(410).send(expiredSharePage());
  }
  res.sendFile(path.join(__dirname, '../public/peer-download.html'));
});

function expiredSharePage() {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Share Expired — VaultBot</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0f0f1a; color: #e0e0e0;
    display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
  .box { text-align: center; padding: 3rem; }
  h1 { color: #ed4245; }
  p { color: #a0a0b0; }
</style></head><body>
<div class="box"><h1>Share Expired</h1><p>This P2P share is no longer available. The sharer may have closed their tab or the time limit has passed.</p></div>
</body></html>`;
}

module.exports = router;
