const express = require('express');
const { queries } = require('../../db/database');
const { getDecryptStream, formatFileSize } = require('../../storage/fileManager');

const router = express.Router();

router.get('/:id', (req, res) => {
  const file = queries.getFile.get(req.params.id);

  if (!file) {
    return res.status(404).send(notFoundPage());
  }

  if (file.expires_at && new Date(file.expires_at) < new Date()) {
    return res.status(410).send(expiredFilePage());
  }

  try {
    queries.incrementDownloads.run(file.id);

    res.setHeader('Content-Type', file.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.original_name)}"`);
    res.setHeader('Content-Length', file.size_bytes);

    const stream = getDecryptStream(file);
    stream.pipe(res);
    stream.on('error', (err) => {
      console.error('[Download] Decryption error:', err);
      if (!res.headersSent) {
        res.status(500).send('Error decrypting file.');
      }
    });
  } catch (error) {
    console.error('[Download] Error:', error);
    res.status(500).send('File could not be retrieved.');
  }
});

function notFoundPage() {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Not Found — VaultBot</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a2e; color: #e0e0e0;
    display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
  .box { text-align: center; padding: 3rem; }
  h1 { color: #ed4245; }
  p { color: #a0a0b0; }
</style></head><body>
<div class="box"><h1>File Not Found</h1><p>This file may have been deleted or the link is invalid.</p></div>
</body></html>`;
}

function expiredFilePage() {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>File Expired — VaultBot</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a2e; color: #e0e0e0;
    display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
  .box { text-align: center; padding: 3rem; }
  h1 { color: #ed4245; }
  p { color: #a0a0b0; }
</style></head><body>
<div class="box"><h1>File Expired</h1><p>This file has expired and been removed from the vault.</p></div>
</body></html>`;
}

module.exports = router;
