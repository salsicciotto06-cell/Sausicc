const { PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'giveroleall',
  description: 'Assegna un ruolo a tutti i membri del server',
  
  async execute(message, args, client) {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return message.reply('❌ Non hai il permesso per assegnare ruoli.');
    }

    const ruolo = message.mentions.roles.first();
    if (!ruolo) {
      return message.reply('❌ Uso: `!giveroleall @ruolo`');
    }

    const membri = await message.guild.members.fetch();
    let assegnati = 0;

    for (const membro of membri.values()) {
      if (!membro.roles.cache.has(ruolo.id)) {
        try {
          await membro.roles.add(ruolo);
          assegnati++;
        } catch (err) {
          console.error(`Errore con ${membro.user.username}:`, err);
        }
      }
    }

    message.reply(`✅ Ruolo ${ruolo.name} assegnato a ${assegnati} membri.`);
  }
};
