// Tiny WebAudio voice: clicks with weight, a sand hiss, lock clunks.
// No audio files, no network — oscillators and filtered noise only.

let ctx = null;
function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}

function hiss(dur = 0.9, gain = 0.05) {
  const c = ac(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 4200;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination); src.start();
}

export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.05),
  pickup: () => { tone(880, 0.09, 'triangle', 0.07); setTimeout(() => tone(1320, 0.12, 'triangle', 0.06), 70); },
  dig: () => hiss(0.35, 0.07),
  sand: () => hiss(1.4, 0.09),
  wrong: () => tone(160, 0.22, 'sawtooth', 0.05, -60),
  key: () => tone(1180, 0.05, 'square', 0.03),
  dial: () => tone(420, 0.08, 'triangle', 0.06, 120),
  lock: () => { tone(220, 0.18, 'square', 0.07, -120); setTimeout(() => tone(990, 0.2, 'triangle', 0.07), 140); },
  crank: () => tone(300, 0.16, 'sawtooth', 0.04, 180),
  escape: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.08), i * 130)),
};
