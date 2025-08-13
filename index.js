const fs = require('fs');
const path = require('path');
const { 
  Client, 
  GatewayIntentBits, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  ChannelType,  
  PermissionsBitField, 
  Partials, 
  Collection,
  Events,
  REST,
  Routes
} = require('discord.js');
require('dotenv').config();

// Initialize client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences
  ],
  partials: [Partials.Channel, Partials.GuildMember]
});

// Configuration
const EXCLUDED_GUILD_ID = '1396116623437594636';
const WELCOME_CHANNEL_ID = '1396116623995441174';
const MEMBER_COUNT_CHANNEL_ID = '1397878869133889596';
const AUTO_ROLES = [
  '1396600732987424788',
  '1399370966831988776', 
  '1399374773393428684'
];
const HELP_CHANNEL = '1399056115509104720';
const RULES_CHANNEL = '1398296345709641820';

// File paths
const invitesFile = path.join(__dirname, 'data/inviti.json');
const messagesFile = path.join(__dirname, 'data/messaggi.json');
const reactionRolesFile = path.join(__dirname, 'data/reactionRoles.json');
const rolesFile = path.join(__dirname, 'data/roles.json');
const ruoliSottoFile = path.join(__dirname, 'data/ruolisotto.json');

// Initialize data directory and files
function initializeDatabase() {
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const files = [
    { path: invitesFile, content: {} },
    { path: messagesFile, content: {} },
    { path: reactionRolesFile, content: {} },
    { path: rolesFile, content: {} }
  ];

  files.forEach(file => {
    if (!fs.existsSync(file.path)) {
      fs.writeFileSync(file.path, JSON.stringify(file.content, null, 2));
    }
  });

  // Create ruolisotto.json with predefined roles
  if (!fs.existsSync(ruoliSottoFile)) {
    const ruoliSotto = [
      "1397871132387835987", 
      "1397861960040841307", 
      "1397871809277333588", 
      "1397871834174586933", 
      "1397871857050325032", 
      "1397871878844059719", 
      "1397871896229449843", 
      "1397871913862299750", 
      "1397871927476883527", 
      "1397871946988912811", 
      "1397871964533817385", 
      "1397871981965348966", 
      "1397871290987188246", 
      "1397871546202062858",
      "1399032881061298266"
    ];
    fs.writeFileSync(ruoliSottoFile, JSON.stringify(ruoliSotto, null, 2));
  }
}

// Initialize collections
client.invitesCache = new Map();

// Database helper functions
function loadData(filePath) {
  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  return {};
}

