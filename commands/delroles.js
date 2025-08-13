
const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'delroles',
  description: 'Elimina ruoli specificati tramite ID',
  
  data: new SlashCommandBuilder()
    .setName('delroles')
    .setDescription('Elimina ruoli specificati tramite ID')
    .addStringOption(option =>
      option.setName('roleids')
        .setDescription('ID dei ruoli da eliminare (separati da virgola)')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageRoles),

  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return interaction.reply({ content: '❌ Non hai il permesso per eliminare ruoli.', ephemeral: true });
    }

    const roleIdsInput = interaction.options.getString('roleids');
    const roleIds = roleIdsInput.split(',').map(id => id.trim()).filter(id => /^\d+$/.test(id));

    if (roleIds.length === 0) {
      return interaction.reply({ content: '⚠️ Devi specificare almeno un ID ruolo valido.', ephemeral: true });
    }

    await interaction.deferReply();
    const deletedRoles = [];

    for (const roleId of roleIds) {
      const role = interaction.guild.roles.cache.get(roleId);
      if (!role) {
        await interaction.followUp(`❌ Ruolo con ID \`${roleId}\` non trovato.`);
        continue;
      }

      try {
        await role.delete(`Eliminato da ${interaction.user.tag} tramite comando slash`);
        deletedRoles.push(role.name);
      } catch (error) {
        console.error(`Errore eliminando ruolo ${role.name}:`, error);
        await interaction.followUp(`⚠️ Errore nel cancellare il ruolo \`${role.name}\`.`);
      }
    }

    if (deletedRoles.length > 0) {
      await interaction.followUp(`✅ Ruoli eliminati: ${deletedRoles.join(', ')}`);
    }
  }
};
