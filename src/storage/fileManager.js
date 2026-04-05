const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const config = require('../utils/config');
const { queries } = require('../db/database');
const { encryptFile, encryptBuffer, createDecryptStream } = require('./encryption');

async function saveFileFromPath(filePath, metadata) {
  const fileId = uuidv4();
  const encryptedName = `${fileId}.enc`;
  const encryptedPath = path.join(config.storage.path, encryptedName);
  const stats = fs.statSync(filePath);

  const { iv, authTag } = await encryptFile(filePath, encryptedPath);

  queries.insertFile.run(
    fileId,
    metadata.originalName,
    encryptedName,
    stats.size,
    metadata.mimeType || 'application/octet-stream',
    metadata.uploaderId,
    metadata.uploaderName,
    metadata.channelId || null,
    metadata.guildId,
    iv,
    authTag
  );

  fs.unlinkSync(filePath);

  return { fileId, size: stats.size };
}

async function saveFileFromBuffer(buffer, metadata) {
  const fileId = uuidv4();
  const encryptedName = `${fileId}.enc`;
  const encryptedPath = path.join(config.storage.path, encryptedName);

  const { encrypted, iv, authTag } = await encryptBuffer(buffer);
  fs.writeFileSync(encryptedPath, encrypted);

  queries.insertFile.run(
    fileId,
    metadata.originalName,
    encryptedName,
    buffer.length,
    metadata.mimeType || 'application/octet-stream',
    metadata.uploaderId,
    metadata.uploaderName,
    metadata.channelId || null,
    metadata.guildId,
    iv,
    authTag
  );

  return { fileId, size: buffer.length };
}

function getDecryptStream(fileRecord) {
  const encryptedPath = path.join(config.storage.path, fileRecord.encrypted_name);
  if (!fs.existsSync(encryptedPath)) {
    throw new Error('File not found on disk');
  }

  const readStream = fs.createReadStream(encryptedPath);
  const decryptStream = createDecryptStream(fileRecord.iv, fileRecord.auth_tag);
  return readStream.pipe(decryptStream);
}

function deleteFileFromDisk(fileRecord) {
  const encryptedPath = path.join(config.storage.path, fileRecord.encrypted_name);
  if (fs.existsSync(encryptedPath)) {
    fs.unlinkSync(encryptedPath);
  }
  queries.deleteFile.run(fileRecord.id);
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

module.exports = { saveFileFromPath, saveFileFromBuffer, getDecryptStream, deleteFileFromDisk, formatFileSize };
