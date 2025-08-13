
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'poll',
  data: new SlashCommandBuilder()
    .setName('poll')
    .setDescription('Crea un sondaggio con fino a 5 opzioni')
    .addStringOption(option =>
      option.setName('domanda')
        .setDescription('La domanda del sondaggio')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('opzione1')
        .setDescription('Prima opzione')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('opzione2')
        .setDescription('Seconda opzione')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('opzione3')
        .setDescription('Terza opzione')
        .setRequired(false))
    .addStringOption(option =>
      option.setName('opzione4')
        .setDescription('Quarta opzione')
        .setRequired(false))
    .addStringOption(option =>
      option.setName('opzione5')
        .setDescription('Quinta opzione')
        .setRequired(false)),
  
  async execute(interaction) {
    const domanda = interaction.options.getString('domanda');
    const opzioni = [
      interaction.options.getString('opzione1'),
      interaction.options.getString('opzione2'),
      interaction.options.getString('opzione3'),
      interaction.options.getString('opzione4'),
      interaction.options.getString('opzione5')
    ].filter(Boolean);

    const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
    
    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle('📊 Sondaggio')
      .setDescription(`**${domanda}**\n\n${opzioni.map((opzione, index) => `${emojis[index]} ${opzione}`).join('\n')}`)
      .setFooter({ text: `Sondaggio creato da ${interaction.user.tag}` })
      .setTimestamp();

    const message = await interaction.reply({ embeds: [embed], fetchReply: true });

    for (let i = 0; i < opzioni.length; i++) {
      await message.react(emojis[i]);
    }
  }
};