function saveData(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Invites functions
function getStoredInvites() {
  return loadData(invitesFile);
}

function saveInvites(inviteCode, roleId) {
  const invites = getStoredInvites();
  invites[inviteCode] = roleId;
  saveData(invitesFile, invites);
}

// Messages functions
function saveMessage(userId) {
  const messages = loadData(messagesFile);
  messages[userId] = (messages[userId] || 0) + 1;
  saveData(messagesFile, messages);
}

// Reaction roles functions
function saveReactionRole(guildId, messageId, data) {
  const reactionRoles = loadData(reactionRolesFile);
  if (!reactionRoles[guildId]) reactionRoles[guildId] = {};
  reactionRoles[guildId][messageId] = data;
  saveData(reactionRolesFile, reactionRoles);
}

// Custom roles functions
function getUserRole(userId) {
  const roles = loadData(rolesFile);
  return roles[userId] || null;
}

function saveUserRole(userId, roleId) {
  const roles = loadData(rolesFile);
  roles[userId] = roleId;
  saveData(rolesFile, roles);
}

// Role reordering functions
function loadRuoliSotto() {
  try {
    if (!fs.existsSync(ruoliSottoFile)) {
      return [];
    }
    const raw = fs.readFileSync(ruoliSottoFile, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('❌ Errore leggendo ruolisotto.json:', err);
    return [];
  }
}

async function reorderRoles(guild) {
  const ruoliSotto = loadRuoliSotto();

  try {
    const roles = await guild.roles.fetch();
    const rolesArray = roles
      .filter(role => role.id !== guild.id)
      .sort((a, b) => b.position - a.position);

    const ruoliDaSopra = [];
    const ruoliDaSotto = [];

    for (const role of rolesArray.values()) {
      if (ruoliSotto.includes(role.id)) {
        ruoliDaSotto.push(role);
      } else {
        ruoliDaSopra.push(role);
      }
    }

    const nuovoOrdine = [...ruoliDaSopra, ...ruoliDaSotto];

    await guild.roles.setPositions(
      nuovoOrdine.map((role, index) => ({
        role: role.id,
        position: nuovoOrdine.length - index
      }))
    );
  } catch (error) {
    console.error(`❌ Errore nel riordinare i ruoli in ${guild.name}:`, error.message);
  }
}

// Member counter functions
async function updateMemberCount() {
  try {
    const channel = await client.channels.fetch(MEMBER_COUNT_CHANNEL_ID);
    if (!channel || channel.type !== ChannelType.GuildVoice) {
      console.error('❌ Canale conteggio membri non trovato o non è un canale vocale.');
      return;
    }

    await channel.guild.members.fetch();
    const memberCount = channel.guild.members.cache.filter(member => !member.user.bot).size;
    const newName = `Naturals: ${memberCount}`;

    if (channel.name !== newName) {
      await channel.setName(newName);
    }
  } catch (err) {
    console.error('❌ Errore aggiornando il voice channel:', err.message);
  }
}

// Custom role creation for all members
async function createRoleForAllMembers(guild) {
  await guild.members.fetch();

  for (const member of guild.members.cache.values()) {
    if (member.user.bot) continue;
    
    try {
      let roleId = getUserRole(member.id);
      let role = roleId ? guild.roles.cache.get(roleId) : null;

      if (!role) {
        role = await guild.roles.create({
          name: member.user.username,
          reason: `Ruolo personalizzato per ${member.user.tag}`,
          permissions: [],
        });

        await member.roles.add(role);
        saveUserRole(member.id, role.id);
      }
    } catch (e) {
      console.error(`Errore creando ruolo per ${member.user.tag}:`, e);
    }
  }
}

// Color map for reaction role buttons
const colorMap = {
  red: ButtonStyle.Danger,
  green: ButtonStyle.Success,
  blurple: ButtonStyle.Primary,
  blue: ButtonStyle.Primary,
  gray: ButtonStyle.Secondary,
  grey: ButtonStyle.Secondary,
  yellow: ButtonStyle.Primary,
};

// Initialize database on startup
initializeDatabase();

// Bot ready event
client.once('ready', async () => {
  console.log(`🤖 Bot avviato come ${client.user.tag}`);

  // Set bot presence
  client.user.setPresence({
    status: 'online',
    activities: [
      {
        name: 'Se fai %help non ti rispondo',
        type: 5, // COMPETING
      },
    ],
  });

  // Register slash commands
  const commands = [
    {
      name: 'unify',
      description: 'Unifica il server e assegna i ruoli nel server centrale',
      default_member_permissions: '8' // Administrator
    },
    {
      name: 'clear',
      description: 'Elimina un numero di messaggi',
      options: [
        {
          name: 'amount',
          description: 'Numero di messaggi da eliminare (max 100)',
          type: 4, // INTEGER
          required: true
        }
      ],
      default_member_permissions: '8192' // ManageMessages
    },
    {
      name: 'customize',
      description: 'Personalizza il tuo ruolo',
      options: [
        {
          name: 'nome',
          description: 'Nuovo nome del tuo ruolo',
          type: 3, // STRING
          required: false
        },
        {
          name: 'colore',
          description: 'Nuovo colore HEX del tuo ruolo, es. #FF0000',
          type: 3, // STRING
          required: false
        }
      ]
    }
  ];

  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

  // Register commands for all guilds
  for (const [guildId, guild] of client.guilds.cache) {
    try {
      await rest.put(
        Routes.applicationGuildCommands(client.user.id, guildId),
        { body: commands }
      );
      console.log(`✅ Comandi registrati per ${guild.name} (${guildId})`);
    } catch (error) {
      console.error(`❌ Errore registrando comando in ${guild.name}:`, error);
    }
  }

  console.log('🎉 Registrazione comandi completata!');

  // Load invites cache
  for (const [guildId, guild] of client.guilds.cache) {
    try {
      const invites = await guild.invites.fetch();
      client.invitesCache.set(guild.id, new Map(invites.map(inv => [inv.code, inv.uses])));
    } catch (err) {
      console.warn(`⚠️ Impossibile caricare inviti per ${guild.name}:`, err);
    }
  }

  // Start member counter
  setInterval(updateMemberCount, 10000);

  // Create custom roles for all members in main guild
  const mainGuild = client.guilds.cache.get(process.env.GUILD_ID);
  if (mainGuild) {
    await createRoleForAllMembers(mainGuild);
    // Start role reordering system
    setInterval(() => reorderRoles(mainGuild), 10000);
  }
});

// Message create event
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // Count messages
  saveMessage(message.author.id);

  // Handle %help command
  if (message.content === '%help') {
    return message.reply('Ah! Pensavi che facesse qualcosa? 😈');
  }

  // Channel auto-cleaner
  const channelId = process.env.CHANNEL_ID;
  const keepMessageId = process.env.KEEP_MESSAGE_ID;
  
  if (channelId && message.channel.id === channelId && message.id !== keepMessageId) {
    try {
      await message.delete();
    } catch (error) {
      console.error(`❌ Impossibile eliminare messaggio ${message.id}:`, error.message);
    }
    return;
  }

  // Handle prefix commands
  if (!message.content.startsWith('!')) return;

  const args = message.content.slice(1).trim().split(/ +/);
  const commandName = args.shift().toLowerCase();

  // !giverole command
  if (commandName === 'giverole') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return message.reply('❌ Non hai il permesso per assegnare ruoli.');
    }

    const member = message.mentions.members.first();
    const ruolo = message.mentions.roles.first();

    if (!member || !ruolo) {
      return message.reply('❌ Uso: `!giverole @utente @ruolo`');
    }

    try {
      await member.roles.add(ruolo);
      message.reply(`✅ Ruolo ${ruolo.name} assegnato a ${member.user.username}.`);
    } catch (err) {
      console.error(err);
      message.reply('❌ Errore durante l\'assegnazione del ruolo.');
    }
  }

  // !giveroleall command
  if (commandName === 'giveroleall') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return message.reply('❌ Non hai il permesso per assegnare ruoli.');
    }

    const ruolo = message.mentions.roles.first();
    if (!ruolo) {
      return message.reply('❌ Uso: `!giveroleall @ruolo`');
    }

    const membri = await message.guild.members.fetch();
    let assegnati = 0;

    for (const membro of membri.values()) {
      if (!membro.roles.cache.has(ruolo.id)) {
        try {
          await membro.roles.add(ruolo);
          assegnati++;
        } catch (err) {
          console.error(`Errore con ${membro.user.username}:`, err);
        }
      }
    }

    message.reply(`✅ Ruolo ${ruolo.name} assegnato a ${assegnati} membri.`);
  }

  // !avatar command
  if (commandName === 'avatar') {
    let user = message.mentions.users.first() || message.author;

    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle(`Avatar di ${user.tag}`)
      .setImage(user.displayAvatarURL({ dynamic: false, size: 512, extension: 'png' }))
      .setFooter({ text: 'Powered by il tuo bot' });

    message.channel.send({ embeds: [embed] });
  }

  // !rolecr command
  if (commandName === 'rolecr') {
    if (args.length < 2) {
      return message.reply('❌ Usa: `!rolecr #codicecolore nome ruolo`');
    }

    const colore = args[0];
    const nomeRuolo = args.slice(1).join(' ');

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

  // !delroles command
  if (commandName === 'delroles') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return message.reply('❌ Non hai il permesso per eliminare ruoli.');
    }

    if (args.length === 0) {
      return message.reply('⚠️ Devi specificare almeno un ruolo da eliminare.');
    }

    const roleIds = args.map(arg => {
      const match = arg.match(/\d+/);
      return match ? match[0] : null;
    }).filter(id => id !== null);

    const deletedRoles = [];

    for (const roleId of roleIds) {
      const role = message.guild.roles.cache.get(roleId);
      if (!role) {
        await message.channel.send(`❌ Ruolo con ID \`${roleId}\` non trovato.`);
        continue;
      }

      try {
        await role.delete(`Eliminato da ${message.author.tag} tramite comando`);
        deletedRoles.push(role.name);
      } catch (error) {
        console.error(`Errore eliminando ruolo ${role.name}:`, error);
        await message.channel.send(`⚠️ Errore nel cancellare il ruolo \`${role.name}\`.`);
      }
    }

    if (deletedRoles.length > 0) {
      await message.channel.send(`✅ Ruoli eliminati: ${deletedRoles.join(', ')}`);
    }
  }

  // !reactrole command
  if (commandName === 'reactrole') {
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
});

