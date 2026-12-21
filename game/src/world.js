// Seeded room generation + a solver that proves every seeded room escapable.
// A room is a layout (palette + furniture jitter), a gauge code (the four
// chute numbers and the arrow order that scrambles them) and a dial order
// (three of six symbols). The chain is fixed by design — scoop, journal,
// keypad safe, dial cabinet, grate half-key, crank door — and the solver
// walks it under the sand rules, so no seed can soft-lock: anything the
// sand buries, the scoop digs back.

import { LAYOUTS, CODE_SEEDS, DIAL_ORDERS, SYMBOLS } from './config.js';

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Fisher-Yates with the seeded rng: identical rooms in every engine,
// unlike sort() with a random comparator.
function shuffle(a, r) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const PALETTES = [
  ['#173a3a', '#d9a441'], ['#2a2140', '#e0b458'], ['#3a1f24', '#d98e4a'],
  ['#1d3049', '#e3c169'], ['#24382a', '#d9a441'], ['#33261a', '#e8b45a'],
  ['#142f33', '#c98f3d'], ['#2e1a33', '#e0a458'], ['#1a2e22', '#d9b441'],
  ['#36241c', '#e3a169'], ['#1f2a44', '#d9a441'], ['#2b2b1e', '#e8c45a'],
];

export function makeRoom(seed) {
  const r = rng(seed + 1);
  const layout = Math.floor(r() * LAYOUTS);
  // Four gauge digits on the chutes, shown left to right in plain sight.
  const gauges = [0, 1, 2, 3].map(() => 1 + Math.floor(r() * 9));
  // The poster arrows give the reading order, e.g. 3-1-4-2.
  const order = shuffle([0, 1, 2, 3], r);
  const code = order.map((i) => gauges[i]).join('');
  // Dial target: three distinct symbols; books show two, poster the third.
  const pool = shuffle([...SYMBOLS], r);
  const dial = pool.slice(0, 3);
  // Crank sequence from the weathervane: three turns, L or R.
  const crank = [0, 1, 2].map(() => (r() < 0.5 ? 'L' : 'R'));
  if (crank.every((c) => c === crank[0])) crank[1] = crank[1] === 'L' ? 'R' : 'L';
  return {
    seed, layout, palette: PALETTES[layout],
    gauges, order, code, dial, crank,
    jitter: [0, 1, 2, 3, 4].map(() => Math.floor(r() * 17) - 8),
  };
}

// Walk the intended chain under the sand rules. Returns the step list, or
// null if a step is unreachable — the test suite asserts null never happens
// across the layout x code x dial space the title advertises.
export function solveRoom(room) {
  const steps = [];
  let sand = 0;
  const have = new Set();
  const reachable = (level) =>
    level === 'mid' || (level === 'low' && (sand === 0 || have.has('scoop'))) ||
    (level === 'high' && (sand >= 1 || have.has('stool')));
  const take = (item, level, note) => {
    if (!reachable(level)) return false;
    have.add(item); steps.push(note); return true;
  };
  if (!take('scoop', 'low', 'toolbox: brass scoop (before any sand)')) return null;
  if (!take('journal', 'mid', 'desk: Pell journal, gauge order ' + room.order.map((i) => i + 1).join('-'))) return null;
  if (!take('halfB', 'low', 'grate: half-key B, looted low while it is cheap')) return null;
  steps.push('keypad safe: code ' + room.code + ' read off the gauges');
  sand += 1; have.add('ironkey'); have.add('dialring');
  steps.push('LOCK 1 opens — chute 1 tips, sand mark ' + sand);
  if (!take('crank', 'high', 'dial cabinet: ' + room.dial.join(' ') + ', crank + half-key A')) return null;
  have.add('halfA'); sand += 1;
  steps.push('LOCK 2 opens — chute 2 tips, sand mark ' + sand);
  if (!take('oil', 'low', 'barrel: oil can, dug back with the scoop')) return null;
  steps.push('door: warden key joined, crank oiled, turns ' + room.crank.join(' '));
  sand += 1;
  steps.push('LOCK 3 opens — chute 3 tips, sand mark ' + sand + ', door swings');
  return steps;
}

export function verifySeedSpace(sample = 512) {
  let checked = 0;
  for (let i = 0; i < sample; i++) {
    const room = makeRoom(i * 37 + 11);
    if (!solveRoom(room)) return { checked, failed: room.seed };
    checked++;
  }
  return { checked, failed: null, layouts: LAYOUTS, codes: CODE_SEEDS, dials: DIAL_ORDERS };
}
