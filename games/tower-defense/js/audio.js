let AC = null;
let lastShootSnd = 0;
let lastArmorSnd = 0;
let soundOn = true;
let lastBoom = 0, lastZap = 0;
const buffers = new Map();

export function isSoundOn() { return soundOn; }

export function setSoundOn(val) {
  soundOn = Boolean(val);
}

export function audio() {
  if (!AC) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) AC = new Ctx();
    } catch (_) {}
  }
  if (AC && AC.state === "suspended") AC.resume();
  return AC;
}

function tone(freq, dur, type = "sine", vol = 0.06, slideTo = null, delay = 0) {
  if (!soundOn || !audio()) return;
  const t = AC.currentTime + delay;
  const o = AC.createOscillator();
  const g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(AC.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}

function noiseBurst(dur, vol = 0.04, lowpass = 900) {
  if (!soundOn || !audio()) return;
  const len = Math.max(1, Math.floor(AC.sampleRate * dur));
  if (!buffers.has(len)) {
    const buf = AC.createBuffer(1, len, AC.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    buffers.set(len, buf);
  }
  const src = AC.createBufferSource();
  src.buffer = buffers.get(len);
  const f = AC.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = lowpass;
  const g = AC.createGain();
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(AC.destination);
  src.start();
}

export const SND = {
  shoot(type) {
    const n = performance.now();
    if (n - lastShootSnd < 85) return;
    lastShootSnd = n;
    if (type === "sniper") {
      noiseBurst(0.11, 0.055, 2800);
      tone(520, 0.14, "sawtooth", 0.04, 110);
    } else if (type === "frost") {
      tone(1180 + Math.random() * 160, 0.08, "sine", 0.022, 680);
    } else if (type === "rockets") {
      noiseBurst(0.31, 0.068, 1700);
      tone(160, 0.24, "triangle", 0.027, 780);
    } else if (type === "flame") {
      noiseBurst(0.21, 0.078, 880);
    } else if (type === "cannon") {
      noiseBurst(0.14, 0.07, 850);
      tone(140, 0.16, "triangle", 0.065, 45);
    } else {
      noiseBurst(0.055, 0.073, 2900);
      tone(type === "flak" ? 310 : 230, 0.075, "triangle", 0.046, 62);
    }
  },
  armorClank() {
    const n = performance.now();
    if (n - lastArmorSnd < 140) return;
    lastArmorSnd = n;
    tone(980, 0.06, "square", 0.012, 420);
  },
  boom() {
    if (performance.now() - lastBoom < 85) return;
    lastBoom = performance.now();
    noiseBurst(0.28, 0.075, 540);
    tone(125, 0.24, "sawtooth", 0.05, 42);
  },
  zap() {
    if (performance.now() - lastZap < 100) return;
    lastZap = performance.now();
    tone(1320 + Math.random() * 220, 0.09, "sawtooth", 0.02, 260);
    noiseBurst(0.05, 0.02, 3400);
  },
  coin() {
    tone(1320, 0.09, "sine", 0.032, null, 0);
    tone(1760, 0.14, "sine", 0.028, null, 0.055);
  },
  build() {
    noiseBurst(0.07, 0.03, 700);
    tone(310, 0.09, "triangle", 0.055, 390, 0);
    tone(480, 0.13, "triangle", 0.055, null, 0.065);
  },
  upgrade() {
    [440, 554, 659].forEach((f, i) => tone(f, 0.13, "triangle", 0.045, null, i * 0.055));
  },
  leak() {
    tone(210, 0.3, "sawtooth", 0.07, 82);
  },
  error() {
    tone(160, 0.14, "square", 0.038, 130);
  },
  wave() {
    [392, 523, 659].forEach((f, i) => tone(f, 0.18, "triangle", 0.055, null, i * 0.085));
  },
  ability() {
    tone(220, 0.45, "sawtooth", 0.045, 880);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, "triangle", 0.065, null, i * 0.14));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, "triangle", 0.065, null, i * 0.17));
  }
};
