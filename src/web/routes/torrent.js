const express = require('express');
const path = require('path');
const { validateToken, consumeToken } = require('../../utils/tokenGenerator');
const { formatFileSize } = require('../../storage/fileManager');
const config = require('../../utils/config');

const router = express.Router();

const activeShares = new Map();
const HEARTBEAT_TIMEOUT_MS = 90_000;

setInterval(() => {
  const now = Date.now();
  for (const [id, share] of activeShares) {
    if (share.dead) continue;
    const missedHeartbeat = share.lastHeartbeat && (now - share.lastHeartbeat > HEARTBEAT_TIMEOUT_MS);
    const expired = new Date() > share.expiresAt;
    if (missedHeartbeat || expired) {
      markShareDead(id, missedHeartbeat ? 'Seeder disconnected' : 'Share time limit reached');
    }
  }
}, 30_000);

async function markShareDead(shareId, reason) {
  const share = activeShares.get(shareId);
  if (!share || share.dead) return;
  share.dead = true;

  const { client } = require('../../bot/client');
  const { EmbedBuilder } = require('discord.js');

  try {
    if (share.channelId && share.messageId) {
      const channel = await client.channels.fetch(share.channelId);
      if (channel) {
        const msg = await channel.messages.fetch(share.messageId);
        const embed = new EmbedBuilder()
          .setTitle('P2P Share Ended')
          .setDescription(
            `**${share.fileName}**\n` +
            `Size: ${formatFileSize(share.fileSize)}\n\n` +
            `${reason}. This file is no longer available for download.`
          )
          .setColor(0xED4245)
          .setFooter({ text: 'VaultBot — Share ended' });
        await msg.edit({ embeds: [embed] });
      }
    }
  } catch (err) {
    console.error('[Torrent] Could not update Discord message:', err.message);
  }

  setTimeout(() => activeShares.delete(shareId), 60_000);
}

router.post('/api/torrent/:token', express.json(), async (req, res) => {
  const tokenRecord = validateToken(req.params.token);
  if (!tokenRecord || tokenRecord.mode !== 'torrent') {
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }

  const { magnetURI, fileName, fileSize, fileCount } = req.body;
  if (!magnetURI) {
    return res.status(400).json({ error: 'No magnet URI provided.' });
  }

  const shareId = req.params.token.slice(0, 8);
  const ttlMs = config.p2pShareTTLHours * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);

  activeShares.set(shareId, {
    magnetURI, fileName, fileSize, fileCount: fileCount || 1, expiresAt,
    lastHeartbeat: Date.now(),
    channelId: tokenRecord.channel_id,
    messageId: null,
    dead: false,
  });

  consumeToken(req.params.token);

  const { client } = require('../../bot/client');
  const { EmbedBuilder } = require('discord.js');

  try {
    const channel = await client.channels.fetch(tokenRecord.channel_id);
    if (channel) {
      const downloadUrl = `${config.web.baseUrl}/p2p/${shareId}`;
      const count = fileCount || 1;
      const title = count > 1 ? `P2P Files Available (${count} files)` : 'P2P File Available';

      const embed = new EmbedBuilder()
        .setTitle(title)
        .setDescription(
          `**${fileName}**\n` +
          `Size: ${formatFileSize(fileSize)}` + (count > 1 ? ` (${count} files)` : '') + `\n` +
          `Shared by: ${tokenRecord.discord_user_name}\n\n` +
          `**[Download via P2P](${downloadUrl})**\n\n` +
          `Available while the sharer keeps their browser tab open.`
        )
        .setColor(0xFEE75C)
        .setFooter({ text: 'VaultBot — Browser P2P (nothing stored on server)' });

      const sentMsg = await channel.send({ embeds: [embed] });
      const share = activeShares.get(shareId);
      if (share) share.messageId = sentMsg.id;
    }
  } catch (err) {
    console.error('[Torrent] Could not notify Discord:', err.message);
  }

  res.json({ success: true, shareId });
});

router.post('/api/p2p/:id/heartbeat', express.json(), (req, res) => {
  const share = activeShares.get(req.params.id);
  if (!share || share.dead) return res.json({ alive: false });
  share.lastHeartbeat = Date.now();
  res.json({ alive: true });
});

router.post('/api/p2p/:id/stop', express.json(), (req, res) => {
  markShareDead(req.params.id, 'Seeder stopped sharing');
  res.json({ ok: true });
});

router.get('/api/p2p/:id', (req, res) => {
  const share = activeShares.get(req.params.id);
  if (!share || share.dead || new Date() > share.expiresAt) {
    if (share && !share.dead) markShareDead(req.params.id, 'Share time limit reached');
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
  if (!share || share.dead || new Date() > share.expiresAt) {
    return res.status(410).send(expiredSharePage());
  }
  res.sendFile(path.join(__dirname, '../public/p2p.html'));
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
