const fs = require('fs');
const path = require('path');

// File paths
const invitesFile = path.join(__dirname, '../data/inviti.json');
const messagesFile = path.join(__dirname, '../data/messaggi.json');
const reactionRolesFile = path.join(__dirname, '../data/reactionRoles.json');

// Initialize databases
function initializeDatabases() {
  const dataDir = path.join(__dirname, '../data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Initialize files if they don't exist
  if (!fs.existsSync(invitesFile)) {
    fs.writeFileSync(invitesFile, JSON.stringify({}, null, 2));
  }
  if (!fs.existsSync(messagesFile)) {
    fs.writeFileSync(messagesFile, JSON.stringify({}, null, 2));
  }
  if (!fs.existsSync(reactionRolesFile)) {
    fs.writeFileSync(reactionRolesFile, JSON.stringify({}, null, 2));
  }
}

// Invites functions
function getStoredInvites() {
  if (fs.existsSync(invitesFile)) {
    return JSON.parse(fs.readFileSync(invitesFile, 'utf8'));
  }
  return {};
}

function saveInvites(inviteCode, roleId) {
  const invites = getStoredInvites();
  invites[inviteCode] = roleId;
  fs.writeFileSync(invitesFile, JSON.stringify(invites, null, 2));
}

// Messages functions
function getMessages() {
  if (fs.existsSync(messagesFile)) {
    return JSON.parse(fs.readFileSync(messagesFile, 'utf8'));
  }
  return {};
}

function saveMessage(userId) {
  const messages = getMessages();
  messages[userId] = (messages[userId] || 0) + 1;
  fs.writeFileSync(messagesFile, JSON.stringify(messages, null, 2));
}

// Reaction roles functions
function getReactionRoles() {
  if (fs.existsSync(reactionRolesFile)) {
    return JSON.parse(fs.readFileSync(reactionRolesFile, 'utf8'));
  }
  return {};
}

function saveReactionRole(guildId, messageId, data) {
  const reactionRoles = getReactionRoles();
  if (!reactionRoles[guildId]) reactionRoles[guildId] = {};
  reactionRoles[guildId][messageId] = data;
  fs.writeFileSync(reactionRolesFile, JSON.stringify(reactionRoles, null, 2));
}

// Initialize on module load
initializeDatabases();

module.exports = {
  getStoredInvites,
  saveInvites,
  getMessages,
  saveMessage,
  getReactionRoles,
  saveReactionRole
};
