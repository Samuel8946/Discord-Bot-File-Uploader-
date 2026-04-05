const express = require('express');
const path = require('path');
const { validateToken } = require('../../utils/tokenGenerator');

const router = express.Router();

router.get('/:token', (req, res) => {
  const tokenRecord = validateToken(req.params.token);
  if (!tokenRecord) {
    return res.status(403).send(expiredPage());
  }
  res.sendFile(path.join(__dirname, '../public/p2p.html'));
});

function expiredPage() {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Link Expired — VaultBot</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0f0f1a; color: #e0e0e0;
    display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
  .box { text-align: center; padding: 3rem; }
  h1 { color: #ed4245; }
  p { color: #a0a0b0; }
</style></head><body>
<div class="box"><h1>Link Expired</h1><p>This upload link has expired or has already been used.<br>Use <code>/upload-torrent</code> in Discord to get a new one.</p></div>
</body></html>`;
}

module.exports = router;
