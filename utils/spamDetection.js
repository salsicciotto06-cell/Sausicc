
const RAID_DETECTION = {
  MAX_MESSAGES_PER_MINUTE: 15,
  MAX_SIMILAR_MESSAGES: 3,
  TIMEOUT_DURATION: 5 * 60 * 1000, // 5 minuti
  SIMILARITY_THRESHOLD: 0.8,
  UNMUTE_PROTECTION_MESSAGES: 10, // Messaggi richiesti dopo unmute
  MIN_MESSAGE_LENGTH: 3, // Lunghezza minima per considerare il messaggio valido
  VARIETY_THRESHOLD: 0.7, // Soglia di varietà nei contenuti
};

const userActivity = new Map(); // Track user activity for raid detection
const unmuteProtection = new Map(); // Track users who were unmuted and need protection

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

// Funzione per verificare se è spam reale (DOPPIO CONTROLLO)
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

// Gestione attività utente per rilevamento raid
function trackUserActivity(authorId, content) {
  if (!userActivity.has(authorId)) {
    userActivity.set(authorId, { 
      messages: [], 
      lastCheckedMinute: Math.floor(Date.now() / (60 * 1000)) 
    });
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

  return userData;
}

// Controllo protezione post-unmute
function checkUnmuteProtection(authorId) {
  if (unmuteProtection.has(authorId)) {
    const protection = unmuteProtection.get(authorId);
    protection.messagesLeft--;
    
    if (protection.messagesLeft <= 0) {
      unmuteProtection.delete(authorId);
      console.log(`🛡️ Protezione post-unmute rimossa per utente ${authorId}`);
      return false;
    } else {
      console.log(`🛡️ Utente ${authorId} ha ancora ${protection.messagesLeft} messaggi di protezione`);
      return true;
    }
  }
  return false;
}

// Aggiunge protezione post-unmute
function addUnmuteProtection(userId) {
  unmuteProtection.set(userId, {
    messagesLeft: RAID_DETECTION.UNMUTE_PROTECTION_MESSAGES,
    timestamp: Date.now()
  });
}

// Controlla se l'utente dovrebbe essere punito per spam
function shouldPunishForSpam(authorId, userData) {
  // Controlla se l'utente ha inviato troppi messaggi in questo minuto
  if (userData.messages.length <= RAID_DETECTION.MAX_MESSAGES_PER_MINUTE) {
    return { shouldPunish: false, reason: 'Numero messaggi normale' };
  }

  // Controlla se l'utente è protetto post-unmute
  if (unmuteProtection.has(authorId)) {
    return { shouldPunish: false, reason: 'Protetto post-unmute' };
  }

  // DOPPIO CONTROLLO: Verifica se è spam reale o conversazione normale
  const isSpamDetected = isRealSpam(userData);
  
  if (!isSpamDetected) {
    return { shouldPunish: false, reason: 'Conversazione normale rilevata' };
  }

  return { shouldPunish: true, reason: 'Spam confermato dopo analisi automatica' };
}

module.exports = {
  RAID_DETECTION,
  trackUserActivity,
  checkUnmuteProtection,
  addUnmuteProtection,
  shouldPunishForSpam,
  isRealSpam
};
