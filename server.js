require('dotenv').config();

const express = require('express');
const cookieSession = require('cookie-session');
const path = require('path');
const db = require('./database');
const { OAuth2Client } = require('google-auth-library');

const app = express();
const PORT = process.env.PORT || 5000;

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// --------------------------------------------------------------------------
// Middleware
// --------------------------------------------------------------------------// --------------------------------------------------------------------------
// Middleware
// --------------------------------------------------------------------------
app.use(express.json({ limit: '1mb' }));
// Only the public folder is visible to the browser
app.use(express.static(path.join(__dirname, 'public')));

// Login session stored in a signed cookie
app.set('trust proxy', 1);
app.use(cookieSession({
  name: 'quinto',
  keys: [process.env.SESSION_SECRET],
  maxAge: 24 * 60 * 60 * 1000,
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production'
}));

// Request logger (development)
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    console.log(`[API] ${req.method} ${req.path}`);
  }
  next();
});

// Every API needs a login, except these
const OPEN_ROUTES = ['/health', '/config', '/auth/google', '/auth/logout'];

function requireLogin(req, res, next) {
  if (OPEN_ROUTES.includes(req.path)) return next();
  if (!req.session.userId) {
    return res.status(401).json({ success: false, error: 'Please sign in' });
  }
  req.userId = req.session.userId;
  next();
}

app.use('/api', requireLogin);

// --------------------------------------------------------------------------
// Health Check
// --------------------------------------------------------------------------
app.get('/api/config', (req, res) => {
  res.json({ clientId: process.env.GOOGLE_CLIENT_ID });
});

app.get('/api/health', (req, res) => {
  
  res.json({
    success: true,
    message: 'Quinto backend is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// --------------------------------------------------------------------------
// Auth & Profile Routes
// --------------------------------------------------------------------------

// POST /api/auth/google : verifies the token sent by the Google button
app.post('/api/auth/google', async (req, res) => {
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: req.body.credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    payload = ticket.getPayload();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Google sign-in failed' });
  }

  const userId = 'google-' + payload.sub;
  const existing = db.getUserById(userId);

  const user = db.upsertUser({
    id: userId,
    email: payload.email,
    name: payload.name || payload.email,
    picture: payload.picture,
    preferences: (existing && existing.preferences) || {
      verseMode: true,
      defaultSound: 'rain',
      soundVolume: 0.6
    }
  });

  req.session.userId = userId;
  res.json({ success: true, authType: 'google', user });
});

app.post('/api/auth/logout', (req, res) => {
  req.session = null;
  res.json({ success: true });
});

app.get('/api/user/profile', (req, res) => {
  const user = db.getUserById(req.userId);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }
  res.json({ success: true, user });
});

app.put('/api/user/preferences', (req, res) => {
  const user = db.getUserById(req.userId);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  user.preferences = { ...user.preferences, ...req.body };
  db.upsertUser(user);
  res.json({ success: true, preferences: user.preferences });
});

// --------------------------------------------------------------------------
// Mood Logging Routes
// --------------------------------------------------------------------------
app.get('/api/moods', (req, res) => {
  const logs = db.getMoodLogs(req.userId);
  res.json({ success: true, logs });
});

app.post('/api/moods', (req, res) => {
  const { mood, note } = req.body;

  // Validate mood
  if (!mood) {
    return res.status(400).json({ success: false, error: 'Mood is required' });
  }

  const sanitizedMood = String(mood).trim().toLowerCase();
  if (!db.VALID_MOODS.includes(sanitizedMood)) {
    return res.status(400).json({
      success: false,
      error: `Invalid mood. Allowed values: ${db.VALID_MOODS.join(', ')}`
    });
  }

  const sanitizedNote = note ? String(note).trim().substring(0, 500) : '';

  const log = db.addMoodLog({
    userId: req.userId,
    mood: sanitizedMood,
    note: sanitizedNote
  });

  if (!log) {
    return res.status(500).json({ success: false, error: 'Failed to save mood log' });
  }

  res.status(201).json({ success: true, log });
});

// --------------------------------------------------------------------------
// Journal Routes (Private, User-Isolated CRUD)
// --------------------------------------------------------------------------
app.get('/api/journal', (req, res) => {
  const entries = db.getJournals(req.userId);
  res.json({ success: true, entries });
});

app.post('/api/journal', (req, res) => {
  const { title, content, mood } = req.body;

  if (!title || !content) {
    return res.status(400).json({ success: false, error: 'Title and content are required' });
  }

  const sanitizedTitle = String(title).trim().substring(0, 200);
  const sanitizedContent = String(content).trim().substring(0, 10000);
  const sanitizedMood = mood ? String(mood).trim().toLowerCase() : 'calm';

  if (sanitizedTitle.length === 0 || sanitizedContent.length === 0) {
    return res.status(400).json({ success: false, error: 'Title and content cannot be empty' });
  }

  const entry = db.addJournal({
    userId: req.userId,
    title: sanitizedTitle,
    content: sanitizedContent,
    mood: sanitizedMood
  });

  if (!entry) {
    return res.status(500).json({ success: false, error: 'Failed to save journal entry' });
  }

  res.status(201).json({ success: true, entry });
});

app.put('/api/journal/:id', (req, res) => {
  const { id } = req.params;

  // Sanitize update fields
  const updates = {};
  if (req.body.title !== undefined) updates.title = String(req.body.title).trim().substring(0, 200);
  if (req.body.content !== undefined) updates.content = String(req.body.content).trim().substring(0, 10000);
  if (req.body.mood !== undefined) updates.mood = String(req.body.mood).trim().toLowerCase();

  const updated = db.updateJournal(id, req.userId, updates);
  if (!updated) {
    return res.status(404).json({ success: false, error: 'Journal entry not found or unauthorized' });
  }
  res.json({ success: true, entry: updated });
});

app.delete('/api/journal/:id', (req, res) => {
  const { id } = req.params;
  const deleted = db.deleteJournal(id, req.userId);
  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Journal entry not found or unauthorized' });
  }
  res.json({ success: true, message: 'Deleted successfully' });
});

// --------------------------------------------------------------------------
// API 404 Handler — must be BEFORE the SPA fallback
// --------------------------------------------------------------------------
app.all('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    error: `API endpoint not found: ${req.method} ${req.path}`
  });
});

// --------------------------------------------------------------------------
// Serve SPA fallback (only for non-API routes)
// --------------------------------------------------------------------------
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// --------------------------------------------------------------------------
// Global Error Handler
// --------------------------------------------------------------------------
app.use((err, req, res, next) => {
  console.error('[SERVER] Unhandled error:', err.message);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// --------------------------------------------------------------------------
// Start Server
// --------------------------------------------------------------------------
if (!process.env.GOOGLE_CLIENT_ID || !process.env.SESSION_SECRET) {
  console.error('Add GOOGLE_CLIENT_ID and SESSION_SECRET in .env');
  process.exit(1);
}

app.listen(PORT, () => {
  console.log('');
  console.log('🌸 ─────────────────────────────────────────────');
  console.log(`🌸  Quinto Calming App Server`);
  console.log(`🌸  Running on: http://localhost:${PORT}`);
  console.log(`🌸  Health check: http://localhost:${PORT}/api/health`);
  console.log('🌸');
  console.log('🌸  Auth mode: Google Sign-In');
  console.log('🌸  Database: JSON file (quinto_db.json)');
  console.log('🌸 ─────────────────────────────────────────────');
  console.log('');
});
