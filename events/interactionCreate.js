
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
            content: '✅ Ruolo rimosso!',
            ephemeral: true
          });
        } else {
          await member.roles.add(roleId);
          await interaction.reply({
            content: '✅ Ruolo aggiunto!',
            ephemeral: true
          });
        }
      } catch (error) {
        console.error('Error managing reaction role:', error);
        await interaction.reply({
          content: '❌ Errore nella gestione del ruolo.',
          ephemeral: true
        });
      }
    }
  },
};
