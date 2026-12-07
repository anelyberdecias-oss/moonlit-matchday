// sound.js — all audio is synthesised with WebAudio: referee whistle, kick
// thump, crowd swell and a little goal arpeggio. No audio files are loaded.

export class SoundBox {
  constructor() {
    this.ctx = null;
    this.master = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  tone(freq, start, duration, type, volume, slideTo) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      this.tone(2350, i * 0.22, 0.16, 'square', 0.05, 2100);
      this.tone(2480, i * 0.22 + 0.03, 0.1, 'square', 0.03);
    }
  }

  kick(power = 0.5) {
    this.tone(120, 0, 0.09, 'sine', 0.22 * power + 0.05, 55);
  }

  postPing() {
    // The metallic ring of a shot clipping the woodwork.
    this.tone(1560, 0, 0.28, 'square', 0.045, 1180);
  }

  cheer(duration = 1.6, volume = 0.16) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const fade = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * fade;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
  }

  goalJingle() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => this.tone(freq, i * 0.11, 0.22, 'triangle', 0.12));
    this.cheer(2.2, 0.2);
  }
}
