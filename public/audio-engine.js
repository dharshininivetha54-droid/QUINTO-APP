/* ==========================================================================
   QUINTO — Soothing Ambient Audio Synthesis Engine
   Re-engineered for ultra-soft, warm, organic, non-harsh soundscapes
   ========================================================================== */

class QuintoAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.currentTrack = null;
    this.masterVolume = 0.4;
    this.activeNodes = {};
  }

  initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.1);
    }
  }

  stopAll() {
    Object.keys(this.activeNodes).forEach(key => {
      this.stopTrack(key);
    });
    this.isPlaying = false;
    this.currentTrack = null;
  }

  stopTrack(name) {
    if (this.activeNodes[name]) {
      const { gainNode, sources } = this.activeNodes[name];
      if (gainNode && this.ctx) {
        gainNode.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.4);
        setTimeout(() => {
          if (sources) {
            sources.forEach(s => {
              try { s.stop(); s.disconnect(); } catch (e) {}
            });
          }
          delete this.activeNodes[name];
        }, 450);
      }
    }
  }

  playTrack(name, volume = 0.4) {
    this.initContext();

    if (this.activeNodes[name]) {
      this.stopTrack(name);
      return false;
    }

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gainNode.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.5);
    gainNode.connect(this.masterGain);

    let sources = [];

    switch (name) {
      case 'rain':
        sources = this.createSoothingRain(gainNode);
        break;
      case 'ocean':
        sources = this.createSoothingOcean(gainNode);
        break;
      case 'forest':
        sources = this.createSoothingForest(gainNode);
        break;
      case 'night':
        sources = this.createSoothingNight(gainNode);
        break;
      case 'binaural':
        sources = this.createSoothingBinaural(gainNode);
        break;
      default:
        sources = this.createSoothingRain(gainNode);
    }

    this.activeNodes[name] = { gainNode, sources };
    this.isPlaying = true;
    this.currentTrack = name;
    return true;
  }

  // Generate Warm Pink/Brownian Noise Buffer for Organic Soothing Sounds
  createWarmNoiseBuffer(seconds = 6) {
    const bufferSize = this.ctx.sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    
    // Pink noise filter algorithm (removes harsh high frequencies)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  // 1. Soothing Rain (Deep, Soft Rainfall on Leaves)
  createSoothingRain(targetGain) {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createWarmNoiseBuffer(6);
    noise.loop = true;

    // Ultra-soft lowpass filter cutoff at 320Hz
    const lpFilter = this.ctx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.setValueAtTime(320, this.ctx.currentTime);
    lpFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

    noise.connect(lpFilter);
    lpFilter.connect(targetGain);
    noise.start();

    return [noise];
  }

  // 2. Soothing Ocean (Gentle Rolling Waves)
  createSoothingOcean(targetGain) {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createWarmNoiseBuffer(6);
    noise.loop = true;

    const lpFilter = this.ctx.createBiquadFilter();
    lpFilter.type = 'lowpass';
    lpFilter.frequency.setValueAtTime(180, this.ctx.currentTime);

    // Ultra slow wave swell modulation (0.08 Hz)
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.08, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(140, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(lpFilter.frequency);

    noise.connect(lpFilter);
    lpFilter.connect(targetGain);

    noise.start();
    lfo.start();

    return [noise, lfo];
  }

  // 3. Soothing Forest Wind (Soft Breeze)
  createSoothingForest(targetGain) {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createWarmNoiseBuffer(6);
    noise.loop = true;

    const bpFilter = this.ctx.createBiquadFilter();
    bpFilter.type = 'bandpass';
    bpFilter.frequency.setValueAtTime(280, this.ctx.currentTime);
    bpFilter.Q.setValueAtTime(1.2, this.ctx.currentTime);

    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(120, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(bpFilter.frequency);

    noise.connect(bpFilter);
    bpFilter.connect(targetGain);

    noise.start();
    lfo.start();

    return [noise, lfo];
  }

  // 4. Soothing Night Ambience (Warm Soft Night Drone)
  createSoothingNight(targetGain) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(136.1, this.ctx.currentTime); // OM Tuning 136.1Hz

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.15, this.ctx.currentTime);

    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.05, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(0.05, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(oscGain.gain);

    osc.connect(oscGain);
    oscGain.connect(targetGain);

    osc.start();
    lfo.start();

    return [osc, lfo];
  }

  // 5. Soothing 432Hz Harmonic Binaural Chords
  createSoothingBinaural(targetGain) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();

    // Pure 432Hz and 216Hz Sub-harmonic Sine Waves
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(216, this.ctx.currentTime);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(432, this.ctx.currentTime);

    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.18, this.ctx.currentTime);

    osc1.connect(chordGain);
    osc2.connect(chordGain);
    chordGain.connect(targetGain);

    osc1.start();
    osc2.start();

    return [osc1, osc2];
  }
}

window.quintoAudio = new QuintoAudioEngine();
