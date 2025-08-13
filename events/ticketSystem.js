
const { ChannelType, PermissionsBitField, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const fs = require('fs');

let staffConfig = {};
try {
  staffConfig = JSON.parse(fs.readFileSync('./staff.json', 'utf8'));
} catch (err) {
  console.error('❌ Errore nel caricamento di staff.json:', err);
}

// Funzione per creare la trascrizione del ticket
async function createTicketTranscript(channel) {
  try {
    let transcript = `📄 TRASCRIZIONE TICKET\n`;
    transcript += `📅 Data: ${new Date().toLocaleString('it-IT')}\n`;
    transcript += `📍 Canale: #${channel.name}\n`;
    transcript += `🆔 ID Canale: ${channel.id}\n`;
    transcript += `📝 Topic: ${channel.topic || 'Nessun topic'}\n`;
    transcript += `${'='.repeat(50)}\n\n`;

    // Recupera i messaggi del canale
    const messages = await channel.messages.fetch({ limit: 100 });
    const sortedMessages = messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);

    for (const message of sortedMessages.values()) {
      const timestamp = message.createdAt.toLocaleString('it-IT');
      const author = message.author.tag;
      const content = message.content || '[Messaggio vuoto/embed]';
      
      transcript += `[${timestamp}] ${author}: ${content}\n`;
      
      // Aggiungi informazioni sugli allegati se presenti
      if (message.attachments.size > 0) {
        message.attachments.forEach(attachment => {
          transcript += `📎 Allegato: ${attachment.name} (${attachment.url})\n`;
        });
      }
      
      // Aggiungi informazioni sugli embed se presenti
      if (message.embeds.length > 0) {
        transcript += `📋 Embed presente nel messaggio\n`;
      }
      
      transcript += '\n';
    }

    transcript += `${'='.repeat(50)}\n`;
    transcript += `📄 Fine trascrizione - ${new Date().toLocaleString('it-IT')}`;

    return transcript;
  } catch (error) {
    console.error('❌ Errore creazione trascrizione:', error);
    return `❌ Errore nella creazione della trascrizione: ${error.message}`;
  }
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
        
        // Controlla se l'utente ha già un ticket aperto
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
        if (!interaction.replied) {
          await interaction.reply({
            content: '❌ Errore durante la creazione del ticket.',
            ephemeral: true
          });
        }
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

        // Trova l'utente del ticket dal topic
        const topic = channel.topic || '';
        const userIdMatch = topic.match(/ID: (\d+)/);
        let ticketUserId = null;
        
        if (userIdMatch) {
          ticketUserId = userIdMatch[1];
        } else {
          // Fallback: estrai dal nome del canale
          const usernameFromChannel = channel.name.replace('ticket-', '');
          const ticketUser = interaction.guild.members.cache.find(member => 
            member.user.username === usernameFromChannel
          );
          if (ticketUser) {
            ticketUserId = ticketUser.user.id;
          }
        }

        const closeEmbed = new EmbedBuilder()
          .setColor(0xff0000)
          .setTitle('🔒 Chiusura Ticket')
          .setDescription('Il ticket verrà chiuso tra 5 secondi...\n\n📄 Generazione trascrizione in corso...')
          .setFooter({ text: 'Sistema Ticket' })
          .setTimestamp();

        await interaction.reply({ embeds: [closeEmbed] });

        // Crea la trascrizione
        const transcript = await createTicketTranscript(channel);

        // Invia la trascrizione in privato all'utente del ticket
        if (ticketUserId) {
          try {
            const ticketUser = await client.users.fetch(ticketUserId);
            
            const transcriptEmbed = new EmbedBuilder()
              .setColor(0x0099ff)
              .setTitle('📄 Trascrizione Ticket')
              .setDescription(`Il tuo ticket **${channel.name}** è stato chiuso.\n\nEcco la trascrizione completa della conversazione:`)
              .addFields(
                { name: '🎫 Ticket', value: `#${channel.name}`, inline: true },
                { name: '📅 Chiuso il', value: new Date().toLocaleString('it-IT'), inline: true },
                { name: '👤 Chiuso da', value: `${interaction.user.tag}`, inline: true }
              )
              .setFooter({ text: 'Sistema Ticket - Trascrizione' })
              .setTimestamp();

            // Crea un file con la trascrizione
            const fs = require('fs');
            const fileName = `transcript-${channel.name}-${Date.now()}.txt`;
            const filePath = `./transcripts/${fileName}`;
            
            // Crea la cartella transcripts se non esiste
            if (!fs.existsSync('./transcripts')) {
              fs.mkdirSync('./transcripts');
            }
            
            fs.writeFileSync(filePath, transcript);

            await ticketUser.send({
              embeds: [transcriptEmbed],
              files: [{
                attachment: filePath,
                name: fileName
              }]
            });

            // Elimina il file temporaneo dopo l'invio
            fs.unlinkSync(filePath);

          } catch (error) {
            console.error('❌ Errore invio trascrizione:', error);
            
            // Se non riesce a inviare in privato, prova a inviare nel canale di log se configurato
            const logChannelId = staffConfig.logChannelId;
            if (logChannelId) {
              const logChannel = interaction.guild.channels.cache.get(logChannelId);
              if (logChannel) {
                const logEmbed = new EmbedBuilder()
                  .setColor(0xff9900)
                  .setTitle('⚠️ Trascrizione Ticket')
                  .setDescription(`Non è stato possibile inviare la trascrizione a <@${ticketUserId}> in privato.\n\nTicket: **${channel.name}**`)
                  .setFooter({ text: 'Sistema Ticket - Log' })
                  .setTimestamp();

                await logChannel.send({ embeds: [logEmbed] });
              }
            }
          }
        }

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
        if (!interaction.replied) {
          await interaction.reply({
            content: '❌ Errore durante la chiusura del ticket.',
            ephemeral: true
          });
        }
      }
    }
  },
};
