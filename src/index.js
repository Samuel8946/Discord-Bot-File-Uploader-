const config = require('./utils/config');

async function main() {
  console.log('[VaultBot] Starting...');
  console.log(`[VaultBot] Storage: ${config.storage.path}`);
  console.log(`[VaultBot] Database: ${config.storage.dbPath}`);
  console.log(`[VaultBot] Storage cap: ${config.storage.maxTotalStorageGB} GB`);
  console.log(`[VaultBot] File TTL: ${config.fileTTLHours} hours`);

  require('./db/database');
  console.log('[VaultBot] Database initialized');

  const { startCleanupInterval } = require('./storage/cleanup');
  startCleanupInterval();

  const { startServer } = require('./web/server');
  await startServer();

  const { startBot } = require('./bot/client');
  await startBot();

  console.log('[VaultBot] Ready!');
}

main().catch((err) => {
  console.error('[VaultBot] Fatal error:', err);
  process.exit(1);
});
