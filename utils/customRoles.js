const fs = require('fs');
const path = require('path');

const rolesFile = path.join(__dirname, '../data/roles.json');

function initializeRolesFile() {
  if (!fs.existsSync(rolesFile)) {
    fs.writeFileSync(rolesFile, JSON.stringify({}, null, 2));
  }
}

function getUserRoles() {
  initializeRolesFile();
  return JSON.parse(fs.readFileSync(rolesFile, 'utf8'));
}

function saveUserRoles(roles) {
  fs.writeFileSync(rolesFile, JSON.stringify(roles, null, 2));
}

function getUserRole(userId) {
  const roles = getUserRoles();
  return roles[userId] || null;
}

function saveUserRole(userId, roleId) {
  const roles = getUserRoles();
  roles[userId] = roleId;
  saveUserRoles(roles);
}

function deleteUserRole(userId) {
  const roles = getUserRoles();
  delete roles[userId];
  saveUserRoles(roles);
}

async function createRoleForAllMembers(guild) {
  await guild.members.fetch();

  for (const member of guild.members.cache.values()) {
    if (member.user.bot) continue;
    
    try {
      let roleId = getUserRole(member.id);
      let role = roleId ? guild.roles.cache.get(roleId) : null;

      if (!role) {
        role = await guild.roles.create({
          name: member.user.username,
          reason: `Ruolo personalizzato per ${member.user.tag}`,
          permissions: [],
        });

        await member.roles.add(role);
        saveUserRole(member.id, role.id);
      }
    } catch (e) {
      console.error(`Errore creando ruolo per ${member.user.tag}:`, e);
    }
  }
}

module.exports = {
  getUserRole,
  saveUserRole,
  deleteUserRole,
  createRoleForAllMembers
};