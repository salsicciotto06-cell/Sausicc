const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'customize',
  data: new SlashCommandBuilder()
    .setName('customize')
    .setDescription('Personalizza il tuo ruolo')
    .addStringOption(option =>
      option.setName('nome')
        .setDescription('Nuovo nome del tuo ruolo')
        .setRequired(false))
    .addStringOption(option =>
      option.setName('colore')
        .setDescription('Nuovo colore HEX del tuo ruolo, es. #FF0000')
        .setRequired(false)),

  async execute(interaction) {
    const nome = interaction.options.getString('nome');
    const colore = interaction.options.getString('colore');

    if (!nome && !colore) {
      return await interaction.reply({
        content: '❌ Devi specificare almeno un nome o un colore!',
        ephemeral: true
      });
    }

    // Trova il ruolo personalizzato dell'utente
    const userRoles = interaction.member.roles.cache;
    let customRole = userRoles.find(role =>
      role.name.includes(interaction.user.username) ||
      role.name.includes('custom') ||
      role.position < interaction.guild.roles.highest.position - 5
    );

    if (!customRole) {
      return await interaction.reply({
        content: '❌ Non hai un ruolo personalizzabile!',
        ephemeral: true
      });
    }

    try {
      const updateData = {};
      if (nome) updateData.name = nome;
      if (colore) {
        let colorHex = colore;
        if (!colorHex.startsWith('#')) colorHex = `#${colorHex}`;
        if (!/^#[0-9A-F]{6}$/i.test(colorHex)) {
          return await interaction.reply({
            content: '❌ Colore non valido! Usa formato HEX (#FF0000)',
            ephemeral: true
          });
        }
        updateData.color = colorHex;
      }

      await customRole.edit(updateData);
      await interaction.reply(`✅ Ruolo aggiornato con successo!`);
    } catch (error) {
      console.error('Errore customize:', error);
      await interaction.reply({
        content: '❌ Errore nell\'aggiornare il ruolo!',
        ephemeral: true
      });
    }
  }
};