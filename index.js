const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, Partials, Collection, EmbedBuilder } = require('discord.js');
require('dotenv').config();

// Initialize client with all required intents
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

// Initialize collections
client.commands = new Collection();
client.invitesCache = new Map();

// Load commands
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);
  if (command.name) {
    client.commands.set(command.name, command);
  }
}

// Load events
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
  const filePath = path.join(eventsPath, file);
  const event = require(filePath);
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
}

// Register slash commands for all guilds
async function registerSlashCommands() {
  const { REST, Routes } = require('discord.js');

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
    },
    {
      name: 'mute',
      description: 'Mette in timeout un utente',
      options: [
        {
          name: 'utente',
          description: 'Utente da mutare',
          type: 6, // USER
          required: true
        },
        {
          name: 'minuti',
          description: 'Durata del mute',
          type: 4, // INTEGER
          required: true
        },
        {
          name: 'motivo',
          description: 'Motivo del mute',
          type: 3, // STRING
          required: false
        }
      ],
      default_member_permissions: '1099511627776' // ModerateMembers
    },
    {
      name: 'unmute',
      description: 'Rimuove il timeout da un utente',
      options: [
        {
          name: 'utente',
          description: 'Utente da smutare',
          type: 6, // USER
          required: true
        }
      ],
      default_member_permissions: '1099511627776' // ModerateMembers
    },
    {
      name: 'poll',
      description: 'Crea un sondaggio con fino a 5 opzioni',
      options: [
        {
          name: 'domanda',
          description: 'La domanda del sondaggio',
          type: 3, // STRING
          required: true
        },
        {
          name: 'opzione1',
          description: 'Prima opzione',
          type: 3, // STRING
          required: true
        },
        {
          name: 'opzione2',
          description: 'Seconda opzione',
          type: 3, // STRING
          required: true
        },
        {
          name: 'opzione3',
          description: 'Terza opzione',
          type: 3, // STRING
          required: false
        },
        {
          name: 'opzione4',
          description: 'Quarta opzione',
          type: 3, // STRING
          required: false
        },
        {
          name: 'opzione5',
          description: 'Quinta opzione',
          type: 3, // STRING
          required: false
        }
      ]
    },
    {
      name: 'avatar',
      description: 'Mostra l\'avatar di un utente',
      options: [
        {
          name: 'utente',
          description: 'Utente di cui mostrare l\'avatar',
          type: 6, // USER
          required: false
        }
      ]
    },
    {
      name: 'reactrole',
      description: 'Crea un messaggio con reaction roles',
      options: [
        {
          name: 'titolo',
          description: 'Titolo del messaggio',
          type: 3, // STRING
          required: true
        },
        {
          name: 'descrizione',
          description: 'Descrizione del messaggio',
          type: 3, // STRING
          required: true
        }
      ],
      default_member_permissions: '8' // Administrator
    },
    {
      name: 'delroles',
      description: 'Elimina ruoli specificati tramite ID',
      options: [
        {
          name: 'roleids',
          description: 'ID dei ruoli da eliminare (separati da virgola)',
          type: 3, // STRING
          required: true
        }
      ],
      default_member_permissions: '268435456' // ManageRoles
    },
    {
      name: 'giverole',
      description: 'Assegna un ruolo ad un utente',
      options: [
        {
          name: 'utente',
          description: 'Utente a cui assegnare il ruolo',
          type: 6, // USER
          required: true
        },
        {
          name: 'ruolo',
          description: 'Ruolo da assegnare',
          type: 8, // ROLE
          required: true
        }
      ],
      default_member_permissions: '268435456' // ManageRoles
    },
    {
      name: 'giveroleall',
      description: 'Assegna un ruolo a tutti i membri del server',
      options: [
        {
          name: 'ruolo',
          description: 'Ruolo da assegnare a tutti',
          type: 8, // ROLE
          required: true
        }
      ],
      default_member_permissions: '268435456' // ManageRoles
    },
    {
      name: 'rolecr',
      description: 'Crea un nuovo ruolo con colore specifico',
      options: [
        {
          name: 'colore',
          description: 'Colore in formato esadecimale (es: #FF0000)',
          type: 3, // STRING
          required: true
        },
        {
          name: 'nome',
          description: 'Nome del nuovo ruolo',
          type: 3, // STRING
          required: true
        }
      ],
      default_member_permissions: '268435456' // ManageRoles
    },
    {
      name: 'ticket',
      description: 'Apre un nuovo ticket per assistenza.',
      options: [
        {
          name: 'descrizione',
          description: 'Descrivi il problema per cui necessiti assistenza.',
          type: 3, // STRING
          required: true
        }
      ]
    },
    {
      name: 'tc',
      description: 'Crea una chat vocale temporanea personalizzabile.',
      options: [
        {
          name: 'nome_chat',
          description: 'Il nome della tua chat vocale.',
          type: 3, // STRING
          required: true
        },
        {
          name: 'limite_utenti',
          description: 'Limite utenti (0 per illimitato).',
          type: 4, // INTEGER
          required: false,
          min_value: 0,
          max_value: 99
        }
      ]
    }
  ];

  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN || process.env.DISCORD_TOKEN);

  try {
    console.log('⏳ Registrazione comandi slash...');

    // Aspetta che il client sia ready
    await new Promise(resolve => {
      if (client.isReady()) {
        resolve();
      } else {
        client.once('ready', resolve);
      }
    });

    // Registra comandi per ogni guild
    for (const [guildId, guild] of client.guilds.cache) {
      try {
        await rest.put(
          Routes.applicationGuildCommands(client.user.id, guildId),
          { body: commands }
        );
        console.log(`✅ Comandi registrati per ${guild.name} (${guildId})`);
      } catch (error) {
        console.error(`❌ Errore registrando comandi per ${guild.name}:`, error);
      }
    }

    console.log('🎉 Registrazione comandi completata!');
  } catch (error) {
    console.error('❌ Errore durante la registrazione dei comandi:', error);
  }
}

