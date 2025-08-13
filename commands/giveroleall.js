
const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'giveroleall',
  description: 'Assegna un ruolo a tutti i membri del server',
  
  data: new SlashCommandBuilder()
    .setName('giveroleall')
    .setDescription('Assegna un ruolo a tutti i membri del server')
    .addRoleOption(option =>
      option.setName('ruolo')
        .setDescription('Ruolo da assegnare a tutti')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageRoles),

  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return interaction.reply({ content: '❌ Non hai il permesso per assegnare ruoli.', ephemeral: true });
    }

    const ruolo = interaction.options.getRole('ruolo');
    
    await interaction.deferReply();
    
    try {
      const membri = await interaction.guild.members.fetch();
      let assegnati = 0;

      for (const membro of membri.values()) {
        if (!membro.roles.cache.has(ruolo.id) && !membro.user.bot) {
          try {
            await membro.roles.add(ruolo);
            assegnati++;
          } catch (err) {
            console.error(`Errore con ${membro.user.username}:`, err);
          }
        }
      }

      await interaction.followUp(`✅ Ruolo ${ruolo.name} assegnato a ${assegnati} membri.`);
    } catch (error) {
      console.error('Errore in giveroleall:', error);
      await interaction.followUp({ content: '❌ Errore durante l\'assegnazione del ruolo.', ephemeral: true });
    }
  }
};
