const { EmbedBuilder } = require('discord.js');
const { getStoredInvites } = require('../utils/database');
const { getUserRole, saveUserRole } = require('../utils/customRoles');
const config = require('../config.json');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member, client) {
    // Auto-assign roles
    for (const roleId of config.autoRoles) {
      const role = member.guild.roles.cache.get(roleId);
      if (role) {
        try {
          await member.roles.add(role);
        } catch (err) {
          console.error(`❌ Errore nell'assegnazione del ruolo ${roleId}:`, err);
        }
      }
    }

    // Handle invite tracking
    try {
      const cachedInvites = client.invitesCache.get(member.guild.id) || new Map();
      const newInvites = await member.guild.invites.fetch();

      const usedInvite = newInvites.find(inv => {
        const prevUses = cachedInvites.get(inv.code) || 0;
        return inv.uses > prevUses;
      });

      if (usedInvite) {
        const storedInvites = getStoredInvites();
        if (storedInvites[usedInvite.code]) {
          const roleId = storedInvites[usedInvite.code];
          const role = member.guild.roles.cache.get(roleId);
          if (role) {
            await member.roles.add(role);
          } else {
            console.warn(`Ruolo ID non trovato: ${roleId}`);
          }
        }
      }

      // Update invites cache
      client.invitesCache.set(
        member.guild.id,
        new Map(newInvites.map(inv => [inv.code, inv.uses]))
      );
    } catch (err) {
      console.error('Errore gestendo inviti:', err);
    }

    // Send welcome message
    const welcomeChannel = member.guild.channels.cache.get(config.welcomeChannelId);
    if (welcomeChannel) {
      const welcomeEmbed = new EmbedBuilder()
        .setColor('#9b59b6')
        .setTitle('NUOVO MEMBRO! 🎉')
        .setDescription(
          `${member.user} Benvenuto nel server **${member.guild.name}**!\n\n` +
          `Prima di scrivere, ti consigliamo di scegliere dei ruoli personalizzati nella chat <#${config.helpChannel}>.\n\n` +
          `Mi raccomando, leggi anche le regole in <#${config.rulesChannel}>.\n\n` +
          `Ti auguriamo una buona permanenza nel server! 💖`
        )
        .setThumbnail(member.user.displayAvatarURL())
        .setImage('https://cdn.discordapp.com/emojis/1052314377841287218.gif');

      await welcomeChannel.send({ embeds: [welcomeEmbed] });

      // Send temporary ping
      const tempPing = await welcomeChannel.send({ content: `${member}` });
      setTimeout(() => tempPing.delete().catch(() => {}), 1000);
    }

    // Handle custom role reassignment for returning users
    if (member.guild.id === process.env.GUILD_ID) {
      try {
        const roleId = getUserRole(member.id);
        if (roleId) {
          const role = member.guild.roles.cache.get(roleId);
          if (role && !member.roles.cache.has(roleId)) {
            await member.roles.add(role);
            console.log(`✅ Riassegnato ruolo custom a ${member.user.tag}`);
          }
        }
      } catch (error) {
        console.error(`❌ Errore riassegnando ruolo custom a ${member.user.tag}:`, error);
      }
    }
  },
};
