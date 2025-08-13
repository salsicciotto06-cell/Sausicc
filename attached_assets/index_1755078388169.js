require('dotenv').config();
const fs = require("fs");
const {
  Client,
  GatewayIntentBits,
  Partials,
  SlashCommandBuilder,
  PermissionsBitField,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Collection,
} = require("discord.js");

const { REST, Routes } = require('discord.js');
const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;
const HUB_CHANNEL_ID = "1403364500345716746";

// Initialize client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildVoiceStates,
  ],
  partials: [Partials.Channel],
});

// Load configuration files
let badWords = [];
let excludedUsers = [];

try {
  badWords = JSON.parse(fs.readFileSync("./parolebannate.json"));
} catch (err) {
  console.error("❌ Errore nel file parolebannate.json:", err);
}

try {
  excludedUsers = JSON.parse(fs.readFileSync("./utenti_esclusi.json"));
} catch (err) {
  console.error("❌ Errore nel file utenti_esclusi.json:", err);
}

let config = require("./config.json");

const LOG_CHANNEL_ID = "1402428258229686302";
const messageCache = new Map();
const userRooms = new Map(); // For temporary voice rooms

// Anti-raid system
const userActivity = new Map(); // Track user activity for raid detection
const unmuteProtection = new Map(); // Track users who were unmuted and need protection
const RAID_DETECTION = {
  MAX_MESSAGES_PER_MINUTE: 15,
  MAX_SIMILAR_MESSAGES: 3,
  TIMEOUT_DURATION: 5 * 60 * 1000, // 5 minuti
  SIMILARITY_THRESHOLD: 0.8,
  UNMUTE_PROTECTION_MESSAGES: 10, // Messaggi richiesti dopo unmute
  MIN_MESSAGE_LENGTH: 3, // Lunghezza minima per considerare il messaggio valido
  VARIETY_THRESHOLD: 0.7, // Soglia di varietà nei contenuti
};

function hasRepeatedLetters(text) {
  return /(.)\1{9,}/i.test(text);
}

// Funzione per calcolare la similarità tra due stringhe
function calculateSimilarity(str1, str2) {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return 1.0;
  
  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

function levenshteinDistance(str1, str2) {
  const matrix = Array(str2.length + 1).fill().map(() => Array(str1.length + 1).fill(0));
  
  for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
  
  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j - 1][i] + 1,
        matrix[j][i - 1] + 1,
        matrix[j - 1][i - 1] + cost
      );
    }
  }
  
  return matrix[str2.length][str1.length];
}

// Funzione per analizzare la varietà dei contenuti
function analyzeContentVariety(messages) {
  if (messages.length < 3) return 1.0; // Se ci sono pochi messaggi, assume varietà alta
  
  let similarCount = 0;
  let totalComparisons = 0;
  
  for (let i = 0; i < messages.length - 1; i++) {
    for (let j = i + 1; j < messages.length; j++) {
      const similarity = calculateSimilarity(messages[i].content, messages[j].content);
      if (similarity > RAID_DETECTION.SIMILARITY_THRESHOLD) {
        similarCount++;
      }
      totalComparisons++;
    }
  }
  
  return totalComparisons > 0 ? 1 - (similarCount / totalComparisons) : 1.0;
}

// Funzione per verificare se è spam reale
function isRealSpam(userData, currentMessage) {
  // Se ha meno di 5 messaggi, non considerare spam
  if (userData.messages.length < 5) return false;
  
  // Verifica lunghezza dei messaggi
  const shortMessages = userData.messages.filter(msg => msg.content.length < RAID_DETECTION.MIN_MESSAGE_LENGTH);
  if (shortMessages.length > userData.messages.length * 0.8) {
    console.log(`🔍 Possibile spam: troppi messaggi corti`);
    return true;
  }
  
  // Analizza varietà del contenuto
  const variety = analyzeContentVariety(userData.messages);
  if (variety < RAID_DETECTION.VARIETY_THRESHOLD) {
    console.log(`🔍 Possibile spam: varietà contenuto bassa (${variety.toFixed(2)})`);
    return true;
  }
  
  // Verifica messaggi identici consecutivi
  let consecutiveIdentical = 0;
  for (let i = userData.messages.length - 1; i > userData.messages.length - 4 && i > 0; i--) {
    if (userData.messages[i].content === userData.messages[i-1].content) {
      consecutiveIdentical++;
    } else {
      break;
    }
  }
  
  if (consecutiveIdentical >= 2) {
    console.log(`🔍 Possibile spam: ${consecutiveIdentical + 1} messaggi identici consecutivi`);
    return true;
  }
  
  console.log(`✅ Conversazione normale: varietà ${variety.toFixed(2)}, lunghezza media ${(userData.messages.reduce((sum, msg) => sum + msg.content.length, 0) / userData.messages.length).toFixed(1)}`);
  return false;
}

