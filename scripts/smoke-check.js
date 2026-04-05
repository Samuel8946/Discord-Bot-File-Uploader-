#!/usr/bin/env node
/**
 * Loads core modules and verifies slash command registration (no Discord login).
 */
require('../src/utils/config');
require('../src/db/database');

const { client } = require('../src/bot/client');
const names = [...client.commands.keys()].sort();
const expected = ['upload-torrent', 'ut', 'vault-settings'];
const missing = expected.filter((n) => !names.includes(n));
if (missing.length) {
  console.error('[check] Missing commands:', missing.join(', '));
  console.error('[check] Registered:', names.join(', '));
  process.exit(1);
}

console.log('[check] OK: commands', names.join(', '));
process.exit(0);
