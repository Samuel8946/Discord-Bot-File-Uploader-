const fs = require('fs');
const path = require('path');
const { queries } = require('../db/database');
const config = require('../utils/config');

const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;

function runCleanup() {
  const expired = queries.getExpiredFilesForCleanup.all();
  if (expired.length === 0) return;

  for (const file of expired) {
    const encryptedPath = path.join(config.storage.path, file.encrypted_name);
    if (fs.existsSync(encryptedPath)) {
      fs.unlinkSync(encryptedPath);
    }
    queries.deleteFile.run(file.id);
    console.log(`[Cleanup] Deleted expired file "${file.original_name}" (ID: ${file.id})`);
  }

  console.log(`[Cleanup] Removed ${expired.length} expired file(s)`);
}

function startCleanupInterval() {
  runCleanup();
  setInterval(runCleanup, CLEANUP_INTERVAL_MS);
  console.log(`[VaultBot] Cleanup interval started (every ${CLEANUP_INTERVAL_MS / 60000} minutes)`);
}

module.exports = { startCleanupInterval, runCleanup };
