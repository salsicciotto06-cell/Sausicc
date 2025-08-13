const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'avatar',
  description: 'Mostra l\'avatar di un utente',
  
  async execute(message, args, client) {
    let user = message.mentions.users.first() || message.author;

    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle(`Avatar di ${user.tag}`)
      .setImage(user.displayAvatarURL({ dynamic: false, size: 512, extension: 'png' }))
      .setFooter({ text: 'Powered by il tuo bot' });

    message.channel.send({ embeds: [embed] });
  }
};
