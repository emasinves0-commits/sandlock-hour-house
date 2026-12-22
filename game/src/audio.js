// Procedural sound: sand, clicks and a low room tone, all synthesized with
// WebAudio so the game ships no audio files and loads nothing from a network.
let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, seconds, type = 'sine', gain = 0.2, slideTo = null) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

// Filtered noise burst: the sound of a chute tipping its sand.
function sandNoise(seconds, gain = 0.25) {
  if (!ensureAudio()) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, t);
  filter.frequency.exponentialRampToValueAtTime(500, t + seconds);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  click() { tone(880, 0.06, 'triangle', 0.12); },
  pickup() { tone(660, 0.12, 'sine', 0.18, 990); },
  keypad() { tone(1175, 0.07, 'square', 0.06); },
  wrong() { tone(160, 0.25, 'sawtooth', 0.12, 110); },
  unlock() { tone(523, 0.15, 'triangle', 0.2); setTimeout(() => tone(784, 0.2, 'triangle', 0.2), 90); },
  pour() { sandNoise(2.2, 0.3); },
  dial() { tone(440, 0.1, 'triangle', 0.15, 554); },
  crank() { tone(98, 0.4, 'sawtooth', 0.1, 147); sandNoise(0.4, 0.08); },
  join() { tone(1318, 0.1, 'triangle', 0.2); setTimeout(() => tone(1760, 0.16, 'sine', 0.18), 70); },
  escape() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.2), i * 130));
    sandNoise(1.6, 0.15);
  },
};
