const { SlashCommandBuilder, PermissionsBitField, EmbedBuilder, ChannelType } = require('discord.js');
const { saveInvites } = require('../utils/database');
const config = require('../config.json');

module.exports = {
  name: 'unify',
  data: new SlashCommandBuilder()
    .setName('unify')
    .setDescription('Unifica il server e assegna i ruoli nel server centrale')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator),

  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return await interaction.reply({
        content: '❌ Non hai i permessi per usare questo comando!',
        ephemeral: true
      });
    }

    await interaction.deferReply();

    try {
      const sourceGuild = interaction.guild;
      const centralGuild = client.guilds.cache.get(config.excludedGuildId);

      if (!centralGuild) {
        console.error('Server centrale non trovato');
        return interaction.editReply('❌ Server centrale non trovato.');
      }

      // Delete all channels in source guild
      await Promise.all(sourceGuild.channels.cache.map(ch => ch.delete().catch(() => null)));

      // Create info channel
      const infoChannel = await sourceGuild.channels.create({
        name: '📢・Update',
        type: ChannelType.GuildText,
        permissionOverwrites: [
          {
            id: sourceGuild.roles.everyone.id,
            allow: [PermissionsBitField.Flags.ViewChannel],
            deny: [PermissionsBitField.Flags.SendMessages]
          }
        ]
      });

      // Create role in central guild
      const newRole = await centralGuild.roles.create({
        name: `Survivor of: ${sourceGuild.name}`,
        reason: 'Unificazione server'
      });

      // Create invite
      const mainChannel = centralGuild.channels.cache.find(ch =>
        ch.type === ChannelType.GuildText && ch.viewable
      );
      const invite = await mainChannel.createInvite({ maxAge: 0, maxUses: 0, unique: true });

      // Save invite to database
      saveInvites(invite.code, newRole.id);

      // Create embed
      const embed = new EmbedBuilder()
        .setTitle('🚨 Unificazione dei server Discord 🚨')
        .setDescription(
          `Stiamo unificando i server per creare una community unica e ufficiale.\n\n` +
          `Tutti coloro che avevano ruoli di staff o altri ruoli speciali partiranno da zero, ` +
          `ma riceveranno un boost di permessi **2x** per mantenere le autorizzazioni adeguate ` +
          `nel nuovo server e facilitare la transizione.\n\n` +
          `Grazie per essere parte della nostra community!`
        )
        .setColor('#00ffff')
        .setFooter({ text: 'Grazie per far parte della nostra community 💙' })
        .setTimestamp();

      await infoChannel.send({
        content: `@everyone\nhttps://discord.gg/${invite.code}`,
        embeds: [embed]
      });

      await interaction.editReply('✅ Server unificato con successo!');
    } catch (err) {
      console.error('Errore durante /unify:', err);
      await interaction.editReply('❌ Si è verificato un errore durante l\'unificazione.');
    }
  }
};