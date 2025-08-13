module.exports = {
  name: 'rolecr',
  description: 'Crea un nuovo ruolo con colore specifico',
  
  async execute(message, args, client) {
    if (args.length < 2) {
      return message.reply('❌ Usa: `!rolecr #codicecolore nome ruolo`');
    }

    const colore = args[0];
    const nomeRuolo = args.slice(1).join(' ');

    // Validate hex color format
    if (!/^#([0-9A-F]{6})$/i.test(colore)) {
      return message.reply('❌ Il colore deve essere in formato esadecimale, es: #FF0000');
    }

    try {
      const nuovoRuolo = await message.guild.roles.create({
        name: nomeRuolo,
        color: colore,
        reason: `Ruolo creato da ${message.author.tag} con comando !rolecr`
      });

      message.channel.send(`✅ Ruolo creato: <@&${nuovoRuolo.id}> con colore ${colore}`);
    } catch (error) {
      console.error(error);
      message.reply('❌ Errore durante la creazione del ruolo.');
    }
  }
};