// Guild member add event
client.on('guildMemberAdd', async (member) => {
  // Auto-assign roles
  for (const roleId of AUTO_ROLES) {
    const role = member.guild.roles.cache.get(roleId);
    if (role) {
      try {
        await member.roles.add(role);
      } catch (err) {
        console.error(`❌ Errore nell'assegnazione del ruolo ${roleId}:`, err);
      }
    }
  }

  // Handle invite tracking
  try {
    const cachedInvites = client.invitesCache.get(member.guild.id) || new Map();
    const newInvites = await member.guild.invites.fetch();

    const usedInvite = newInvites.find(inv => {
      const prevUses = cachedInvites.get(inv.code) || 0;
      return inv.uses > prevUses;
    });

    if (usedInvite) {
      const storedInvites = getStoredInvites();
      if (storedInvites[usedInvite.code]) {
        const roleId = storedInvites[usedInvite.code];
        const role = member.guild.roles.cache.get(roleId);
        if (role) {
          await member.roles.add(role);
        } else {
          console.warn(`Ruolo ID non trovato: ${roleId}`);
        }
      }
    }

    // Update invites cache
    client.invitesCache.set(
      member.guild.id,
      new Map(newInvites.map(inv => [inv.code, inv.uses]))
    );
  } catch (err) {
    console.error('Errore gestendo inviti:', err);
  }

  // Send welcome message
  const welcomeChannel = member.guild.channels.cache.get(WELCOME_CHANNEL_ID);
  if (welcomeChannel) {
    const welcomeEmbed = new EmbedBuilder()
      .setColor('#9b59b6')
      .setTitle('NUOVO MEMBRO! 🎉')
      .setDescription(
        `${member.user} Benvenuto nel server **${member.guild.name}**!\n\n` +
        `Prima di scrivere, ti consigliamo di scegliere dei ruoli personalizzati nella chat <#${HELP_CHANNEL}>.\n\n` +
        `Mi raccomando, leggi anche le regole in <#${RULES_CHANNEL}>.\n\n` +
        `Ti auguriamo una buona permanenza nel server! 💖`
      )
      .setThumbnail(member.user.displayAvatarURL())
      .setImage('https://cdn.discordapp.com/emojis/1052314377841287218.gif');

    await welcomeChannel.send({ embeds: [welcomeEmbed] });

    // Send temporary ping
    const tempPing = await welcomeChannel.send({ content: `${member}` });
    setTimeout(() => tempPing.delete().catch(() => {}), 1000);
  }

  // Handle custom role reassignment for returning users
  if (member.guild.id === process.env.GUILD_ID) {
    try {
      const roleId = getUserRole(member.id);
      if (roleId) {
        const role = member.guild.roles.cache.get(roleId);
        if (role && !member.roles.cache.has(roleId)) {
          await member.roles.add(role);
        }
      }
    } catch (error) {
      console.error(`❌ Errore riassegnando ruolo custom a ${member.user.tag}:`, error);
    }
  }
});

