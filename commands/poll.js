
const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  name: 'poll',
  description: 'Crea un sondaggio con fino a 5 opzioni',
  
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

  async execute(interaction, client) {
    const question = interaction.options.getString('domanda');
    const option1 = interaction.options.getString('opzione1');
    const option2 = interaction.options.getString('opzione2');
    const option3 = interaction.options.getString('opzione3');
    const option4 = interaction.options.getString('opzione4');
    const option5 = interaction.options.getString('opzione5');

    let pollMessage = `📊 **Sondaggio**\n\n❓ ${question}\n\n`;
    const reactions = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
    const options = [option1, option2, option3, option4, option5].filter(option => option);

    if (options.length < 2) {
      return interaction.reply({
        content: '❌ Devi fornire almeno 2 opzioni per il sondaggio.',
        ephemeral: true
      });
    }

    for (let i = 0; i < options.length; i++) {
      pollMessage += `${reactions[i]} ${options[i]}\n`;
    }

    try {
      const reply = await interaction.reply({ 
        content: pollMessage, 
        fetchReply: true 
      });

      for (let i = 0; i < options.length; i++) {
        await reply.react(reactions[i]);
      }
    } catch (error) {
      console.error('Errore nella creazione del poll:', error);
      await interaction.followUp({
        content: '❌ Errore durante la creazione del sondaggio.',
        ephemeral: true
      });
    }
  }
};
