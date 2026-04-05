const fs = require('fs');
const path = require('path');
const config = require('../utils/config');

let client = null;
let WebTorrent = null;
const activeSeeds = new Map();

async function getClient() {
  if (!WebTorrent) {
    WebTorrent = (await import('webtorrent')).default;
  }
  if (!client) {
    client = new WebTorrent({ torrentPort: config.torrent.port });
    client.on('error', (err) => {
      console.error('[Torrent] Client error:', err.message);
    });
  }
  return client;
}

async function seedFile(filePath, originalName) {
  const wt = await getClient();
  const ttlMs = config.torrent.seedHours * 60 * 60 * 1000;

  return new Promise((resolve, reject) => {
    wt.seed(filePath, { name: originalName }, (torrent) => {
      const expiresAt = new Date(Date.now() + ttlMs);

      const seedInfo = {
        infoHash: torrent.infoHash,
        magnetURI: torrent.magnetURI,
        name: originalName,
        filePath,
        expiresAt,
        torrent,
      };

      activeSeeds.set(torrent.infoHash, seedInfo);

      const timer = setTimeout(() => {
        destroySeed(torrent.infoHash);
      }, ttlMs);
      seedInfo.timer = timer;

      console.log(`[Torrent] Seeding "${originalName}" for ${config.torrent.seedHours}h | ${torrent.infoHash}`);

      resolve({
        magnetURI: torrent.magnetURI,
        infoHash: torrent.infoHash,
        expiresAt: expiresAt.toISOString(),
      });
    });
  });
}

function destroySeed(infoHash) {
  const seed = activeSeeds.get(infoHash);
  if (!seed) return;

  if (seed.timer) clearTimeout(seed.timer);

  seed.torrent.destroy(() => {
    if (fs.existsSync(seed.filePath)) {
      fs.unlinkSync(seed.filePath);
      console.log(`[Torrent] Deleted temp file for "${seed.name}"`);
    }
    console.log(`[Torrent] Stopped seeding "${seed.name}" | ${infoHash}`);
  });

  activeSeeds.delete(infoHash);
}

function getActiveSeeds() {
  const seeds = [];
  for (const [hash, info] of activeSeeds) {
    seeds.push({
      infoHash: hash,
      name: info.name,
      magnetURI: info.magnetURI,
      expiresAt: info.expiresAt,
      peers: info.torrent.numPeers,
      uploaded: info.torrent.uploaded,
    });
  }
  return seeds;
}

function destroyAll() {
  for (const [hash] of activeSeeds) {
    destroySeed(hash);
  }
  if (client) {
    client.destroy();
    client = null;
  }
}

module.exports = { seedFile, destroySeed, getActiveSeeds, destroyAll };
