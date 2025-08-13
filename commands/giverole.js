const { PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'giverole',
  description: 'Assegna un ruolo ad un utente',
  
  async execute(message, args, client) {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return message.reply('❌ Non hai il permesso per assegnare ruoli.');
    }

    const member = message.mentions.members.first();
    const ruolo = message.mentions.roles.first();

    if (!member || !ruolo) {
      return message.reply('❌ Uso: `!giverole @utente @ruolo`');
    }

    try {
      await member.roles.add(ruolo);
      message.reply(`✅ Ruolo ${ruolo.name} assegnato a ${member.user.username}.`);
    } catch (err) {
      console.error(err);
      message.reply('❌ Errore durante l\'assegnazione del ruolo.');
    }
  }
};
