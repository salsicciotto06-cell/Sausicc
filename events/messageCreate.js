const { saveMessage } = require('../utils/database');

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    if (message.author.bot) return;

    // Count messages
    saveMessage(message.author.id);

    // Handle %help command
    if (message.content === '%help') {
      return message.reply('Ah! Pensavi che facesse qualcosa? 😈');
    }

    // Handle prefix commands
    if (!message.content.startsWith('!')) return;

    const args = message.content.slice(1).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName);
    if (!command) return;

    try {
      await command.execute(message, args, client);
    } catch (error) {
      console.error('Error executing command:', error);
      message.reply('❌ Si è verificato un errore durante l\'esecuzione del comando.');
    }
  },
};