// Voice state update handler for temporary rooms
client.on("voiceStateUpdate", async (oldState, newState) => {
  try {
    // Controlla se è entrato in un canale hub (nome inizia con "🔊 Crea Chat Vocale")
    const isHubChannel = newState.channel && newState.channel.name === '🔊 Crea Chat Vocale';

    if (isHubChannel && oldState.channelId !== newState.channelId) {
      const guild = newState.guild;
      const member = newState.member;
      const userId = member.id;
      const username = member.user.username;

      // Legge staff.json per ottenere gli ID delle categorie e dello staff
      let staffConfig = {};
      try {
        const staffFilePath = path.join(__dirname, 'staff.json');
        const staffData = fs.readFileSync(staffFilePath, 'utf8');
        staffConfig = JSON.parse(staffData);
      } catch (err) {
        console.error("Errore nel leggere o parsare staff.json:", err);
        return; // Esci se non puoi leggere la configurazione dello staff
      }

      const categoryId = staffConfig.categoryId; // ID della categoria dove creare le chat
      const staffRoleIds = staffConfig.staffRoleIds || []; // Array di ID dei ruoli staff

      if (!categoryId) {
        console.error("categoryId non trovata in staff.json. Assicurati che sia configurata.");
        return;
      }

      // Crea la categoria se non esiste (opzionale, ma buona pratica)
      let category = guild.channels.cache.get(categoryId);
      if (!category) {
        try {
          category = await guild.channels.create({
            name: 'Stanze Utenti', // Nome generico della categoria
            type: 2, // GUILD_CATEGORY
            permissionOverwrites: [
              { id: guild.id, deny: ['ViewChannel'] }, // Nascondi a tutti di default
              ...staffRoleIds.map(roleId => ({ id: roleId, allow: ['ViewChannel'] })) // Permetti la visualizzazione allo staff
            ]
          });
          console.log(`Categoria creata: ${category.name} (ID: ${category.id})`);
          // Aggiorna staff.json con il nuovo categoryId se necessario, o gestisci come errore
        } catch (catErr) {
          console.error(`Errore nella creazione della categoria: ${catErr}`);
          return;
        }
      }

      // Crea la chat vocale
      const voiceChannel = await guild.channels.create({
        name: `🔊 ${username}`,
        type: 2, // GUILD_VOICE
        parent: categoryId,
        userLimit: 0, // Illimitato di default
        permissionOverwrites: [
          { id: guild.id, deny: ['ViewChannel'] }, // Nascondi a tutti di default
          { id: member.id, allow: ['ViewChannel', 'Connect', 'Speak'] }, // Permetti al creatore di vedere e connettersi
          ...staffRoleIds.map(roleId => ({ id: roleId, allow: ['ViewChannel', 'Connect', 'Speak'] })) // Permetti allo staff di vedere e connettersi
        ]
      });

      // Crea la chat testuale associata
      const textChannel = await guild.channels.create({
        name: `💬 ${username}`,
        type: 0, // GUILD_TEXT
        parent: categoryId,
        permissionOverwrites: [
          { id: guild.id, deny: ['ViewChannel'] }, // Nascondi a tutti di default
          { id: member.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] }, // Permetti al creatore
          ...staffRoleIds.map(roleId => ({ id: roleId, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] })) // Permetti allo staff
        ]
      });

      // Collega le due chat (opzionale, ma utile)
      // Potresti aggiungere un embed nel canale testuale con un pulsante per unirsi alla vocale

      const embed = new EmbedBuilder()
        .setTitle(`Chat Personale di ${username}`)
        .setDescription(`Benvenuto nella tua chat privata!\n\n**Canale Vocale:** ${voiceChannel}\n**Canale Testuale:** ${textChannel}\n\nPuoi gestire i limiti della tua chat vocale con il comando \`/tc limit_room\` qui dentro. \n\n**ATTENZIONE:** Se il canale vocale si svuota, il canale testuale verrà eliminato dopo qualche istante.`)
        .setColor('#0099ff');

      await textChannel.send({ content: `<@${userId}>`, embeds: [embed] });


      // Muovi l'utente nel nuovo canale vocale
      await member.voice.setChannel(voiceChannel);

      console.log(`Chat creata per ${username}: Vocale: ${voiceChannel.name}, Testuale: ${textChannel.name}`);
    }

    // Se la voce si svuota → elimina anche text (escludi canali hub)
    if (oldState.channel && oldState.channel.members.size === 0 && oldState.channel.name !== '🔊 Crea Chat Vocale') {
      const channelToDelete = oldState.channel;
      const textChannelName = channelToDelete.name.replace('🔊 ', '💬 ');
      const textChannel = oldState.guild.channels.cache.find(ch => ch.name === textChannelName && ch.type === 0 && ch.parentId === channelToDelete.parentId);

      if (textChannel) {
        try {
          await textChannel.delete();
          console.log(`Chat testuale associata eliminata: ${textChannel.name}`);
        } catch (err) {
          console.error(`Errore nell'eliminazione della chat testuale ${textChannel.name}:`, err);
        }
      }

      try {
        await channelToDelete.delete();
        console.log(`Canale vocale temporaneo eliminato: ${channelToDelete.name}`);
      } catch (err) {
        console.error(`Errore nell'eliminazione del canale vocale ${channelToDelete.name}:`, err);
      }
    }
  } catch (error) {
    console.error("Errore nel gestore voiceStateUpdate:", error);
  }
});


// Login to Discord
client.login(process.env.TOKEN || process.env.DISCORD_TOKEN).then(() => {
  registerSlashCommands();
});