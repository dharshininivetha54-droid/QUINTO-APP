/* ==========================================================================
   QUINTO — REST API Client & Storage Manager
   Handles backend database requests with automatic LocalStorage offline fallback.
   
   Architecture:
     User → app.js → QuintoAPIClient → Express server.js → database.js → quinto_db.json
   
   Offline Fallback:
     When the backend is unreachable, data is stored in LocalStorage as a
     temporary fallback. Console warnings are logged so developers can
     distinguish between backend-connected and offline modes.
   ========================================================================== */

class QuintoAPIClient {
  constructor() {
    this.baseURL = '/api';
    this.userId = localStorage.getItem('quinto_user_id') || 'demo-user-123';
    this.isBackendAvailable = null; // null = unknown, true/false after check
  }

  getHeaders() {
    return {
      'Content-Type': 'application/json',
      'x-user-id': this.userId
    };
  }

  // ── Health Check ────────────────────────────────────────────────────────
  // Tests whether the backend server is reachable.
  async checkHealth() {
    try {
      const res = await fetch(`${this.baseURL}/health`);
      if (!res.ok) throw new Error(`Health check returned ${res.status}`);
      const data = await res.json();
      this.isBackendAvailable = data.success === true;
      console.log('[Quinto API] Backend status:', this.isBackendAvailable ? '✅ Connected' : '❌ Unhealthy');
      return data;
    } catch (e) {
      this.isBackendAvailable = false;
      console.warn('[Quinto API] ⚠️ Backend is OFFLINE. Using LocalStorage fallback.', e.message);
      return { success: false, message: 'Backend unreachable' };
    }
  }

  // ── Authentication ──────────────────────────────────────────────────────

  // Demo/Development sign-in. This does NOT perform real Google OAuth.
  // It creates or retrieves a demo user on the backend.
  async loginDemo(userData) {
    try {
      const res = await fetch(`${this.baseURL}/auth/google`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(userData)
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Auth failed with status ${res.status}`);
      }
      const data = await res.json();
      if (data.user) {
        this.userId = data.user.id;
        localStorage.setItem('quinto_user_id', data.user.id);
        localStorage.setItem('quinto_user_profile', JSON.stringify(data.user));
      }
      this.isBackendAvailable = true;
      console.log('[Quinto API] Demo auth response:', data.authType, data.message);
      return data;
    } catch (e) {
      console.warn('[Quinto API] ⚠️ OFFLINE FALLBACK — Auth request failed:', e.message);
      this.isBackendAvailable = false;
      const user = {
        id: 'user-local-' + Date.now(),
        name: userData.name || 'Quinto Friend',
        email: userData.email || 'friend@quinto.app',
        picture: userData.picture || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Quinto'
      };
      localStorage.setItem('quinto_user_id', user.id);
      localStorage.setItem('quinto_user_profile', JSON.stringify(user));
      return { success: true, authType: 'offline-fallback', user };
    }
  }

  // Backward compatibility alias
  async loginGoogle(userData) {
    return this.loginDemo(userData);
  }

  // ── Mood Logging API ───────────────────────────────────────────────────

  async getMoodLogs() {
    try {
      const res = await fetch(`${this.baseURL}/moods`, { headers: this.getHeaders() });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `GET /moods failed with status ${res.status}`);
      }
      const data = await res.json();
      this.isBackendAvailable = true;
      return data;
    } catch (e) {
      console.warn('[Quinto API] ⚠️ OFFLINE FALLBACK — getMoodLogs:', e.message);
      this.isBackendAvailable = false;
      const localLogs = JSON.parse(localStorage.getItem('quinto_mood_logs') || '[]');
      return { success: true, logs: localLogs, _fallback: true };
    }
  }

  async addMoodLog(mood, note = '') {
    try {
      const res = await fetch(`${this.baseURL}/moods`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ mood, note })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `POST /moods failed with status ${res.status}`);
      }
      const data = await res.json();
      this.isBackendAvailable = true;
      return data;
    } catch (e) {
      console.warn('[Quinto API] ⚠️ OFFLINE FALLBACK — addMoodLog:', e.message);
      this.isBackendAvailable = false;
      const localLogs = JSON.parse(localStorage.getItem('quinto_mood_logs') || '[]');
      const newLog = {
        id: 'log-' + Date.now(),
        userId: this.userId,
        mood,
        note,
        timestamp: new Date().toISOString()
      };
      localLogs.unshift(newLog);
      localStorage.setItem('quinto_mood_logs', JSON.stringify(localLogs));
      return { success: true, log: newLog, _fallback: true };
    }
  }

  // ── Private Journal CRUD API ───────────────────────────────────────────

  async getJournals() {
    try {
      const res = await fetch(`${this.baseURL}/journal`, { headers: this.getHeaders() });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `GET /journal failed with status ${res.status}`);
      }
      const data = await res.json();
      this.isBackendAvailable = true;
      return data;
    } catch (e) {
      console.warn('[Quinto API] ⚠️ OFFLINE FALLBACK — getJournals:', e.message);
      this.isBackendAvailable = false;
      const localJournals = JSON.parse(localStorage.getItem('quinto_journals') || '[]');
      return { success: true, entries: localJournals, _fallback: true };
    }
  }

  async addJournal(title, content, mood) {
    try {
      const res = await fetch(`${this.baseURL}/journal`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ title, content, mood })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `POST /journal failed with status ${res.status}`);
      }
      const data = await res.json();
      this.isBackendAvailable = true;
      return data;
    } catch (e) {
      console.warn('[Quinto API] ⚠️ OFFLINE FALLBACK — addJournal:', e.message);
      this.isBackendAvailable = false;
      const localJournals = JSON.parse(localStorage.getItem('quinto_journals') || '[]');
      const newEntry = {
        id: 'j-' + Date.now(),
        userId: this.userId,
        title,
        content,
        mood: mood || 'calm',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      localJournals.unshift(newEntry);
      localStorage.setItem('quinto_journals', JSON.stringify(localJournals));
      return { success: true, entry: newEntry, _fallback: true };
    }
  }

  async deleteJournal(id) {
    try {
      const res = await fetch(`${this.baseURL}/journal/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `DELETE /journal/${id} failed with status ${res.status}`);
      }
      const data = await res.json();
      this.isBackendAvailable = true;
      return data;
    } catch (e) {
      console.warn('[Quinto API] ⚠️ OFFLINE FALLBACK — deleteJournal:', e.message);
      this.isBackendAvailable = false;
      let localJournals = JSON.parse(localStorage.getItem('quinto_journals') || '[]');
      localJournals = localJournals.filter(j => j.id !== id);
      localStorage.setItem('quinto_journals', JSON.stringify(localJournals));
      return { success: true, _fallback: true };
    }
  }
}

window.quintoAPI = new QuintoAPIClient();
