/* ==========================================================================
   QUINTO — Ambient Particle Canvas Shader Engine
   Dynamically shifts color, velocity, and particle physics based on mood
   ========================================================================== */

class QuintoParticleCanvas {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.particleCount = 55;
    this.currentMood = 'calm';
    this.animationFrame = null;

    this.moodPalettes = {
      happy: ['rgba(251, 191, 36, 0.4)', 'rgba(245, 158, 11, 0.3)', 'rgba(252, 211, 77, 0.4)'],
      calm: ['rgba(56, 189, 248, 0.35)', 'rgba(129, 140, 248, 0.3)', 'rgba(167, 139, 250, 0.35)'],
      safe: ['rgba(52, 211, 153, 0.35)', 'rgba(16, 185, 129, 0.3)', 'rgba(110, 231, 183, 0.35)'],
      okay: ['rgba(148, 163, 184, 0.3)', 'rgba(96, 165, 250, 0.3)', 'rgba(192, 132, 252, 0.3)'],
      sad: ['rgba(99, 102, 241, 0.25)', 'rgba(129, 140, 248, 0.25)', 'rgba(192, 132, 252, 0.2)'],
      stressed: ['rgba(168, 85, 247, 0.25)', 'rgba(99, 102, 241, 0.25)', 'rgba(56, 189, 248, 0.25)'],
      lonely: ['rgba(129, 140, 248, 0.2)', 'rgba(167, 139, 250, 0.2)', 'rgba(224, 231, 255, 0.15)'],
      angry: ['rgba(251, 113, 133, 0.25)', 'rgba(244, 63, 94, 0.2)', 'rgba(168, 85, 247, 0.2)'],
      overwhelmed: ['rgba(99, 102, 241, 0.2)', 'rgba(56, 189, 248, 0.2)', 'rgba(167, 139, 250, 0.2)'],
      anxious: ['rgba(52, 211, 153, 0.25)', 'rgba(56, 189, 248, 0.25)', 'rgba(129, 140, 248, 0.25)']
    };

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.createParticles();
    this.animate();
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  setMood(mood) {
    if (this.moodPalettes[mood]) {
      this.currentMood = mood;
      this.particles.forEach(p => {
        const colors = this.moodPalettes[mood];
        p.color = colors[Math.floor(Math.random() * colors.length)];
      });
    }
  }

  createParticles() {
    this.particles = [];
    const colors = this.moodPalettes[this.currentMood] || this.moodPalettes.calm;
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        radius: Math.random() * 3 + 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        alpha: Math.random() * 0.7 + 0.3
      });
    }
  }

  animate() {
    if (!this.ctx || !this.canvas) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x = this.canvas.width;
      if (p.x > this.canvas.width) p.x = 0;
      if (p.y < 0) p.y = this.canvas.height;
      if (p.y > this.canvas.height) p.y = 0;

      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = p.color;
      this.ctx.shadowBlur = 12;
      this.ctx.shadowColor = p.color;
      this.ctx.fill();
    });

    this.animationFrame = requestAnimationFrame(() => this.animate());
  }
}

window.QuintoParticleCanvas = QuintoParticleCanvas;
