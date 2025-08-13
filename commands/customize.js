const { SlashCommandBuilder } = require('discord.js');
const { getUserRole, saveUserRole, deleteUserRole } = require('../utils/customRoles');

module.exports = {
  name: 'customize',
  description: 'Personalizza il tuo ruolo custom',
  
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

  async execute(interaction, client) {
    const member = interaction.member;
    const nome = interaction.options.getString('nome');
    let colore = interaction.options.getString('colore');

    if (!nome && !colore) {
      return interaction.reply({
        content: '❗ Devi fornire almeno il nome o il colore da modificare.',
        ephemeral: true
      });
    }

    // Get or create custom role
    let roleId = getUserRole(member.id);
    let role = roleId ? interaction.guild.roles.cache.get(roleId) : null;

    if (!role) {
      // Create new custom role
      role = await interaction.guild.roles.create({
        name: nome || member.user.username,
        reason: `Ruolo personalizzato per ${member.user.tag}`,
        permissions: [],
      });

      await member.roles.add(role);
      saveUserRole(member.id, role.id);
    }

    const risposta = [];

    if (nome) {
      try {
        await role.setName(nome);
        risposta.push(`✅ Nome cambiato in **${nome}**`);
      } catch {
        risposta.push('❌ Errore cambiando il nome del ruolo (permessi o gerarchia).');
      }
    }

    if (colore) {
      if (!colore.startsWith('#')) colore = `#${colore}`;
      if (!/^#[0-9A-F]{6}$/i.test(colore)) {
        return interaction.reply({
          content: '🎨 Inserisci un colore HEX valido (es. #FF0000).',
          ephemeral: true
        });
      }

      try {
        await role.setColor(colore);
        risposta.push(`🎨 Colore cambiato in **${colore}**`);
      } catch {
        risposta.push('❌ Errore cambiando il colore del ruolo (permessi o gerarchia).');
      }
    }

    await interaction.reply({
      content: risposta.join('\n'),
      ephemeral: true
    });
  }
};