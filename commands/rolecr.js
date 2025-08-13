
const { SlashCommandBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  name: 'rolecr',
  description: 'Crea un nuovo ruolo con colore specifico',
  
  data: new SlashCommandBuilder()
    .setName('rolecr')
    .setDescription('Crea un nuovo ruolo con colore specifico')
    .addStringOption(option =>
      option.setName('colore')
        .setDescription('Colore in formato esadecimale (es: #FF0000)')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('nome')
        .setDescription('Nome del nuovo ruolo')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageRoles),

  async execute(interaction, client) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return interaction.reply({ content: '❌ Non hai il permesso per creare ruoli.', ephemeral: true });
    }

    let colore = interaction.options.getString('colore');
    const nomeRuolo = interaction.options.getString('nome');

    // Validate hex color format
    if (!colore.startsWith('#')) colore = `#${colore}`;
    if (!/^#[0-9A-F]{6}$/i.test(colore)) {
      return interaction.reply({ 
        content: '❌ Il colore deve essere in formato esadecimale, es: #FF0000', 
        ephemeral: true 
      });
    }

    try {
      const nuovoRuolo = await interaction.guild.roles.create({
        name: nomeRuolo,
        color: colore,
        reason: `Ruolo creato da ${interaction.user.tag} con comando slash /rolecr`
      });

      await interaction.reply(`✅ Ruolo creato: <@&${nuovoRuolo.id}> con colore ${colore}`);
    } catch (error) {
      console.error(error);
      await interaction.reply({ content: '❌ Errore durante la creazione del ruolo.', ephemeral: true });
    }
  }
};
