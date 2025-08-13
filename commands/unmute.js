
const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');
const { addUnmuteProtection, RAID_DETECTION } = require('../utils/spamDetection');

module.exports = {
  name: 'unmute',
  description: 'Rimuove il timeout da un utente',
  
  data: new SlashCommandBuilder()
    .setName('unmute')
    .setDescription('Rimuove il timeout da un utente')
    .addUserOption(option =>
      option.setName('utente')
        .setDescription('Utente da smutare')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ModerateMembers),

  async execute(interaction, client) {
    const target = interaction.options.getMember('utente');

    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
      return interaction.reply({ 
        content: '❌ Non hai i permessi per moderare membri.', 
        ephemeral: true 
      });
    }

    if (!target || !target.moderatable) {
      return interaction.reply({ 
        content: '❌ Non posso smutare questo utente (gerarchia ruoli o permessi).', 
        ephemeral: true 
      });
    }

    if (!target.isCommunicationDisabled()) {
      return interaction.reply({ 
        content: '❌ Questo utente non è attualmente mutato.', 
        ephemeral: true 
      });
    }

    try {
      await target.timeout(null);
      
      // Aggiungi protezione post-unmute
      addUnmuteProtection(target.user.id);
      
      await interaction.reply(`🔊 <@${target.user.id}> è stato smutato con successo.\n⚠️ **Protezione attiva**: L'utente dovrà scrivere ${RAID_DETECTION.UNMUTE_PROTECTION_MESSAGES} messaggi prima di poter essere mutato automaticamente di nuovo.`);
    } catch (error) {
      console.error('Errore durante unmute:', error);
      await interaction.reply({ 
        content: '❌ Errore durante la rimozione del mute.', 
        ephemeral: true 
      });
    }
  }
};
