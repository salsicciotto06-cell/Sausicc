const { saveMessage } = require('../utils/database');
const { 
  trackUserActivity, 
  checkUnmuteProtection, 
  shouldPunishForSpam 
} = require('../utils/spamDetection');
const { sendDMandLog, applySpamPunishment } = require('../utils/moderationActions');
const fs = require('fs');

// Load configuration files
let badWords = [];
let excludedUsers = [];

try {
  badWords = JSON.parse(fs.readFileSync("./data/parolebannate.json", 'utf8'));
} catch (err) {
  console.error("❌ Errore nel caricamento parolebannate.json:", err);
  badWords = [];
}

try {
  excludedUsers = JSON.parse(fs.readFileSync("./data/utenti_esclusi.json", 'utf8'));
} catch (err) {
  console.error("❌ Errore nel caricamento utenti_esclusi.json:", err);
  excludedUsers = [];
}

// Lista degli ID da ESCLUDERE dalla moderazione
const excludedUserIDs = [
  "1398771965266759770", // Test-ata Orange
  "1397853634309656616", // Test-ata Cyano
  "1175509923094863932", // PopCat
  "1370096270957351145", // Chxcco
  "1123340423751008299", // CoralStats
  "510016054391734273", // Counting
  "451379187031343104", // LunaBot
  "513423712582762502", // TTS-Bot
];

const messageCache = new Map();

function hasRepeatedLetters(text) {
  return /(.)\1{9,}/i.test(text);
}

function isAllCaps(text) {
  const letters = text.replace(/[^A-Za-z]/g, "");
  return letters.length >= 5 && letters === letters.toUpperCase();
}

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    if (message.author.bot) return;

    const authorId = message.author.id;

    // Count messages
    saveMessage(authorId);

    // Handle %help command
    if (message.content === '%help') {
      return message.reply('Ah! Pensavi che facesse qualcosa? 😈');
    }

    // Skip moderation for excluded users
    if (excludedUsers.includes(authorId) || excludedUserIDs.includes(authorId)) {
      // Handle prefix commands even for excluded users
      if (message.content.startsWith('!')) {
        const args = message.content.slice(1).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();
        const command = client.commands.get(commandName);
        
        if (command) {
          try {
            await command.execute(message, args, client);
          } catch (error) {
            console.error('Error executing command:', error);
            message.reply('❌ Si è verificato un errore durante l\'esecuzione del comando.');
          }
        }
      }
      return;
    }

    const content = message.content;
    const lowerContent = content.toLowerCase();

    // --- Sistema Anti-Spam Avanzato ---
    // Traccia l'attività dell'utente
    const userData = trackUserActivity(authorId, content);

    // Controlla protezione post-unmute
    const isProtected = checkUnmuteProtection(authorId);

    // Verifica se dovrebbe essere punito per spam
    const spamCheck = shouldPunishForSpam(authorId, userData);
    
    if (spamCheck.shouldPunish) {
      console.log(`🚨 Spam rilevato da ${message.author.tag}: ${spamCheck.reason}`);
      await applySpamPunishment(message, spamCheck.reason, client);
      return; // Esci dopo aver gestito l'anti-spam
    } else if (userData.messages.length > 10) {
      // Log solo se l'utente ha mandato molti messaggi ma non è spam
      console.log(`💬 ${message.author.tag}: ${spamCheck.reason} (${userData.messages.length} messaggi/min)`);
    }

    // --- Controlli di moderazione normale ---
    const isCaps = isAllCaps(content);
    const containsBadWord = badWords.some((word) => lowerContent.includes(word));
    const repeatedLetters = hasRepeatedLetters(content);
    const containsItalicAsterisk = /\*[^*]+\*/.test(content);
    const containsItalicUnderscore = /_[^_]+_/.test(content);

    let isSpam = false;
    const now = Date.now();
    if (messageCache.has(authorId)) {
      const last = messageCache.get(authorId);
      if (last.content === content && now - last.timestamp < 10000) {
        isSpam = true;
      }
    }
    messageCache.set(authorId, { content, timestamp: now });

    // Applica moderazione normale se necessario
    if (isCaps || containsBadWord || repeatedLetters || containsItalicAsterisk || containsItalicUnderscore || isSpam) {
      try {
        await message.delete();

        let reason = "";
        if (isCaps) reason = "Scrittura in tutto MAIUSCOLO";
        else if (containsBadWord) reason = "Uso di parole vietate";
        else if (repeatedLetters) reason = "Lettere ripetute eccessivamente";
        else if (containsItalicAsterisk || containsItalicUnderscore) reason = "Uso di frasi in corsivo";
        else if (isSpam) reason = "Messaggio duplicato";

        const dmText = `⚠️ Il tuo messaggio è stato rimosso per: **${reason}**.\n\n🔴 Messaggio:\n\`${message.content}\``;
        await sendDMandLog(message.author, dmText, message, reason, client);
      } catch (err) {
        console.error("❌ Errore durante moderazione normale:", err);
      }
      return;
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
