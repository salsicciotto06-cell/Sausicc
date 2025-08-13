
const { SlashCommandBuilder, ChannelType, PermissionsBitField } = require('discord.js');
const fs = require('fs');

let staffConfig = {};
try {
  staffConfig = JSON.parse(fs.readFileSync('./staff.json', 'utf8'));
} catch (err) {
  console.error('❌ Errore nel caricamento di staff.json:', err);
}

module.exports = {
  name: 'tc',
  data: new SlashCommandBuilder()
    .setName('tc')
    .setDescription('Crea un canale hub per chat vocali temporanee')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator),

  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return await interaction.reply({
        content: '❌ Non hai i permessi per usare questo comando!',
        ephemeral: true
      });
    }

    try {
      const categoryId = staffConfig.tempVoiceCategoryId || null;
      const category = categoryId ? interaction.guild.channels.cache.get(categoryId) : null;

      const hubChannel = await interaction.guild.channels.create({
        name: '🔊 Crea Chat Vocale',
        type: ChannelType.GuildVoice,
        parent: category,
        permissionOverwrites: [
          {
            id: interaction.guild.roles.everyone.id,
            allow: [PermissionsBitField.Flags.Connect, PermissionsBitField.Flags.ViewChannel]
          }
        ]
      });

      await interaction.reply({
        content: `✅ Hub per chat vocali temporanee creato: <#${hubChannel.id}>\n\n📝 Quando gli utenti si connettono a questo canale, verrà creata automaticamente una loro chat vocale privata con controlli personalizzati.`,
        ephemeral: true
      });

    } catch (error) {
      console.error('❌ Errore creazione hub:', error);
      await interaction.reply({
        content: '❌ Errore durante la creazione del canale hub.',
        ephemeral: true
      });
    }
  },
};
