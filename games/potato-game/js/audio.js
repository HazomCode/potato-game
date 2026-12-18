// Audio nodes are created synchronously inside the first user gesture.
export class Sound {
  constructor(muted) {
    this.muted = muted;
  }

  unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!this.ctx) {
        this.ctx = new Audio();
        this.output = this.ctx.createGain();
        this.output.gain.value = this.muted ? 0 : 0.38;
        this.output.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null;
    }
  }

  toggle() {
    this.muted = !this.muted;
    if (this.ctx) this.output.gain.setTargetAtTime(this.muted ? 0 : 0.38, this.ctx.currentTime, 0.008);
    this.play('click');
  }

  tone(hz, length, end = hz, delay = 0, wave = 'sine', volume = 0.32) {
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + length);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(this.output);
    osc.start(t);
    osc.stop(t + length);
  }

  play(type, combo = 0) {
    if (!this.ctx || this.muted) return;
    const chord = (notes, gap, duration) => notes.forEach((hz, i) =>
      this.tone(hz, duration, hz, i * gap, 'triangle'));
    switch (type) {
      case 'click': this.tone(650, 0.11, 990); break;
      case 'jump': this.tone(260, 0.28, 850); break;
      case 'land': this.tone(130, 0.12, 42); break;
      case 'potato': {
        const note = 523 * 2 ** (Math.min(combo, 12) / 12);
        chord([note, note * 1.5], 0.055, 0.19);
        break;
      }
      case 'star': chord([988, 1319, 1568, 1976], 0.048, 0.29); break;
      case 'heart': chord([659, 988, 1319], 0.09, 0.34); break;
      case 'chili': this.tone(180, 0.44, 1240, 0, 'triangle'); chord([523, 784, 1047], 0.09, 0.29); break;
      case 'hit': this.tone(225, 0.35, 40, 0, 'sawtooth', 0.24); this.tone(90, 0.32, 32); break;
      case 'smash': this.tone(460, 0.19, 54, 0, 'square', 0.13); break;
      case 'level':
      case 'win': chord([523, 659, 784, 1047, 1568], 0.105, 0.44); break;
      case 'over': chord([392, 330, 294, 196], 0.18, 0.58); break;
    }
  }
}
