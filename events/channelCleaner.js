const config = require('../config.json');

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    if (message.author.bot) return;
    
    // Channel cleaner functionality
    const channelId = process.env.CHANNEL_ID;
    const keepMessageId = process.env.KEEP_MESSAGE_ID;
    
    if (!channelId || message.channel.id !== channelId) return;
    if (message.id === keepMessageId) return;

    try {
      await message.delete();
      console.log(`🗑️ Messaggio eliminato automaticamente nel canale ${message.channel.name}`);
    } catch (error) {
      console.error(`❌ Impossibile eliminare messaggio ${message.id}:`, error.message);
    }
  }
};