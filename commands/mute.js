
const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'mute',
  description: 'Mette in timeout un utente',
  
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Mette in timeout un utente')
    .addUserOption(option =>
      option.setName('utente')
        .setDescription('Utente da mutare')
        .setRequired(true))
    .addIntegerOption(option =>
      option.setName('minuti')
        .setDescription('Durata del mute')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('motivo')
        .setDescription('Motivo del mute')
        .setRequired(false))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ModerateMembers),

  async execute(interaction, client) {
    const target = interaction.options.getMember('utente');
    const minuti = interaction.options.getInteger('minuti');
    const motivo = interaction.options.getString('motivo') || 'Nessun motivo fornito';

    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
      return interaction.reply({ 
        content: '❌ Non hai i permessi per moderare membri.', 
        ephemeral: true 
      });
    }

    if (!target || !target.moderatable) {
      return interaction.reply({ 
        content: '❌ Non posso mutare questo utente (gerarchia ruoli o permessi).', 
        ephemeral: true 
      });
    }

    if (minuti < 1 || minuti > 40320) { // Max 28 giorni
      return interaction.reply({ 
        content: '❌ La durata deve essere tra 1 minuto e 40320 minuti (28 giorni).', 
        ephemeral: true 
      });
    }

    try {
      await target.timeout(minuti * 60 * 1000, motivo);
      await interaction.reply(`🔇 <@${target.user.id}> è stato mutato per ${minuti} minuti.\n📝 Motivo: ${motivo}`);
    } catch (error) {
      console.error('Errore durante mute:', error);
      await interaction.reply({ 
        content: '❌ Errore durante l\'applicazione del mute.', 
        ephemeral: true 
      });
    }
  }
};
