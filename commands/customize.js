
const { SlashCommandBuilder } = require('discord.js');
const fs = require('fs');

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

    try {
      // Carica il file roles.json
      const rolesData = JSON.parse(fs.readFileSync('./data/roles.json', 'utf8'));
      
      // Trova l'ID del ruolo personalizzato dell'utente
      const userRoleId = rolesData[interaction.user.id];
      
      if (!userRoleId) {
        return await interaction.reply({
          content: '❌ Non hai un ruolo personalizzabile! Contatta uno staff.',
          ephemeral: true
        });
      }

      // Trova il ruolo nel server
      const customRole = interaction.guild.roles.cache.get(userRoleId);
      
      if (!customRole) {
        return await interaction.reply({
          content: '❌ Il tuo ruolo personalizzato non è stato trovato nel server!',
          ephemeral: true
        });
      }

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
      await interaction.reply(`✅ Ruolo "${customRole.name}" aggiornato con successo!`);
      
    } catch (error) {
      console.error('Errore customize:', error);
      await interaction.reply({
        content: '❌ Errore nell\'aggiornare il ruolo!',
        ephemeral: true
      });
    }
  }
};
