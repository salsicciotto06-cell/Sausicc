
const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'giverole',
  description: 'Assegna un ruolo ad un utente',
  
  data: new SlashCommandBuilder()
    .setName('giverole')
    .setDescription('Assegna un ruolo ad un utente')
    .addUserOption(option =>
      option.setName('utente')
        .setDescription('Utente a cui assegnare il ruolo')
        .setRequired(true))
    .addRoleOption(option =>
      option.setName('ruolo')
        .setDescription('Ruolo da assegnare')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageRoles),

  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return interaction.reply({ content: '❌ Non hai il permesso per assegnare ruoli.', ephemeral: true });
    }

    const member = interaction.options.getMember('utente');
    const ruolo = interaction.options.getRole('ruolo');

    if (!member) {
      return interaction.reply({ content: '❌ Utente non trovato nel server.', ephemeral: true });
    }

    if (member.roles.cache.has(ruolo.id)) {
      return interaction.reply({ content: `❌ ${member.user.username} ha già il ruolo ${ruolo.name}.`, ephemeral: true });
    }

    try {
      await member.roles.add(ruolo);
      await interaction.reply(`✅ Ruolo ${ruolo.name} assegnato a ${member.user.username}.`);
    } catch (err) {
      console.error(err);
      await interaction.reply({ content: '❌ Errore durante l\'assegnazione del ruolo.', ephemeral: true });
    }
  }
};
