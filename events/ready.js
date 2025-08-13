const { REST, Routes } = require('discord.js');
const { startMemberCounter } = require('../utils/memberCounter');
const { createRoleForAllMembers } = require('../utils/customRoles');
const { startRoleReordering } = require('../utils/roleReorder');
const config = require('../config.json');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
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

    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN || process.env.DISCORD_TOKEN);

    for (const [guildId, guild] of client.guilds.cache) {
      try {
        await rest.put(
          Routes.applicationGuildCommands(client.user.id, guildId),
          { body: commands }
        );
      } catch (error) {
        console.error(`❌ Errore registrando comando in ${guild.name}:`, error);
      }
    }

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
    startMemberCounter(client);

    // Create custom roles for all members in main guild
    const mainGuild = client.guilds.cache.get(process.env.GUILD_ID);
    if (mainGuild) {
      await createRoleForAllMembers(mainGuild);
      // Start role reordering system
      startRoleReordering(client, process.env.GUILD_ID);
    }
  },
};
