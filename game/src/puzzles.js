// The three locks and how the room answers them. Each solved lock tips
// another chute: progress is what buries you, and also what lifts you.

import { SYMBOLS } from './config.js';

export function objectiveFor(s) {
  if (s.ending) return s.ending;
  if (s.doorOpen) return 'The hour door is open — walk out before the next chute.';
  if (!s.locks[0]) {
    if (!s.inv.has('scoop')) return 'Loot low first: toolbox, rug, grate — sand buries what you skip.';
    if (!s.inv.has('journal')) return 'Read Pell’s journal on the ledger desk.';
    return 'Keypad safe: read the four gauges in the poster’s arrow order.';
  }
  if (!s.locks[1]) return 'Sand mark ' + s.sand + ': it lifts you to the dial cabinet. Set the three symbols.';
  if (!s.inv.has('wholekey')) return 'Join the half-keys — B sleeps low, under the grate. Dig if you must.';
  if (!s.oiled) return 'Oil the crank (barrel, low — dig it back) before it will turn.';
  return 'Final lock: turn the crank the way the weathervane points.';
}

export function hintFor(s) {
  if (!s.locks[0] && !s.inv.has('journal')) return 'Hint: the ledger desk drawer is never locked. Pell liked an audience.';
  if (!s.locks[0]) return 'Hint: gauges left-to-right are ' + s.room.gauges.join(' ') +
    '; the poster arrows say read them ' + s.room.order.map((i) => i + 1).join('-') + '.';
  if (!s.locks[1]) return 'Hint: bookcase shows ' + s.room.dial[0] + ' then ' + s.room.dial[1] +
    '; the poster’s third mark is ' + s.room.dial[2] + '.';
  if (!s.inv.has('wholekey')) return 'Hint: half-key B is under the floor grate. Select the scoop, then dig.';
  if (!s.oiled) return 'Hint: the oil can is in the barrel, buried by now. Scoop first, click second.';
  return 'Hint: weathervane turns ' + s.room.crank.join(', ') + ' — left and right on the door panel.';
}

export function cycleSymbol(cur, dir = 1) {
  const i = SYMBOLS.indexOf(cur);
  return SYMBOLS[(i + dir + SYMBOLS.length) % SYMBOLS.length];
}

export function scoreFor(s) {
  let score = 1000 + Math.max(0, Math.floor(s.timeLeft)) * 2 + s.coins * 25;
  score -= s.hints * 40 + s.wrong * 15 + s.digs * 5;
  if (s.escaped && s.elapsed < 372) score += 300; // beat Mara Vane's ledger line
  return Math.max(0, score);
}

export function achievementsFor(s) {
  const got = [];
  if (s.flags.lootedLowFirst) got.push('Looted low before Lock 1');
  if (s.digs > 0) got.push('Dug a buried clue back');
  if (s.locks[0] && s.flags.keypadTries === 1) got.push('Keypad first try');
  if (s.locks[1] && s.flags.dialTries === 1) got.push('Dial first try');
  if (s.escaped && s.elapsed < 372) got.push('Beat Mara Vane (6:12)');
  if (s.escaped && s.hints === 0) got.push('No hints');
  if (s.escaped && s.wrong === 0) got.push('No wrong codes');
  if (s.escaped && s.sand <= 3) got.push('Escaped with sand to spare');
  if (s.flags.seeds >= 2) got.push('Found both glass seeds');
  return got;
}
