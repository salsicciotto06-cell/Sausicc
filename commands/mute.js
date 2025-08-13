
const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'mute',
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Mette in timeout un utente')
    .addUserOption(option =>
      option.setName('utente')
        .setDescription('Utente da mutare')
        .setRequired(true))
    .addIntegerOption(option =>
      option.setName('minuti')
        .setDescription('Durata del mute in minuti')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('motivo')
        .setDescription('Motivo del mute')
        .setRequired(false))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ModerateMembers),
  
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
      return await interaction.reply({ 
        content: '❌ Non hai i permessi per mutare gli utenti!', 
        ephemeral: true 
      });
    }

    const target = interaction.options.getMember('utente');
    const minuti = interaction.options.getInteger('minuti');
    const motivo = interaction.options.getString('motivo') || 'Nessun motivo specificato';

    if (!target) {
      return await interaction.reply({ 
        content: '❌ Utente non trovato nel server!', 
        ephemeral: true 
      });
    }

    if (!target.moderatable) {
      return await interaction.reply({ 
        content: '❌ Non posso mutare questo utente!', 
        ephemeral: true 
      });
    }

    if (minuti < 1 || minuti > 40320) { // Max 28 giorni
      return await interaction.reply({ 
        content: '❌ La durata deve essere tra 1 e 40320 minuti (28 giorni)!', 
        ephemeral: true 
      });
    }

    try {
      await target.timeout(minuti * 60 * 1000, motivo);
      await interaction.reply(`🔇 <@${target.user.id}> mutato per ${minuti} minuti.\n**Motivo:** ${motivo}`);
    } catch (error) {
      console.error('Errore mute:', error);
      await interaction.reply({ 
        content: '❌ Errore nel mutare l\'utente!', 
        ephemeral: true 
      });
    }
  }
};
