
const { ChannelType, PermissionsBitField, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const fs = require('fs');

let staffConfig = {};
try {
  staffConfig = JSON.parse(fs.readFileSync('./staff.json', 'utf8'));
} catch (err) {
  console.error('❌ Errore nel caricamento di staff.json:', err);
}

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {
    if (!interaction.isButton()) return;

    // Gestione apertura ticket
    if (interaction.customId === 'open_ticket') {
      try {
        const userId = interaction.user.id;
        const userName = interaction.user.username;
        
        // Controlla se l'utente ha già un ticket aperto (controlla tutti i canali che iniziano con ticket-)
        const existingTicket = interaction.guild.channels.cache.find(
          channel => channel.name.startsWith('ticket-') && 
                    channel.topic && channel.topic.includes(userId) &&
                    channel.type === ChannelType.GuildText
        );

        if (existingTicket) {
          return await interaction.reply({
            content: `❌ Hai già un ticket aperto: <#${existingTicket.id}>\n\n📋 Puoi avere solo **1 ticket attivo** alla volta.`,
            ephemeral: true
          });
        }

        // Permessi per il canale ticket
        const permissionOverwrites = [
          {
            id: interaction.guild.roles.everyone.id,
            deny: [PermissionsBitField.Flags.ViewChannel]
          },
          {
            id: userId,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages,
              PermissionsBitField.Flags.ReadMessageHistory
            ]
          }
        ];

        // Aggiungi permessi per gli staff
        if (staffConfig.staffRoleIds && Array.isArray(staffConfig.staffRoleIds)) {
          for (const roleId of staffConfig.staffRoleIds) {
            const role = interaction.guild.roles.cache.get(roleId);
            if (role) {
              permissionOverwrites.push({
                id: roleId,
                allow: [
                  PermissionsBitField.Flags.ViewChannel,
                  PermissionsBitField.Flags.SendMessages,
                  PermissionsBitField.Flags.ReadMessageHistory,
                  PermissionsBitField.Flags.ManageMessages
                ]
              });
            }
          }
        }

        // Verifica che la categoria esista
        const categoryId = staffConfig.ticketCategoryId;
        if (!categoryId) {
          return await interaction.reply({
            content: '❌ Categoria ticket non configurata! Contatta un amministratore.',
            ephemeral: true
          });
        }

        const category = interaction.guild.channels.cache.get(categoryId);
        if (!category) {
          return await interaction.reply({
            content: '❌ Categoria ticket non trovata! Contatta un amministratore.',
            ephemeral: true
          });
        }

        // Crea il canale ticket
        const ticketChannel = await interaction.guild.channels.create({
          name: `ticket-${userName}`,
          type: ChannelType.GuildText,
          parent: category,
          topic: `Ticket di ${userName} (ID: ${userId}) - Creato il ${new Date().toLocaleString('it-IT')}`,
          permissionOverwrites: permissionOverwrites
        });

        // Embed di benvenuto nel ticket
        const welcomeEmbed = new EmbedBuilder()
          .setColor(0x00ff00)
          .setTitle('🎫 Ticket Aperto')
          .setDescription(`Ciao <@${userId}>! Il tuo ticket è stato creato con successo.\n\nDescrivi il tuo problema e lo staff ti aiuterà il prima possibile.`)
          .setFooter({ text: 'Sistema Ticket' })
          .setTimestamp();

        const closeRow = new ActionRowBuilder()
          .addComponents(
            new ButtonBuilder()
              .setCustomId('close_ticket')
              .setLabel('🔒 Chiudi Ticket')
              .setStyle(ButtonStyle.Danger)
          );

        await ticketChannel.send({
          content: `<@${userId}>`,
          embeds: [welcomeEmbed],
          components: [closeRow]
        });

        // Notifica gli staff se configurati
        if (staffConfig.staffRoleIds && staffConfig.staffRoleIds.length > 0) {
          // Filtra solo gli ID validi (che esistono nel server)
          const validStaffRoles = staffConfig.staffRoleIds.filter(roleId => 
            interaction.guild.roles.cache.get(roleId)
          );
          
          if (validStaffRoles.length > 0) {
            const staffMentions = validStaffRoles
              .map(roleId => `<@&${roleId}>`)
              .join(' ');
            
            await ticketChannel.send({
              content: `🔔 ${staffMentions} - Nuovo ticket aperto da <@${userId}>`,
              allowedMentions: { roles: validStaffRoles }
            });
          }
        }

        await interaction.reply({
          content: `✅ Ticket creato con successo: <#${ticketChannel.id}>`,
          ephemeral: true
        });

      } catch (error) {
        console.error('❌ Errore apertura ticket:', error);
        await interaction.reply({
          content: '❌ Errore durante la creazione del ticket.',
          ephemeral: true
        });
      }
    }

    // Gestione chiusura ticket
    if (interaction.customId === 'close_ticket') {
      try {
        const channel = interaction.channel;
        
        // Verifica se è un canale ticket
        if (!channel.name.startsWith('ticket-')) {
          return await interaction.reply({
            content: '❌ Questo comando può essere usato solo nei canali ticket.',
            ephemeral: true
          });
        }

        // Controlla se l'utente può chiudere il ticket
        const canClose = interaction.member.permissions.has(PermissionsBitField.Flags.ManageChannels) ||
                        channel.name === `ticket-${interaction.user.username}` ||
                        (staffConfig.staffRoleIds && staffConfig.staffRoleIds.some(roleId => 
                          interaction.member.roles.cache.has(roleId)
                        ));

        if (!canClose) {
          return await interaction.reply({
            content: '❌ Non hai i permessi per chiudere questo ticket.',
            ephemeral: true
          });
        }

        const closeEmbed = new EmbedBuilder()
          .setColor(0xff0000)
          .setTitle('🔒 Chiusura Ticket')
          .setDescription('Il ticket verrà chiuso tra 5 secondi...')
          .setFooter({ text: 'Sistema Ticket' })
          .setTimestamp();

        await interaction.reply({ embeds: [closeEmbed] });

        // Aspetta 5 secondi e poi elimina il canale
        setTimeout(async () => {
          try {
            await channel.delete();
          } catch (error) {
            console.error('❌ Errore eliminazione ticket:', error);
          }
        }, 5000);

      } catch (error) {
        console.error('❌ Errore chiusura ticket:', error);
        await interaction.reply({
          content: '❌ Errore durante la chiusura del ticket.',
          ephemeral: true
        });
      }
    }
  },
};
