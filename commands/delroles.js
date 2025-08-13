const { PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'delroles',
  description: 'Elimina ruoli specificati tramite ID',
  
  async execute(message, args, client) {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return message.reply('❌ Non hai il permesso per eliminare ruoli.');
    }

    if (args.length === 0) {
      return message.reply('⚠️ Devi specificare almeno un ruolo da eliminare.');
    }

    const roleIds = args.map(arg => {
      const match = arg.match(/\d+/);
      return match ? match[0] : null;
    }).filter(id => id !== null);

    const deletedRoles = [];

    for (const roleId of roleIds) {
      const role = message.guild.roles.cache.get(roleId);
      if (!role) {
        await message.channel.send(`❌ Ruolo con ID \`${roleId}\` non trovato.`);
        continue;
      }

      try {
        await role.delete(`Eliminato da ${message.author.tag} tramite comando`);
        deletedRoles.push(role.name);
      } catch (error) {
        console.error(`Errore eliminando ruolo ${role.name}:`, error);
        await message.channel.send(`⚠️ Errore nel cancellare il ruolo \`${role.name}\`.`);
      }
    }

    if (deletedRoles.length > 0) {
      await message.channel.send(`✅ Ruoli eliminati: ${deletedRoles.join(', ')}`);
    }
  }
};