// Interaction create event
client.on('interactionCreate', async (interaction) => {
  // Handle slash commands
  if (interaction.isChatInputCommand()) {
    
    // /unify command
    if (interaction.commandName === 'unify') {
      if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ 
          content: '❌ Hai bisogno dei permessi di amministratore per usare questo comando.', 
          ephemeral: true 
        });
      }

      await interaction.deferReply({ ephemeral: true });

      try {
        const sourceGuild = interaction.guild;
        const centralGuild = client.guilds.cache.get(EXCLUDED_GUILD_ID);
        
        if (!centralGuild) {
          console.error('Server centrale non trovato');
          return interaction.editReply('❌ Server centrale non trovato.');
        }

        // Delete all channels in source guild
        await Promise.all(sourceGuild.channels.cache.map(ch => ch.delete().catch(() => null)));

        // Create info channel
        const infoChannel = await sourceGuild.channels.create({
          name: '📢・Update',
          type: ChannelType.GuildText,
          permissionOverwrites: [
            {
              id: sourceGuild.roles.everyone.id,
              allow: [PermissionsBitField.Flags.ViewChannel],
              deny: [PermissionsBitField.Flags.SendMessages]
            }
          ]
        });

        // Create role in central guild
        const newRole = await centralGuild.roles.create({
          name: `Survivor of: ${sourceGuild.name}`,
          reason: 'Unificazione server'
        });

        // Create invite
        const mainChannel = centralGuild.channels.cache.find(ch => 
          ch.type === ChannelType.GuildText && ch.viewable
        );
        const invite = await mainChannel.createInvite({ maxAge: 0, maxUses: 0, unique: true });

        // Save invite to database
        saveInvites(invite.code, newRole.id);

        // Create embed
        const embed = new EmbedBuilder()
          .setTitle('🚨 Unificazione dei server Discord 🚨')
          .setDescription(
            `Stiamo unificando i server per creare una community unica e ufficiale.\n\n` +
            `Tutti coloro che avevano ruoli di staff o altri ruoli speciali partiranno da zero, ` +
            `ma riceveranno un boost di permessi **2x** per mantenere le autorizzazioni adeguate ` +
            `nel nuovo server e facilitare la transizione.\n\n` +
            `Grazie per essere parte della nostra community!`
          )
          .setColor('#00ffff')
          .setFooter({ text: 'Grazie per far parte della nostra community 💙' })
          .setTimestamp();

        await infoChannel.send({ 
          content: `@everyone\nhttps://discord.gg/${invite.code}`, 
          embeds: [embed] 
        });
        
        await interaction.editReply({ content: '✅ Server unificato con successo!' });
      } catch (err) {
        console.error('Errore durante /unify:', err);
        await interaction.editReply('❌ Si è verificato un errore durante l\'unificazione.');
      }
    }

    // /clear command
    if (interaction.commandName === 'clear') {
      if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
        return interaction.reply({ 
          content: '❌ Non hai il permesso di gestire i messaggi.', 
          ephemeral: true 
        });
      }

      const amount = interaction.options.getInteger('amount');

      if (amount < 1 || amount > 100) {
        return interaction.reply({ 
          content: '⚠️ Puoi eliminare da 1 a 100 messaggi per volta.', 
          ephemeral: true 
        });
      }

      try {
        const fetched = await interaction.channel.messages.fetch({ limit: amount });
        await interaction.channel.bulkDelete(fetched, true);

        await interaction.reply({ 
          content: `🗑️ Ho eliminato ${fetched.size} messaggi!`, 
          ephemeral: true 
        });
      } catch (error) {
        console.error(error);
        await interaction.reply({ 
          content: '❌ Errore durante l\'eliminazione dei messaggi.', 
          ephemeral: true 
        });
      }
    }

    // /customize command
    if (interaction.commandName === 'customize') {
      const member = interaction.member;
      const nome = interaction.options.getString('nome');
      let colore = interaction.options.getString('colore');

      if (!nome && !colore) {
        return interaction.reply({
          content: '❗ Devi fornire almeno il nome o il colore da modificare.',
          ephemeral: true
        });
      }

      // Get or create custom role
      let roleId = getUserRole(member.id);
      let role = roleId ? interaction.guild.roles.cache.get(roleId) : null;

      if (!role) {
        // Create new custom role
        role = await interaction.guild.roles.create({
          name: nome || member.user.username,
          reason: `Ruolo personalizzato per ${member.user.tag}`,
          permissions: [],
        });

        await member.roles.add(role);
        saveUserRole(member.id, role.id);
      }

      const risposta = [];

      if (nome) {
        try {
          await role.setName(nome);
          risposta.push(`✅ Nome cambiato in **${nome}**`);
        } catch {
          risposta.push('❌ Errore cambiando il nome del ruolo (permessi o gerarchia).');
        }
      }

      if (colore) {
        if (!colore.startsWith('#')) colore = `#${colore}`;
        if (!/^#[0-9A-F]{6}$/i.test(colore)) {
          return interaction.reply({
            content: '🎨 Inserisci un colore HEX valido (es. #FF0000).',
            ephemeral: true
          });
        }

        try {
          await role.setColor(colore);
          risposta.push(`🎨 Colore cambiato in **${colore}**`);
        } catch {
          risposta.push('❌ Errore cambiando il colore del ruolo (permessi o gerarchia).');
        }
      }

      await interaction.reply({
        content: risposta.join('\n'),
        ephemeral: true
      });
    }
  }

  // Handle button interactions (reaction roles)
  if (interaction.isButton() && interaction.customId.startsWith('rr_')) {
    const roleId = interaction.customId.slice(3);
    const member = interaction.member;

    if (!member) {
      return interaction.reply({ 
        content: '❌ Errore: membro non trovato.', 
        ephemeral: true 
      });
    }

    const hasRole = member.roles.cache.has(roleId);

    try {
      if (hasRole) {
        await member.roles.remove(roleId);
        await interaction.reply({ 
          content: `🗑️ Ruolo rimosso.`, 
          ephemeral: true 
        });
      } else {
        await member.roles.add(roleId);
        await interaction.reply({ 
          content: `✅ Ruolo aggiunto.`, 
          ephemeral: true 
        });
      }
    } catch (error) {
      console.error('Errore gestione ruolo:', error);
      await interaction.reply({ 
        content: '❌ Non posso modificare i tuoi ruoli.', 
        ephemeral: true 
      });
    }
  }
});

// Login to Discord
client.login(process.env.DISCORD_TOKEN);