
const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'unmute',
  data: new SlashCommandBuilder()
    .setName('unmute')
    .setDescription('Rimuove il timeout da un utente')
    .addUserOption(option =>
      option.setName('utente')
        .setDescription('Utente da smutare')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ModerateMembers),
  
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
      return await interaction.reply({ 
        content: '❌ Non hai i permessi per smutare gli utenti!', 
        ephemeral: true 
      });
    }

    const target = interaction.options.getMember('utente');

    if (!target) {
      return await interaction.reply({ 
        content: '❌ Utente non trovato nel server!', 
        ephemeral: true 
      });
    }

    if (!target.moderatable) {
      return await interaction.reply({ 
        content: '❌ Non posso smutare questo utente!', 
        ephemeral: true 
      });
    }

    try {
      await target.timeout(null);
      await interaction.reply(`🔊 <@${target.user.id}> smutato con successo!`);
    } catch (error) {
      console.error('Errore unmute:', error);
      await interaction.reply({ 
        content: '❌ Errore nello smutare l\'utente!', 
        ephemeral: true 
      });
    }
  }
};
