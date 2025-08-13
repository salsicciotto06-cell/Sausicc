const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

module.exports = {
  name: "avatar",
  data: new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Mostra l'avatar di un utente")
    .addUserOption((option) =>
      option
        .setName("utente")
        .setDescription("Utente di cui mostrare l'avatar")
        .setRequired(false),
    ),

  async execute(interaction) {
    const user = interaction.options.getUser("utente") || interaction.user;

    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle(`Avatar di ${user.tag}`)
      .setImage(user.displayAvatarURL({ dynamic: true, size: 512 }))
      .setFooter({ text: "Powered by Test-ata" });

    await interaction.reply({ embeds: [embed] });
  },
};
