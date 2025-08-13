const { ChannelType } = require('discord.js');
const config = require('../config.json');

async function updateMemberCount(client) {
  try {
    const channel = await client.channels.fetch(config.memberCountChannelId);
    if (!channel || channel.type !== ChannelType.GuildVoice) {
      console.error('❌ Canale conteggio membri non trovato o non è un canale vocale.');
      return;
    }

    // Fetch all members
    await channel.guild.members.fetch();

    // Count non-bot members
    const memberCount = channel.guild.members.cache.filter(member => !member.user.bot).size;
    const newName = `Naturals: ${memberCount}`;

    if (channel.name !== newName) {
      await channel.setName(newName);
      console.log(`✅ Aggiornato conteggio membri: ${memberCount}`);
    }
  } catch (err) {
    console.error('❌ Errore aggiornando il voice channel:', err.message);
  }
}

function startMemberCounter(client) {
  // Update immediately
  updateMemberCount(client);
  
  // Update every 10 seconds
  setInterval(() => updateMemberCount(client), 10000);
}

module.exports = {
  startMemberCounter,
  updateMemberCount
};
