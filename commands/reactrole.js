
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'reactrole',
  data: new SlashCommandBuilder()
    .setName('reactrole')
    .setDescription('Crea un messaggio con reaction roles')
    .addStringOption(option =>
      option.setName('titolo')
        .setDescription('Titolo del messaggio')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('descrizione')
        .setDescription('Descrizione del messaggio')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator),
  
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return await interaction.reply({ 
        content: '❌ Non hai i permessi per creare reaction roles!', 
        ephemeral: true 
      });
    }

    const titolo = interaction.options.getString('titolo');
    const descrizione = interaction.options.getString('descrizione');

    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle(titolo)
      .setDescription(descrizione)
      .setFooter({ text: 'Clicca sui bottoni per ottenere i ruoli!' });

    // Esempio di bottoni per reaction roles
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('rr_example1')
          .setLabel('Ruolo 1')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('rr_example2')
          .setLabel('Ruolo 2')
          .setStyle(ButtonStyle.Secondary)
      );

    await interaction.reply({ 
      embeds: [embed], 
      components: [row],
      content: '✅ Messaggio reaction role creato! Modifica gli ID dei ruoli nel codice per personalizzarlo.' 
    });
  }
};
