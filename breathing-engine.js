/* ==========================================================================
   QUINTO — 3D Interactive Breathing Controller
   Guides user through relaxing breathing exercises with expanding 3D visual orb
   ========================================================================== */

class QuintoBreathingEngine {
  constructor() {
    this.isActive = false;
    this.currentPattern = 'relax'; // 'relax' (4-7-8), 'box' (4-4-4-4), 'calm' (5-5)
    this.phase = 'idle'; // 'in', 'hold', 'out', 'hold2'
    this.timer = null;
    this.elapsedSeconds = 0;
    this.totalTimer = null;
    
    this.patterns = {
      relax: { name: '4-7-8 Deep Relaxation', in: 4, hold: 7, out: 8, hold2: 0 },
      box: { name: 'Box Focus Breathing', in: 4, hold: 4, out: 4, hold2: 4 },
      calm: { name: 'Equal Calm Rhythm', in: 5, hold: 0, out: 5, hold2: 0 }
    };

    this.orbEl = null;
    this.guidanceEl = null;
    this.phaseTimerEl = null;
    this.patternSelectEl = null;
  }

  init() {
    this.orbEl = document.getElementById('breathing-orb');
    this.guidanceEl = document.getElementById('breathing-guidance');
    this.phaseTimerEl = document.getElementById('breathing-phase-timer');
    this.patternSelectEl = document.getElementById('breathing-pattern-select');

    if (this.patternSelectEl) {
      this.patternSelectEl.addEventListener('change', (e) => {
        this.currentPattern = e.target.value;
        this.reset();
      });
    }
  }

  setPattern(patternKey) {
    if (this.patterns[patternKey]) {
      this.currentPattern = patternKey;
      if (this.patternSelectEl) this.patternSelectEl.value = patternKey;
      this.reset();
    }
  }

  start() {
    if (this.isActive) return;
    this.isActive = true;
    this.runPhaseSequence();

    // Start background ambient sound if audio engine available
    if (window.quintoAudio && !window.quintoAudio.isPlaying) {
      window.quintoAudio.playTrack('rain', 0.5);
    }
  }

  pause() {
    this.isActive = false;
    clearTimeout(this.timer);
    if (this.guidanceEl) this.guidanceEl.textContent = 'Paused. Tap Start to resume.';
    if (this.orbEl) this.orbEl.className = 'breathing-orb idle';
  }

  reset() {
    this.pause();
    this.phase = 'idle';
    if (this.guidanceEl) this.guidanceEl.textContent = 'Breathe in... Hold... Breathe out';
    if (this.phaseTimerEl) this.phaseTimerEl.textContent = 'Ready';
    if (this.orbEl) this.orbEl.className = 'breathing-orb idle';
  }

  runPhaseSequence() {
    if (!this.isActive) return;

    const pattern = this.patterns[this.currentPattern];

    // Phase 1: Inhale
    this.phase = 'in';
    this.updateUI('Breathe In Gently', pattern.in, 'inhale');
    if (this.orbEl) this.orbEl.className = `breathing-orb inhale duration-${pattern.in}`;

    this.timer = setTimeout(() => {
      if (!this.isActive) return;

      // Phase 2: Hold (if pattern has hold)
      if (pattern.hold > 0) {
        this.phase = 'hold';
        this.updateUI('Hold Your Breath', pattern.hold, 'hold');
        if (this.orbEl) this.orbEl.className = `breathing-orb hold duration-${pattern.hold}`;

        this.timer = setTimeout(() => {
          this.runExhalePhase(pattern);
        }, pattern.hold * 1000);
      } else {
        this.runExhalePhase(pattern);
      }
    }, pattern.in * 1000);
  }

  runExhalePhase(pattern) {
    if (!this.isActive) return;

    // Phase 3: Exhale
    this.phase = 'out';
    this.updateUI('Slowly Breathe Out', pattern.out, 'exhale');
    if (this.orbEl) this.orbEl.className = `breathing-orb exhale duration-${pattern.out}`;

    this.timer = setTimeout(() => {
      if (!this.isActive) return;

      // Phase 4: Hold 2 (for box breathing)
      if (pattern.hold2 > 0) {
        this.phase = 'hold2';
        this.updateUI('Pause & Hold', pattern.hold2, 'hold');
        if (this.orbEl) this.orbEl.className = `breathing-orb hold duration-${pattern.hold2}`;

        this.timer = setTimeout(() => {
          if (this.isActive) this.runPhaseSequence();
        }, pattern.hold2 * 1000);
      } else {
        if (this.isActive) this.runPhaseSequence();
      }
    }, pattern.out * 1000);
  }

  updateUI(text, seconds, stateClass) {
    if (this.guidanceEl) this.guidanceEl.textContent = text;
    let count = seconds;

    if (this.phaseTimerEl) this.phaseTimerEl.textContent = `${count}s`;

    const countdown = setInterval(() => {
      count--;
      if (count > 0 && this.isActive && this.phaseTimerEl) {
        this.phaseTimerEl.textContent = `${count}s`;
      } else {
        clearInterval(countdown);
      }
    }, 1000);
  }
}

window.quintoBreathing = new QuintoBreathingEngine();
