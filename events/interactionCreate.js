module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // Handle slash commands
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);

      if (!command) return;

      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error('Error executing slash command:', error);
        await interaction.reply({
          content: '❌ Si è verificato un errore durante l\'esecuzione del comando.',
          ephemeral: true
        });
      }
    }

    // Handle ticket system buttons
    if (interaction.isButton() && (interaction.customId === 'open_ticket' || interaction.customId === 'close_ticket')) {
      const ticketSystem = require('./ticketSystem');
      return await ticketSystem.execute(interaction, client);
    }

    // Handle button interactions (reaction roles)
    if (interaction.isButton() && interaction.customId.startsWith('rr_')) {
      const roleId = interaction.customId.slice(3);
      const member = interaction.member;

      if (!member) {
        return interaction.reply({
          content: '❌ Errore: membro non trovato.',
          ephemeral: true
        });
      }

      const hasRole = member.roles.cache.has(roleId);

      try {
        if (hasRole) {
          await member.roles.remove(roleId);
          await interaction.reply({
            content: `🗑️ Ruolo rimosso.`,
            ephemeral: true
          });
        } else {
          await member.roles.add(roleId);
          await interaction.reply({
            content: `✅ Ruolo aggiunto.`,
            ephemeral: true
          });
        }
      } catch (error) {
        console.error('Errore gestione ruolo:', error);
        await interaction.reply({
          content: '❌ Non posso modificare i tuoi ruoli.',
          ephemeral: true
        });
      }
    }
  },
};