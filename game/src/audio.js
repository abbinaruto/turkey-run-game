// All sound is synthesized with WebAudio: no audio files, nothing fetched. The sound
// bank stays silent until the player first interacts (browsers block audio before a
// gesture), and a tiny step sequencer plays a cheerful autumn jig under the run.
export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicOn = true;
    this.musicStep = 0;
    this.musicTimer = 0;
  }

  /** Call from a user gesture; safe to call again later, it does nothing twice. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.context.destination);
    } catch (error) {
      this.context = null; // no audio on this browser: the game plays on silently
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, seconds, type, volume, when = 0, slideTo = 0) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  gobble() {
    // The turkey's own war-cry: four quick descending clucks.
    [520, 430, 360, 300].forEach((freq, index) => {
      this.tone(freq, 0.09, 'square', 0.16, index * 0.07, freq * 0.7);
    });
  }

  jump() {
    this.tone(280, 0.16, 'sine', 0.2, 0, 620);
  }

  dash() {
    this.tone(180, 0.2, 'sawtooth', 0.1, 0, 720);
  }

  pickup(golden) {
    this.tone(golden ? 880 : 660, 0.1, 'triangle', 0.2);
    this.tone(golden ? 1320 : 990, 0.14, 'triangle', 0.18, 0.07);
  }

  hit() {
    this.tone(160, 0.25, 'sawtooth', 0.25, 0, 60);
    this.tone(90, 0.3, 'square', 0.18, 0.02, 45);
  }

  farmerYell() {
    // "HEY! GET BACK HERE!" as a gruff descending honk.
    this.tone(220, 0.22, 'sawtooth', 0.2, 0, 140);
    this.tone(196, 0.22, 'sawtooth', 0.18, 0.16, 120);
  }

  hide() {
    this.tone(500, 0.12, 'sine', 0.12, 0, 240);
  }

  stage() {
    [523, 659, 784].forEach((freq, index) => this.tone(freq, 0.16, 'triangle', 0.16, index * 0.09));
  }

  caught() {
    [392, 330, 262, 196].forEach((freq, index) => {
      this.tone(freq, 0.3, 'sawtooth', 0.18, index * 0.18);
    });
  }

  escaped() {
    // A little victory jig.
    [523, 659, 784, 1047, 784, 1047].forEach((freq, index) => {
      this.tone(freq, 0.18, 'triangle', 0.2, index * 0.12);
    });
  }

  click() {
    this.tone(700, 0.06, 'sine', 0.14);
  }

  /** One step of the background jig; called from the game loop with elapsed seconds. */
  updateMusic(dt, running) {
    if (!this.context || this.muted || !this.musicOn || !running) return;
    this.musicTimer += dt;
    const stepSeconds = 0.21;
    while (this.musicTimer >= stepSeconds) {
      this.musicTimer -= stepSeconds;
      const melody = [392, 0, 523, 659, 0, 587, 523, 440, 392, 0, 440, 523, 587, 0, 659, 0];
      const bass = [131, 0, 0, 165, 0, 0, 196, 0, 131, 0, 0, 165, 0, 196, 0, 0];
      const note = melody[this.musicStep % melody.length];
      const low = bass[this.musicStep % bass.length];
      if (note > 0) this.tone(note, 0.18, 'triangle', 0.05);
      if (low > 0) this.tone(low, 0.3, 'sine', 0.07);
      this.musicStep += 1;
    }
  }
}
