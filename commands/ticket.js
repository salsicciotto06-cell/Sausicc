
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionsBitField } = require('discord.js');
const fs = require('fs');

let staffConfig = {};
try {
  staffConfig = JSON.parse(fs.readFileSync('./staff.json', 'utf8'));
} catch (err) {
  console.error('❌ Errore nel caricamento di staff.json:', err);
}

module.exports = {
  name: 'ticket',
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Crea un sistema ticket per assistenza'),

  async execute(interaction) {
    // Verifica che la categoria ticket sia configurata
    if (!staffConfig.ticketCategoryId) {
      return await interaction.reply({
        content: '❌ Sistema ticket non configurato! Contatta un amministratore.',
        ephemeral: true
      });
    }

    const category = interaction.guild.channels.cache.get(staffConfig.ticketCategoryId);
    if (!category) {
      return await interaction.reply({
        content: '❌ Categoria ticket non trovata! Contatta un amministratore.',
        ephemeral: true
      });
    }
    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle('🎫 Sistema Ticket')
      .setDescription('Clicca il pulsante qui sotto per aprire un ticket e ricevere assistenza dallo staff.\n\n📋 **Limite:** 1 ticket attivo per utente\n📁 **Categoria:** ' + category.name)
      .setFooter({ text: 'Sistema Ticket - Assistenza' })
      .setTimestamp();

    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('open_ticket')
          .setLabel('🎫 Apri Ticket')
          .setStyle(ButtonStyle.Primary)
      );

    await interaction.reply({
      embeds: [embed],
      components: [row]
    });
  },
};
