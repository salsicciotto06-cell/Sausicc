
const { RAID_DETECTION } = require('./spamDetection');

// Funzione per inviare DM e log
async function sendDMandLog(user, dmText, message, reason, client) {
  try {
    await user.send(dmText).catch(() => {});
  } catch {}

  try {
    const LOG_CHANNEL_ID = "1402428258229686302";
    const logChannel = await client.channels.fetch(LOG_CHANNEL_ID);
    if (!logChannel || !logChannel.isTextBased()) return;

    await logChannel.send(
      `----------------------
      🗑️ **Messaggio eliminato**\n` +
      `👤 Utente: <@${message.author.id}>\n` +
      `📄 Messaggio: "${message.content}"\n` +
      `❗ Motivo: ${reason}\n` +
      `📅 Canale: <#${message.channel.id}>\n\n
      ----------------------`
    );
  } catch (error) {
    console.error("Errore nel log:", error);
  }
}

// Applica timeout e cleanup messaggi per spam
async function applySpamPunishment(message, reason, client) {
  try {
    // Elimina il messaggio spam
    try {
      await message.delete();
    } catch (deleteErr) {
      console.log("Messaggio già eliminato o non trovato");
    }
    
    const dmText = `⚠️ Il tuo messaggio è stato rimosso per: **${reason}**.\n\n🔴 Messaggio:\n\`${message.content}\`\n\n📝 **Nota**: Il sistema ha rilevato pattern di spam nei tuoi messaggi recenti.`;
    await sendDMandLog(message.author, dmText, message, reason, client);

    // Applica un timeout all'utente per prevenire ulteriori spam
    try {
      await message.member.timeout(RAID_DETECTION.TIMEOUT_DURATION, reason);
      
      // Elimina gli ultimi 5 messaggi dell'utente dal canale se possibile
      try {
        const recentMessages = await message.channel.messages.fetch({ limit: 50 });
        const userMessages = recentMessages.filter(msg => 
          msg.author.id === message.author.id && 
          (Date.now() - msg.createdTimestamp) < 60000 // Ultimi 60 secondi
        );
        
        // Elimina fino a 5 messaggi recenti dell'utente
        const messagesToDelete = Array.from(userMessages.values()).slice(0, 5);
        for (const msgToDelete of messagesToDelete) {
          try {
            await msgToDelete.delete();
          } catch (delErr) {
            console.log("Messaggio già eliminato");
          }
        }
      } catch (fetchErr) {
        console.log("Impossibile recuperare messaggi recenti");
      }
      
      const timeoutMsg = await message.channel.send(`🔇 <@${message.author.id}> è stato messo in timeout per ${RAID_DETECTION.TIMEOUT_DURATION / 60000} minuti per spam confermato.`);
      
      // Elimina il messaggio di conferma dopo 10 secondi
      setTimeout(async () => {
        try {
          await timeoutMsg.delete();
        } catch (err) {
          console.log("Messaggio di timeout già eliminato");
        }
      }, 10000);
      
    } catch (timeoutError) {
      console.error("Errore nel timeout utente:", timeoutError);
    }
  } catch (err) {
    console.error("❌ Errore durante moderazione anti-raid:", err);
  }
}

module.exports = {
  sendDMandLog,
  applySpamPunishment
};