function isAllCaps(text) {
  const letters = text.replace(/[^A-Za-z]/g, "");
  return letters.length >= 5 && letters === letters.toUpperCase();
}

async function sendDMandLog(user, dmText, message, reason) {
  try {
    await user.send(dmText).catch(() => {});
  } catch {}

  try {
    const logChannel = await client.channels.fetch(LOG_CHANNEL_ID);
    if (!logChannel || !logChannel.isTextBased()) return;

    await logChannel.send(
      `----------------------
      🗑️ **Messaggio eliminato**\n` +
      `👤 Utente: <@${message.author.id}>\n` +
      `📄 Messaggio: "${message.content}"\n` +
      `❗ Motivo: ${reason}\n` +
      `📅 Canale: <#${message.channel.id}>\n\n
      ----------------------`,);
  } catch (error) {
    console.error("Errore nel log:", error);
  }
}

client.once("ready", () => {
  console.log(`✅ Bot connesso come ${client.user.tag}`);
});

// Lista degli ID da ESCLUDERE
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

// Voice state update handler for temporary rooms
client.on("voiceStateUpdate", async (oldState, newState) => {
  try {
    // Entra nel canale HUB
    if (newState.channelId === HUB_CHANNEL_ID && oldState.channelId !== HUB_CHANNEL_ID) {
      const guild = newState.guild;
      const member = newState.member;

      const tempVoice = await guild.channels.create({
        name: `🔊 ${member.displayName}`,
        type: 2,
        parent: newState.channel?.parent,
        permissionOverwrites: [
          { id: guild.id, allow: ["Connect", "ViewChannel"] }
        ],
      });

      await member.voice.setChannel(tempVoice);

      const tempText = await guild.channels.create({
        name: `💬 ${member.displayName}`,
        type: 0,
        parent: newState.channel?.parent,
        permissionOverwrites: [
          { id: guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
          { id: member.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
        ],
      });

      userRooms.set(member.id, { voiceId: tempVoice.id, textId: tempText.id });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("rename_room").setLabel("✏️ Rinomina").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("limit_room").setLabel("👥 Limite utenti").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("toggle_privacy").setLabel("🔒 Privacy").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("delete_room").setLabel("🗑️ Elimina").setStyle(ButtonStyle.Danger)
      );

      await tempText.send({
        content: `🎛️ **Ciao ${member}, qui puoi gestire la tua stanza vocale**`,
        components: [row]
      });

      console.log(`📢 Creata stanza vocale: ${tempVoice.name} + canale testuale: ${tempText.name}`);
    }

    // Se la voce si svuota → elimina anche text
    if (oldState.channel && oldState.channel.members.size === 0 && oldState.channelId !== HUB_CHANNEL_ID) {
      const ownerEntry = [...userRooms.entries()].find(([_, data]) => data.voiceId === oldState.channel.id);
      if (ownerEntry) {
        const [userId, data] = ownerEntry;
        const textChannel = oldState.guild.channels.cache.get(data.textId);

        if (textChannel) {
          try { await textChannel.delete(); } 
          catch (err) { if (err.code !== 10003) console.error(err); }
        }
        if (oldState.channel) {
          try { await oldState.channel.delete(); } 
          catch (err) { if (err.code !== 10003) console.error(err); }
        }

        userRooms.delete(userId);
        console.log(`🗑️ Eliminata stanza e chat testuale di ${userId}`);
      }
    }
  } catch (err) {
    console.error("Errore voiceStateUpdate:", err);
  }
});

// Button interaction handler for temporary rooms
client.on("interactionCreate", async (interaction) => {
  if (interaction.isButton()) {
    const userId = interaction.user.id;
    const roomData = userRooms.get(userId);
    if (!roomData) {
      return interaction.reply({ content: "⚠️ Non possiedi nessuna stanza da modificare!", ephemeral: true });
    }

    const voiceChannel = interaction.guild.channels.cache.get(roomData.voiceId);
    const textChannel = interaction.guild.channels.cache.get(roomData.textId);

    if (!voiceChannel || !textChannel) {
      userRooms.delete(userId);
      return interaction.reply({ content: "⚠️ La tua stanza o chat è già stata eliminata.", ephemeral: true });
    }

    try {
      switch (interaction.customId) {
        case "rename_room":
          await interaction.reply({ content: "✏️ Scrivi il nuovo nome della stanza:", ephemeral: true });
          const filter = m => m.author.id === userId;
          const collected = await textChannel.awaitMessages({ filter, max: 1, time: 15000 });
          if (collected.size > 0) {
            const newName = collected.first().content;
            await voiceChannel.setName(newName);
            await interaction.followUp({ content: `✅ Nome cambiato in **${newName}**`, ephemeral: true });
          }
          break;

        case "limit_room":
          await interaction.reply({ content: "👥 Scrivi il numero massimo di utenti (0 = illimitato, max 99):", ephemeral: true });
          const limitCollected = await textChannel.awaitMessages({ filter: m => m.author.id === userId, max: 1, time: 15000 });
          if (limitCollected.size > 0) {
            let limit = parseInt(limitCollected.first().content);
            if (!isNaN(limit) && limit >= 0 && limit <= 99) {
              await voiceChannel.setUserLimit(limit);
              await interaction.followUp({ 
                content: limit === 0 ? `✅ Limite rimosso (illimitato)` : `✅ Limite impostato a **${limit}** utenti`, 
                ephemeral: true 
              });
            } else {
              await interaction.followUp({ content: "❌ Il limite deve essere un numero tra 0 e 99.", ephemeral: true });
            }
          }
          break;

        case "toggle_privacy":
          const isPrivate = voiceChannel.permissionOverwrites.cache.has(interaction.guild.id) &&
            voiceChannel.permissionOverwrites.cache.get(interaction.guild.id).deny.has(PermissionsBitField.Flags.Connect);

          if (isPrivate) {
            await voiceChannel.permissionOverwrites.edit(interaction.guild.id, { Connect: true });
            await interaction.reply({ content: "🔓 La stanza ora è pubblica!", ephemeral: true });
          } else {
            await voiceChannel.permissionOverwrites.edit(interaction.guild.id, { Connect: false });
            await interaction.reply({ content: "🔒 La stanza ora è privata!", ephemeral: true });
          }
          break;

        case "delete_room":
          try {
            await interaction.reply({ content: "🗑️ Eliminazione in corso...", ephemeral: true });

            try { await voiceChannel.delete(); } catch (err) { if (err.code !== 10003) console.error(err); }
            try { await textChannel.delete(); } catch (err) { if (err.code !== 10003) console.error(err); }

            userRooms.delete(userId);

            await interaction.editReply({ content: "🗑️ Stanza e chat testuale eliminate." });
          } catch (err) {
            console.error("Errore delete_room:", err);
            if (!interaction.replied) {
              await interaction.reply({ content: "❌ Si è verificato un errore.", ephemeral: true });
            } else {
              await interaction.editReply({ content: "❌ Si è verificato un errore." });
            }
          }
          break;
      }
    } catch (err) {
      console.error("Errore interactionCreate:", err);
      if (!interaction.replied) {
        await interaction.reply({ content: "❌ Si è verificato un errore.", ephemeral: true });
      }
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'mute') {
    const target = interaction.options.getMember('utente');
    const minuti = interaction.options.getInteger('minuti');
    const motivo = interaction.options.getString('motivo') || 'Nessun motivo fornito';

    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
      return interaction.reply({ content: '❌ Non hai i permessi.', ephemeral: true });
    }

    if (!target || !target.moderatable) {
      return interaction.reply({ content: '❌ Non posso mutare questo utente.', ephemeral: true });
    }

    try {
      await target.timeout(minuti * 60 * 1000, motivo);
      await interaction.reply(`🔇 <@${target.user.id}> mutato per ${minuti} minuti. Motivo: ${motivo}`);
    } catch (error) {
      console.error(error);
      await interaction.reply({ content: '❌ Errore nel mute.', ephemeral: true });
    }
  }

  if (interaction.commandName === 'unmute') {
    const target = interaction.options.getMember('utente');

    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
      return interaction.reply({ content: '❌ Non hai i permessi.', ephemeral: true });
    }

    if (!target || !target.moderatable) {
      return interaction.reply({ content: '❌ Non posso smutare questo utente.', ephemeral: true });
    }

    try {
      await target.timeout(null);
      
      // Aggiungi protezione post-unmute
      unmuteProtection.set(target.user.id, {
        messagesLeft: RAID_DETECTION.UNMUTE_PROTECTION_MESSAGES,
        timestamp: Date.now()
      });
      
      await interaction.reply(`🔊 <@${target.user.id}> smutato con successo. ⚠️ L'utente dovrà scrivere ${RAID_DETECTION.UNMUTE_PROTECTION_MESSAGES} messaggi prima di poter essere mutato automaticamente di nuovo.`);
    } catch (error) {
      console.error(error);
      await interaction.reply({ content: '❌ Errore nel unmute.', ephemeral: true });
    }
  }

  // Comandi autorole
  const guildId = interaction.guild.id;

  if (interaction.commandName === "setautorole") {
    if (!interaction.member.permissions.has("ManageGuild")) {
      return interaction.reply({
        content: "❌ Non hai i permessi per usare questo comando.",
        ephemeral: true,
      });
    }

    const role = interaction.options.getRole("ruolo");

    if (!config.autorole) config.autorole = {};
    if (!Array.isArray(config.autorole[guildId])) config.autorole[guildId] = [];

    if (config.autorole[guildId].includes(role.id)) {
      return interaction.reply({
        content: `ℹ️ Il ruolo **${role.name}** è già presente nella lista dei ruoli automatici.`,
        ephemeral: true,
      });
    }

    config.autorole[guildId].push(role.id);
    fs.writeFileSync("./config.json", JSON.stringify(config, null, 2));

    return interaction.reply(
      `✅ Il ruolo **${role.name}** è stato aggiunto alla lista dei ruoli automatici.`,
    );
  }

  if (interaction.commandName === "listautorole") {
    if (
      !config.autorole ||
      !config.autorole[guildId] ||
      config.autorole[guildId].length === 0
    ) {
      return interaction.reply({
        content:
          "❌ Non ci sono ruoli automatici configurati per questo server.",
        ephemeral: true,
      });
    }

    const roleIds = config.autorole[guildId];
    const roles = roleIds
      .map((id) => interaction.guild.roles.cache.get(id))
      .filter((role) => role);

    if (roles.length === 0) {
      return interaction.reply({
        content:
          "❌ Nessun ruolo valido trovato nella lista dei ruoli automatici.",
        ephemeral: true,
      });
    }

    const roleList = roles
      .map((role) => `- ${role.name} (<@&${role.id}>)`)
      .join("\n");

    return interaction.reply({
      content: `📋 Ruoli automatici per questo server:\n${roleList}`,
      ephemeral: true,
    });
  }

  if (interaction.commandName === "unsetautorole") {
    if (!interaction.member.permissions.has("ManageGuild")) {
      return interaction.reply({
        content: "❌ Non hai i permessi per usare questo comando.",
        ephemeral: true,
      });
    }

    const role = interaction.options.getRole("ruolo");

    if (!config.autorole || !Array.isArray(config.autorole[guildId])) {
      return interaction.reply({
        content: "ℹ️ Nessun ruolo automatico configurato per questo server.",
        ephemeral: true,
      });
    }

    const index = config.autorole[guildId].indexOf(role.id);
    if (index === -1) {
      return interaction.reply({
        content: `ℹ️ Il ruolo **${role.name}** non è nella lista dei ruoli automatici.`,
        ephemeral: true,
      });
    }

    config.autorole[guildId].splice(index, 1);

    if (config.autorole[guildId].length === 0) {
      delete config.autorole[guildId];
    }

    fs.writeFileSync("./config.json", JSON.stringify(config, null, 2));

    return interaction.reply(
      `✅ Il ruolo **${role.name}** è stato rimosso dalla lista dei ruoli automatici.`,
    );
  }

  if (interaction.commandName === 'poll') {
    const question = interaction.options.getString('domanda');
    const option1 = interaction.options.getString('opzione1');
    const option2 = interaction.options.getString('opzione2');
    const option3 = interaction.options.getString('opzione3');
    const option4 = interaction.options.getString('opzione4');
    const option5 = interaction.options.getString('opzione5');

    let pollMessage = `📊 **Sondaggio**\n\n❓ ${question}\n\n`;
    const reactions = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
    const options = [option1, option2, option3, option4, option5].filter(option => option);

    for (let i = 0; i < options.length; i++) {
      pollMessage += `${reactions[i]} ${options[i]}\n`;
    }

    const reply = await interaction.reply({ content: pollMessage, fetchReply: true });

    for (let i = 0; i < options.length; i++) {
      await reply.react(reactions[i]);
    }
  }
});

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;
  const authorId = message.author.id;

  if (excludedUsers.includes(authorId) || excludedUserIDs.includes(authorId)) return;

  const content = message.content;
  const lowerContent = content.toLowerCase();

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

  // --- Nuova logica anti-raid con doppio controllo ---
  if (!userActivity.has(authorId)) {
    userActivity.set(authorId, { messages: [], lastCheckedMinute: Math.floor(Date.now() / (60 * 1000)) });
  }

  const userData = userActivity.get(authorId);
  const currentMinute = Math.floor(Date.now() / (60 * 1000));

  // Pulisci messaggi vecchi di più di un minuto
  userData.messages = userData.messages.filter(msg => (Date.now() - msg.timestamp) < 60 * 1000);

  // Se il minuto corrente è diverso, mantieni solo gli ultimi 20 messaggi per l'analisi
  if (currentMinute !== userData.lastCheckedMinute) {
    userData.lastCheckedMinute = currentMinute;
    // Mantieni solo gli ultimi 20 messaggi per l'analisi della varietà
    if (userData.messages.length > 20) {
      userData.messages = userData.messages.slice(-20);
    }
  }

  // Aggiungi il messaggio corrente con contenuto e timestamp
  userData.messages.push({
    content: content,
    timestamp: Date.now()
  });

  // Controlla protezione post-unmute
  if (unmuteProtection.has(authorId)) {
    const protection = unmuteProtection.get(authorId);
    protection.messagesLeft--;
    
    if (protection.messagesLeft <= 0) {
      unmuteProtection.delete(authorId);
      console.log(`🛡️ Protezione post-unmute rimossa per ${message.author.tag}`);
    } else {
      console.log(`🛡️ ${message.author.tag} ha ancora ${protection.messagesLeft} messaggi di protezione`);
    }
  }

  // Controlla se l'utente ha inviato troppi messaggi in questo minuto
  if (userData.messages.length > RAID_DETECTION.MAX_MESSAGES_PER_MINUTE) {
    // Controlla se l'utente è protetto post-unmute
    if (unmuteProtection.has(authorId)) {
      const protection = unmuteProtection.get(authorId);
      console.log(`🛡️ ${message.author.tag} è protetto da auto-mute (${protection.messagesLeft} messaggi rimanenti)`);
      return; // Non mutare utenti protetti
    }

    // DOPPIO CONTROLLO: Verifica se è spam reale o conversazione normale
    const isSpamDetected = isRealSpam(userData, message);
    
    if (!isSpamDetected) {
      console.log(`💬 ${message.author.tag} sta conversando normalmente, non è spam`);
      return; // Non punire conversazioni normali
    }

    // Se è confermato come spam, procedi con la moderazione
    try {
      // Elimina il messaggio spam
      try {
        await message.delete();
      } catch (deleteErr) {
        console.log("Messaggio già eliminato o non trovato");
      }
      
      let reason = "Spam confermato dopo analisi automatica";
      const dmText = `⚠️ Il tuo messaggio è stato rimosso per: **${reason}**.\n\n🔴 Messaggio:\n\`${message.content}\`\n\n📝 **Nota**: Il sistema ha rilevato pattern di spam nei tuoi messaggi recenti.`;
      await sendDMandLog(message.author, dmText, message, reason);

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
    return; // Esci dopo aver gestito l'anti-raid
  }
  // --- Fine nuova logica anti-raid ---

  // Controlli di moderazione normale (solo se non è stato gestito dall'anti-raid)
  if (
    isCaps ||
    containsBadWord ||
    repeatedLetters ||
    containsItalicAsterisk ||
    containsItalicUnderscore ||
    isSpam
  ) {
    try {
      await message.delete();

      let reason = "";
      if (isCaps) reason = "Scrittura in tutto MAIUSCOLO";
      else if (containsBadWord) reason = "Uso di parole vietate";
      else if (repeatedLetters) reason = "Lettere ripetute eccessivamente";
      else if (containsItalicAsterisk || containsItalicUnderscore)
        reason = "Uso di frasi in corsivo";
      else if (isSpam) reason = "Spam";

      const dmText = `⚠️ Il tuo messaggio è stato rimosso per: **${reason}**.\n\n🔴 Messaggio:\n\`${message.content}\``;
      await sendDMandLog(message.author, dmText, message, reason);
    } catch (err) {
      console.error("❌ Errore durante moderazione:", err);
    }
  }
});

