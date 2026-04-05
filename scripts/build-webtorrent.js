const esbuild = require('esbuild');
const path = require('path');

esbuild.build({
  entryPoints: [path.join(__dirname, 'webtorrent-entry.js')],
  bundle: true,
  outfile: path.join(__dirname, '../src/web/public/webtorrent-bundle.js'),
  format: 'iife',
  globalName: 'WebTorrentBundle',
  platform: 'browser',
  target: ['chrome90', 'firefox90', 'safari15', 'edge90'],
  minify: true,
  sourcemap: false,
  alias: {
    'events': 'events',
    'path': 'path-browserify',
    'crypto': 'crypto-browserify',
    'stream': 'stream-browserify',
  },
  define: {
    'global': 'globalThis',
    'process.env.NODE_ENV': '"production"',
  },
  inject: [path.join(__dirname, 'shims.js')],
}).then(() => {
  console.log('[Build] webtorrent-bundle.js created successfully');
}).catch((err) => {
  console.error('[Build] Failed:', err);
  process.exit(1);
});
