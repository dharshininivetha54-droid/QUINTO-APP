const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'quinto_db.json');

// Valid moods for validation
const VALID_MOODS = [
  'happy', 'calm', 'safe', 'okay', 'sad',
  'stressed', 'lonely', 'angry', 'overwhelmed', 'anxious'
];

// Initialize Database Schema if file doesn't exist
function initDB() {
  if (!fs.existsSync(DB_PATH)) {
    const initialData = {
      users: [
        {
          id: 'demo-user-123',
          email: 'demo.user@quinto.app',
          name: 'Demo Friend',
          picture: 'https://api.dicebear.com/7.x/avataaars/svg?seed=QuintoFriend',
          preferences: {
            theme: 'auto',
            verseMode: true,
            defaultSound: 'rain',
            soundVolume: 0.6
          }
        }
      ],
      moodLogs: [
        {
          id: 'log-1',
          userId: 'demo-user-123',
          mood: 'calm',
          timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
          note: 'Enjoyed a quiet morning walk'
        },
        {
          id: 'log-2',
          userId: 'demo-user-123',
          mood: 'happy',
          timestamp: new Date(Date.now() - 86400000).toISOString(),
          note: 'Completed a meaningful project step'
        }
      ],
      journals: [
        {
          id: 'j-1',
          userId: 'demo-user-123',
          title: 'A Gentle Beginning',
          content: 'Today I paused to take three slow breaths. The quiet environment helped me clear my thoughts.',
          mood: 'calm',
          createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
          updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
        }
      ]
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2), 'utf8');
    console.log('[DB] Initialized new database file at', DB_PATH);
  }
}

function readDB() {
  initDB();
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('[DB] Error reading database file:', err.message);
    return { users: [], moodLogs: [], journals: [] };
  }
}

function writeDB(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('[DB] Error writing database file:', err.message);
    return false;
  }
}

module.exports = {
  readDB,
  writeDB,
  VALID_MOODS,

  // User Operations
  getUserById: (id) => {
    const db = readDB();
    return db.users.find(u => u.id === id) || null;
  },

  getUserByEmail: (email) => {
    const db = readDB();
    return db.users.find(u => u.email === email) || null;
  },

  upsertUser: (userData) => {
    const db = readDB();
    const existingIndex = db.users.findIndex(u => u.email === userData.email || u.id === userData.id);
    let resultUser;
    if (existingIndex >= 0) {
      // Merge — preserve existing fields, overlay new data
      db.users[existingIndex] = { ...db.users[existingIndex], ...userData };
      resultUser = db.users[existingIndex];
    } else {
      db.users.push(userData);
      resultUser = userData;
    }
    const written = writeDB(db);
    if (!written) {
      console.error('[DB] Failed to persist user upsert for:', userData.id || userData.email);
    }
    return resultUser;
  },

  // Mood Log Operations
  getMoodLogs: (userId) => {
    const db = readDB();
    return db.moodLogs
      .filter(m => m.userId === userId)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  },

  addMoodLog: (moodData) => {
    const db = readDB();
    const newLog = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      ...moodData,
      timestamp: new Date().toISOString()
    };
    db.moodLogs.push(newLog);
    const written = writeDB(db);
    if (!written) {
      console.error('[DB] Failed to persist mood log');
      return null;
    }
    return newLog;
  },

  // Journal Operations
  getJournals: (userId) => {
    const db = readDB();
    return db.journals
      .filter(j => j.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  addJournal: (journalData) => {
    const db = readDB();
    const newJournal = {
      id: 'j-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      ...journalData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.journals.push(newJournal);
    const written = writeDB(db);
    if (!written) {
      console.error('[DB] Failed to persist journal entry');
      return null;
    }
    return newJournal;
  },

  updateJournal: (id, userId, updates) => {
    const db = readDB();
    const index = db.journals.findIndex(j => j.id === id && j.userId === userId);
    if (index === -1) return null;
    
    // Only allow updating safe fields
    const safeUpdates = {};
    if (updates.title !== undefined) safeUpdates.title = updates.title;
    if (updates.content !== undefined) safeUpdates.content = updates.content;
    if (updates.mood !== undefined) safeUpdates.mood = updates.mood;

    db.journals[index] = {
      ...db.journals[index],
      ...safeUpdates,
      updatedAt: new Date().toISOString()
    };
    const written = writeDB(db);
    if (!written) {
      console.error('[DB] Failed to persist journal update');
      return null;
    }
    return db.journals[index];
  },

  deleteJournal: (id, userId) => {
    const db = readDB();
    const index = db.journals.findIndex(j => j.id === id && j.userId === userId);
    if (index === -1) return false;

    db.journals.splice(index, 1);
    const written = writeDB(db);
    if (!written) {
      console.error('[DB] Failed to persist journal deletion');
      return false;
    }
    return true;
  }
};
