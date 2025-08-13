module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    // Handle slash commands
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      
      // Handle built-in slash commands
      if (interaction.commandName === 'clear') {
        const clearCommand = require('../commands/clear');
        return await clearCommand.execute(interaction, client);
      }
      
      if (interaction.commandName === 'customize') {
        const customizeCommand = require('../commands/customize');
        return await customizeCommand.execute(interaction, client);
      }
      
      if (interaction.commandName === 'delroles') {
        const delrolesCommand = require('../commands/delroles');
        return await delrolesCommand.execute(interaction, client);
      }
      
      if (interaction.commandName === 'giverole') {
        const giveroleCommand = require('../commands/giverole');
        return await giveroleCommand.execute(interaction, client);
      }
      
      if (interaction.commandName === 'giveroleall') {
        const giveroleallCommand = require('../commands/giveroleall');
        return await giveroleallCommand.execute(interaction, client);
      }
      
      if (interaction.commandName === 'rolecr') {
        const rolecrCommand = require('../commands/rolecr');
        return await rolecrCommand.execute(interaction, client);
      }
      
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
