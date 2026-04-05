const express = require('express');
const path = require('path');
const config = require('../utils/config');
const uploadRoutes = require('./routes/upload');
const downloadRoutes = require('./routes/download');
const torrentRoutes = require('./routes/torrent');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/upload', uploadRoutes);
app.use('/download', downloadRoutes);
app.use('/', torrentRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', name: 'VaultBot' });
});

function startServer() {
  return new Promise((resolve) => {
    app.listen(config.web.port, () => {
      console.log(`[VaultBot] Web server running on port ${config.web.port}`);
      console.log(`[VaultBot] Upload portal: ${config.web.baseUrl}/upload/<token>`);
      resolve(app);
    });
  });
}

module.exports = { app, startServer };
