const { PermissionFlagsBits } = require('discord.js');
const { queries } = require('../db/database');

function getGuildSettings(guildId) {
  let settings = queries.getSettings.get(guildId);
  if (!settings) {
    queries.upsertSettings.run(guildId, '');
    settings = queries.getSettings.get(guildId);
  }
  return settings;
}

function parseRoleList(roleString) {
  if (!roleString || roleString.trim() === '') return [];
  return roleString.split(',').map(r => r.trim()).filter(Boolean);
}

function canUpload(member, guildId) {
  if (!member) return false;

  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

  const settings = getGuildSettings(guildId);
  const allowedRoles = parseRoleList(settings.allowed_upload_roles);

  if (allowedRoles.length === 0) return true;

  return member.roles.cache.some(role => allowedRoles.includes(role.id) || allowedRoles.includes(role.name));
}

module.exports = { getGuildSettings, canUpload };
