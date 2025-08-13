const fs = require('fs');
const path = require('path');

const ruoliSottoFile = path.join(__dirname, '../data/ruolisotto.json');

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

    console.log(`✅ Ruoli riordinati in ${guild.name}`);
  } catch (error) {
    console.error(`❌ Errore nel riordinare i ruoli in ${guild.name}:`, error.message);
  }
}

function startRoleReordering(client, guildId) {
  setInterval(async () => {
    const guild = client.guilds.cache.get(guildId);
    if (!guild) {
      console.error(`❌ Guild con ID ${guildId} non trovata`);
      return;
    }
    await reorderRoles(guild);
  }, 10000); // Every 10 seconds instead of 1ms to avoid rate limits
}

module.exports = {
  startRoleReordering,
  reorderRoles
};