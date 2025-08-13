const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { saveReactionRole } = require('../utils/database');

const colorMap = {
  red: ButtonStyle.Danger,
  green: ButtonStyle.Success,
  blurple: ButtonStyle.Primary,
  blue: ButtonStyle.Primary,
  gray: ButtonStyle.Secondary,
  grey: ButtonStyle.Secondary,
  yellow: ButtonStyle.Primary,
};

module.exports = {
  name: 'reactrole',
  description: 'Crea un sistema di reaction roles con bottoni',
  
  async execute(message, args, client) {
    const withoutCmd = message.content.slice('!reactrole'.length).trim();
    
    if (!withoutCmd.includes('|')) {
      return message.reply('❌ Formato errato. Usa:\n`!reactrole titolo | emoji ruolo [colore]`');
    }

    const [titolo, optionsRaw] = withoutCmd.split('|').map(s => s.trim());
    if (!titolo || !optionsRaw) {
      return message.reply('❌ Titolo o opzioni mancanti.');
    }

    let lines = optionsRaw.split('\n').filter(l => l.trim().length > 0);
    if (lines.length === 0) {
      lines = optionsRaw.split(' ').filter(l => l.trim().length > 0);
    }

    if (lines.length === 1) {
      const parts = lines[0].split(/\s+/);
      lines = [];
      for (let i = 0; i < parts.length;) {
        let trio = parts.slice(i, i + 3);
        if (trio.length < 2) break;
        lines.push(trio.join(' '));
        i += trio.length;
      }
    }

    const items = [];

    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length < 2) {
        return message.reply(`❌ Riga malformattata: "${line}". Usa: emoji ruolo [colore]`);
      }
      
      const emoji = parts[0];
      const ruoloRaw = parts[1];
      const coloreRaw = parts[2] || '';

      const ruoloId = ruoloRaw.match(/^<@&(\d+)>$/)?.[1] || ruoloRaw;
      const ruolo = message.guild.roles.cache.get(ruoloId);
      if (!ruolo) {
        return message.reply(`❌ Ruolo "${ruoloRaw}" non trovato.`);
      }

      const colore = coloreRaw.toLowerCase();
      const buttonStyle = colorMap[colore] ?? ButtonStyle.Secondary;

      items.push({ emoji, ruolo, buttonStyle });
    }

    // Create embed
    const embed = new EmbedBuilder()
      .setTitle(`📌 ${titolo}`)
      .setDescription(
        `📖 **Clicca un bottone per aggiungere/rimuovere il ruolo corrispondente**\n\n` +
        items.map(i => `${i.emoji} ➜ <@&${i.ruolo.id}>`).join('\n')
      )
      .setColor('Blue');

    // Create button rows
    const rows = [];
    for (let i = 0; i < items.length; i += 5) {
      const slice = items.slice(i, i + 5);
      const actionRow = new ActionRowBuilder();
      for (const item of slice) {
        const button = new ButtonBuilder()
          .setCustomId(`rr_${item.ruolo.id}`)
          .setLabel(item.emoji)
          .setStyle(item.buttonStyle);
        actionRow.addComponents(button);
      }
      rows.push(actionRow);
    }

    const sentMsg = await message.channel.send({ embeds: [embed], components: rows });

    // Save to database
    saveReactionRole(message.guild.id, sentMsg.id, {
      channelId: message.channel.id,
      roles: items.map(i => ({ roleId: i.ruolo.id })),
    });

    message.reply('✅ Reaction role creato con successo!');
  }
};
