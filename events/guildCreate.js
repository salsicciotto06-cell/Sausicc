
const { REST, Routes } = require('discord.js');

module.exports = {
  name: 'guildCreate',
  async execute(guild, client) {
    console.log(`🆕 Bot aggiunto al server: ${guild.name} (${guild.id})`);
    
    // Comandi da registrare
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
        description: 'Crea un sistema ticket per assistenza'
      },
      {
        name: 'tc',
        description: 'Crea un canale hub per chat vocali temporanee',
        default_member_permissions: '8' // Administrator
      }
    ];

    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN || process.env.DISCORD_TOKEN);

    try {
      await rest.put(
        Routes.applicationGuildCommands(client.user.id, guild.id),
        { body: commands }
      );
      console.log(`✅ Comandi slash registrati per ${guild.name} (${guild.id})`);
    } catch (error) {
      console.error(`❌ Errore registrando comandi per ${guild.name}:`, error);
    }

    // Carica gli inviti per il nuovo server
    try {
      const invites = await guild.invites.fetch();
      client.invitesCache.set(guild.id, new Map(invites.map(inv => [inv.code, inv.uses])));
      console.log(`📨 Cache inviti caricata per ${guild.name}`);
    } catch (error) {
      console.warn(`⚠️ Impossibile caricare inviti per ${guild.name}:`, error);
    }
  },
};
