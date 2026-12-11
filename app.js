/* ==========================================================================
   QUINTO — Central SPA Application Controller
   Handles mood state, quotes, suggestions, routing, journal, history & sound UI
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // Initialize Particle Canvas Engine
  const particles = new window.QuintoParticleCanvas('particle-canvas');
  window.quintoBreathing.init();

  // ── Backend Connectivity Check ──────────────────────────────────────────
  // On startup, verify whether the backend is reachable and update the UI.
  (async function checkBackend() {
    const health = await window.quintoAPI.checkHealth();
    const indicator = document.getElementById('backend-status-indicator');
    if (indicator) {
      if (health.success) {
        indicator.textContent = '● Connected';
        indicator.className = 'backend-status connected';
        indicator.title = 'Backend server is running';
      } else {
        indicator.textContent = '● Offline Mode';
        indicator.className = 'backend-status offline';
        indicator.title = 'Backend unavailable — using local storage fallback';
      }
    }
  })();

  // Quote & Verse Database
  const quotesData = {
    happy: [
      { quote: "Every small joy is a quiet blessing worth celebrating.", category: "Peace" },
      { quote: "Keep shining your warm light on the world around you.", category: "Hope" },
      { quote: "Your happiness is a beautiful reminder of how far you've come.", category: "Self-worth" }
    ],
    calm: [
      { quote: "Peace is not the absence of trouble, but the presence of inner quiet.", category: "Peace" },
      { quote: "In the quiet stillness, you find your true strength.", category: "Strength" },
      { quote: "Take this gentle breath. You are exactly where you need to be.", category: "Patience" }
    ],
    safe: [
      { quote: "You are protected, valued, and worthy of rest.", category: "Comfort" },
      { quote: "Rest your shoulders. You are in a safe, quiet space.", category: "Peace" }
    ],
    okay: [
      { quote: "It is perfectly okay to just be okay today. Every step counts.", category: "Patience" },
      { quote: "Slow progress is still meaningful progress.", category: "Courage" }
    ],
    sad: [
      { quote: "Tears wash the heart clean. Be gentle with your tender soul today.", category: "Comfort" },
      { quote: "Joy will return like the morning sun after a quiet night.", category: "Hope" },
      { quote: "You do not have to carry everything all at once.", category: "Strength" }
    ],
    stressed: [
      { quote: "Pause for one moment. Exhale the noise, invite the quiet.", category: "Peace" },
      { quote: "You have overcome difficult days before; you will navigate this too.", category: "Courage" },
      { quote: "One step at a time is all that is required of you right now.", category: "Patience" }
    ],
    lonely: [
      { quote: "You are never truly alone. The quiet universe holds you with care.", category: "Comfort" },
      { quote: "Your gentle presence matters to more people than you know.", category: "Self-worth" }
    ],
    angry: [
      { quote: "Softness is not weakness; it is the ultimate expression of inner grace.", category: "Strength" },
      { quote: "Breathe through the heat until clarity shines through.", category: "Patience" }
    ],
    overwhelmed: [
      { quote: "Set down the heavy burden for just five minutes. You are allowed to rest.", category: "Comfort" },
      { quote: "Simplify this moment. Focus only on the breath right in front of you.", category: "Peace" }
    ],
    anxious: [
      { quote: "Your mind is trying to protect you, but right now, you are safe.", category: "Comfort" },
      { quote: "This feeling is temporary like a passing cloud in a vast sky.", category: "Hope" }
    ]
  };

  const verseComforts = [
    { text: "Be still, and know that you are deeply cared for.", source: "Inspirational Comfort" },
    { text: "Even in deep valleys, light will always find a way to reach you.", source: "Inspirational Comfort" },
    { text: "Peace I give to you; let not your heart be troubled, neither let it be afraid.", source: "Inspirational Comfort" }
  ];

  const moodSuggestions = {
    happy: ["Share a smile with someone", "Write down what made you smile", "Enjoy a gentle walk outside"],
    calm: ["Continue this peaceful rhythm", "Sip a cup of warm tea or water", "Stretch your shoulders gently"],
    safe: ["Allow your body to deeply relax", "Listen to soft rain ambient sounds", "Enjoy a quiet moment of gratitude"],
    okay: ["Take 3 slow breaths in", "Hydrate with a cool glass of water", "Give yourself credit for showing up"],
    sad: ["Wrap yourself in a warm blanket", "Write your feelings in your private journal", "Listen to comforting ocean waves"],
    stressed: ["Try a 4-7-8 relaxing breathing session", "Step away from screens for 5 minutes", "Unclench your jaw and drop your shoulders"],
    lonely: ["Reach out to a trusted friend or loved one", "Spend a moment listening to nature sounds", "Read a comforting quote"],
    angry: ["Take slow, deep exhalations", "Write out your thoughts freely in your journal", "Listen to calming binaural tones"],
    overwhelmed: ["Break your next step into one tiny task", "Do a 2-minute equal calm breathing cycle", "Close your eyes for 60 seconds"],
    anxious: ["Place your hand over your heart and feel your breath", "Drink a glass of water slowly", "Start a breathing session"]
  };

  // State Management
  let activeMood = 'calm';
  let activeView = 'home';
  let verseModeEnabled = true;

  // SPA Navigation Router
  const navTabs = document.querySelectorAll('.nav-tab');
  const viewSections = document.querySelectorAll('.view-section');

  function navigateToView(viewId) {
    activeView = viewId;
    viewSections.forEach(sec => {
      sec.classList.remove('active');
      if (sec.id === `view-${viewId}`) {
        sec.classList.add('active');
      }
    });

    navTabs.forEach(tab => {
      tab.classList.remove('active');
      if (tab.getAttribute('data-view') === viewId) {
        tab.classList.add('active');
      }
    });

    if (viewId === 'journal') renderJournalsList();
    if (viewId === 'history') renderMoodHistoryView();
  }

  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const viewId = tab.getAttribute('data-view');
      navigateToView(viewId);
    });
  });

  // Action links / quick buttons
  document.querySelectorAll('[data-navigate]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const target = el.getAttribute('data-navigate');
      navigateToView(target);
    });
  });

  // Mood Selection Logic
  const moodPills = document.querySelectorAll('.mood-pill');

  moodPills.forEach(pill => {
    pill.addEventListener('click', async () => {
      moodPills.forEach(p => p.classList.remove('selected'));
      pill.classList.add('selected');

      activeMood = pill.getAttribute('data-mood');
      document.body.setAttribute('data-mood', activeMood);

      // Update particle canvas colors
      if (particles) particles.setMood(activeMood);

      // Display personalized quote & suggestions
      renderPersonalizedContent(activeMood);

      // Log mood to API/Database
      const result = await window.quintoAPI.addMoodLog(activeMood);
      if (result._fallback) {
        showToast('Mood saved locally (backend offline).');
      }
    });
  });

  function renderPersonalizedContent(mood) {
    const quoteContainer = document.getElementById('personalized-quote-card');
    const suggestionList = document.getElementById('supportive-suggestions-list');

    const quotes = quotesData[mood] || quotesData.calm;
    const selected = quotes[Math.floor(Math.random() * quotes.length)];

    let html = `
      <div class="quote-category">${selected.category}</div>
      <blockquote class="quote-text">"${selected.quote}"</blockquote>
    `;

    // Append verse comfort if enabled
    if (verseModeEnabled && Math.random() > 0.4) {
      const v = verseComforts[Math.floor(Math.random() * verseComforts.length)];
      html += `
        <div class="verse-comfort-box">
          <i class="fa-solid fa-sparkles"></i> <span>"${v.text}"</span>
        </div>
      `;
    }

    if (quoteContainer) quoteContainer.innerHTML = html;

    // Render suggestions
    if (suggestionList) {
      const suggestions = moodSuggestions[mood] || moodSuggestions.calm;
      suggestionList.innerHTML = suggestions.map(s => `
        <li class="suggestion-item">
          <div class="suggestion-bullet"><i class="fa-solid fa-check"></i></div>
          <span>${s}</span>
        </li>
      `).join('');
    }
  }

  // Journal Management
  const journalForm = document.getElementById('journal-form');
  const journalSearch = document.getElementById('journal-search');

  if (journalForm) {
    journalForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.getElementById('journal-title').value;
      const content = document.getElementById('journal-content').value;
      const mood = activeMood;

      if (!title || !content) return;

      const result = await window.quintoAPI.addJournal(title, content, mood);
      journalForm.reset();

      if (result._fallback) {
        showToast('Entry saved locally (backend offline).');
      } else {
        showToast('Journal entry saved privately.');
      }
      renderJournalsList();
    });
  }

  async function renderJournalsList() {
    const listContainer = document.getElementById('journal-entries-list');
    if (!listContainer) return;

    const res = await window.quintoAPI.getJournals();
    const entries = res.entries || [];

    if (entries.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-book-bookmark"></i>
          <p>Your private journal is empty. Write your first reflection above!</p>
        </div>
      `;
      return;
    }

    const searchTerm = journalSearch ? journalSearch.value.toLowerCase() : '';

    const filtered = entries.filter(e => 
      e.title.toLowerCase().includes(searchTerm) || 
      e.content.toLowerCase().includes(searchTerm) ||
      e.mood.toLowerCase().includes(searchTerm)
    );

    listContainer.innerHTML = filtered.map(e => `
      <div class="glass-card journal-card">
        <div class="journal-card-header">
          <h4 class="journal-card-title">${escapeHTML(e.title)}</h4>
          <span class="journal-mood-tag mood-${e.mood}">${e.mood}</span>
        </div>
        <div class="journal-card-date">${new Date(e.createdAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
        <p class="journal-card-content">${escapeHTML(e.content)}</p>
        <div class="journal-card-footer">
          <button class="btn-delete-journal" data-id="${e.id}"><i class="fa-regular fa-trash-can"></i> Delete</button>
        </div>
      </div>
    `).join('');

    // Delete listeners
    listContainer.querySelectorAll('.btn-delete-journal').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        if (confirm('Delete this private journal entry?')) {
          const result = await window.quintoAPI.deleteJournal(id);
          renderJournalsList();
          if (result._fallback) {
            showToast('Entry deleted locally (backend offline).');
          } else {
            showToast('Entry deleted.');
          }
        }
      });
    });
  }

  if (journalSearch) {
    journalSearch.addEventListener('input', () => renderJournalsList());
  }

  // Sound Sanctuary Player Controls
  const soundCards = document.querySelectorAll('.sound-card');

  soundCards.forEach(card => {
    const playBtn = card.querySelector('.btn-play-sound');
    const volumeSlider = card.querySelector('.sound-volume');
    const trackName = card.getAttribute('data-sound');

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        const isPlaying = window.quintoAudio.playTrack(trackName, volumeSlider ? parseFloat(volumeSlider.value) : 0.6);
        if (isPlaying) {
          card.classList.add('playing');
          playBtn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
        } else {
          card.classList.remove('playing');
          playBtn.innerHTML = '<i class="fa-solid fa-play"></i> Play';
        }
      });
    }

    if (volumeSlider) {
      volumeSlider.addEventListener('input', (e) => {
        if (window.quintoAudio.activeNodes[trackName]) {
          const val = parseFloat(e.target.value);
          window.quintoAudio.activeNodes[trackName].gainNode.gain.setTargetAtTime(val, window.quintoAudio.ctx.currentTime, 0.1);
        }
      });
    }
  });

  // Mood History Render
  async function renderMoodHistoryView() {
    const container = document.getElementById('mood-history-list');
    if (!container) return;

    const res = await window.quintoAPI.getMoodLogs();
    const logs = res.logs || [];

    if (logs.length === 0) {
      container.innerHTML = `<div class="empty-state"><p>No mood check-ins recorded yet.</p></div>`;
      return;
    }

    container.innerHTML = logs.map(l => `
      <div class="history-item">
        <div class="history-mood-icon mood-${l.mood}">${getMoodEmoji(l.mood)}</div>
        <div class="history-details">
          <div class="history-mood-name">${l.mood.toUpperCase()}</div>
          <div class="history-time">${new Date(l.timestamp).toLocaleString()}</div>
        </div>
      </div>
    `).join('');
  }

  function getMoodEmoji(mood) {
    const map = {
      happy: '😊', calm: '😌', safe: '🛡️', okay: '👍', sad: '🌧️',
      stressed: '⚡', lonely: '🕯️', angry: '🌋', overwhelmed: '🌊', anxious: '🍃'
    };
    return map[mood] || '🌸';
  }

  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
  }

  // Toast Notification
  function showToast(msg) {
    const toast = document.getElementById('quinto-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
  }

  // ── Demo Sign-In ────────────────────────────────────────────────────────
  // DEVELOPMENT ONLY: This creates a demo user for testing.
  // It does NOT perform real Google OAuth authentication.
  // When GOOGLE_CLIENT_ID is configured, replace this with real OAuth flow.
  const btnGoogleAuth = document.getElementById('btn-google-auth');
  if (btnGoogleAuth) {
    btnGoogleAuth.addEventListener('click', async () => {
      const demoUser = {
        email: 'dharshini.cse@rcet.edu',
        name: 'Dharshini K',
        picture: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Dharshini'
      };
      const res = await window.quintoAPI.loginDemo(demoUser);

      if (res.authType === 'offline-fallback') {
        showToast(`Signed in offline as ${res.user.name}`);
      } else {
        showToast(`Welcome, ${res.user.name}! (Demo mode)`);
      }
      updateProfileUI(res.user);
    });
  }

  function updateProfileUI(user) {
    const nameEl = document.getElementById('profile-user-name');
    const emailEl = document.getElementById('profile-user-email');
    if (nameEl) nameEl.textContent = user.name || 'Quinto Member';
    if (emailEl) emailEl.textContent = user.email || 'friend@quinto.app';
  }

  // Safety Crisis Modal
  const btnSafety = document.getElementById('btn-safety-help');
  const safetyModal = document.getElementById('safety-modal');
  const closeSafetyBtn = document.getElementById('close-safety-modal');

  if (btnSafety && safetyModal) {
    btnSafety.addEventListener('click', () => safetyModal.classList.add('active'));
  }

  if (closeSafetyBtn && safetyModal) {
    closeSafetyBtn.addEventListener('click', () => safetyModal.classList.remove('active'));
    safetyModal.addEventListener('click', (e) => {
      if (e.target === safetyModal) safetyModal.classList.remove('active');
    });
  }

  // Initial Load Trigger
  renderPersonalizedContent('calm');
});
