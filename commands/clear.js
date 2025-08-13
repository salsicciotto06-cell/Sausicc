const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'clear',
  description: 'Elimina un numero di messaggi dal canale',
  
  data: new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Elimina un numero di messaggi')
    .addIntegerOption(option =>
      option.setName('amount')
        .setDescription('Numero di messaggi da eliminare (max 100)')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageMessages),

  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
      return interaction.reply({ 
        content: '❌ Non hai il permesso di gestire i messaggi.', 
        ephemeral: true 
      });
    }

    const amount = interaction.options.getInteger('amount');

    if (amount < 1 || amount > 100) {
      return interaction.reply({ 
        content: '⚠️ Puoi eliminare da 1 a 100 messaggi per volta.', 
        ephemeral: true 
      });
    }

    try {
      const fetched = await interaction.channel.messages.fetch({ limit: amount });
      await interaction.channel.bulkDelete(fetched, true);

      await interaction.reply({ 
        content: `🗑️ Ho eliminato ${fetched.size} messaggi!`, 
        ephemeral: true 
      });
    } catch (error) {
      console.error(error);
      await interaction.reply({ 
        content: '❌ Errore durante l\'eliminazione dei messaggi.', 
        ephemeral: true 
      });
    }
  }
};