client.on("guildMemberAdd", async (member) => {
  const rolesToAssign = config.autorole?.[member.guild.id];
  if (!Array.isArray(rolesToAssign)) return;

  for (const roleId of rolesToAssign) {
    const role = member.guild.roles.cache.get(roleId);
    if (role) {
      try {
        await member.roles.add(role);
        console.log(`✅ Assegnato ${role.name} a ${member.user.tag}`);
      } catch (err) {
        console.error(`❌ Errore con ${role.name}:`, err.message);
      }
    }
  }
});

// Define slash commands
const commands = [
  new SlashCommandBuilder()
    .setName("mute")
    .setDescription("Mette in timeout un utente")
    .addUserOption((option) =>
      option
        .setName("utente")
        .setDescription("Utente da mutare")
        .setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName("minuti")
        .setDescription("Durata del mute")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("motivo")
        .setDescription("Motivo del mute")
        .setRequired(false),
    ),

  new SlashCommandBuilder()
    .setName("unmute")
    .setDescription("Rimuove il timeout da un utente")
    .addUserOption((option) =>
      option
        .setName("utente")
        .setDescription("Utente da smutare")
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("setautorole")
    .setDescription(
      "Imposta un ruolo da assegnare automaticamente ai nuovi membri",
    )
    .addRoleOption((option) =>
      option
        .setName("ruolo")
        .setDescription("Il ruolo da assegnare automaticamente")
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("unsetautorole")
    .setDescription("Rimuove un ruolo dalla lista dei ruoli automatici")
    .addRoleOption((option) =>
      option
        .setName("ruolo")
        .setDescription("Il ruolo da rimuovere")
        .setRequired(true),
    ),

  new SlashCommandBuilder()
    .setName("listautorole")
    .setDescription(
      "Mostra la lista dei ruoli automatici configurati per questo server",
    ),

  new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Crea un sondaggio con fino a 5 opzioni")
    .addStringOption((option) =>
      option
        .setName("domanda")
        .setDescription("La domanda del sondaggio")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("opzione1")
        .setDescription("Prima opzione")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("opzione2")
        .setDescription("Seconda opzione")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("opzione3")
        .setDescription("Terza opzione")
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName("opzione4")
        .setDescription("Quarta opzione")
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName("opzione5")
        .setDescription("Quinta opzione")
        .setRequired(false),
    ),
].map((command) => command.toJSON());

// Register commands
(async () => {
  try {
    console.log("⏳ Registrazione comandi slash...");
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), {
      body: commands,
    });
    console.log("✅ Comandi registrati con successo.");
  } catch (error) {
    console.error("❌ Errore nella registrazione dei comandi:", error);
  }
})();

// Login bot
client.login(TOKEN);