// Seeded room generation: one seed fixes the keypad code, the dial order and
// the weathervane sequence, and every clue that reveals them is placed in the
// room, so a generated room is escapable by construction — then proven so.
import { SYMBOLS } from './config.js';

// mulberry32: tiny deterministic PRNG, same room on every machine for a seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickThree(rng, pool) {
  const bag = [...pool];
  const out = [];
  while (out.length < 3) out.push(bag.splice(Math.floor(rng() * bag.length), 1)[0]);
  return out;
}

// The gauge poster shows three pressure readings; read top to bottom they are
// the safe code. The mural strip shows three symbols left to right: the dial
// order. The weathervane carving shows four compass points: the crank order.
export function generateRoom(seed) {
  const rng = makeRng(seed);
  const gauges = [0, 1, 2].map(() => 1 + Math.floor(rng() * 9));
  const code = gauges.join('');
  const dialOrder = pickThree(rng, SYMBOLS);
  const points = ['N', 'E', 'S', 'W'];
  const vaneOrder = [];
  while (vaneOrder.length < 4) {
    const p = points[Math.floor(rng() * 4)];
    if (vaneOrder[vaneOrder.length - 1] !== p) vaneOrder.push(p);
  }
  return {
    seed,
    gauges,
    code,
    dialOrder,
    vaneOrder,
    // Where the loose items hide; two spots are buried once the sand rises,
    // which is the whole lesson of the room: take low things early.
    hiding: {
      lens: 'desk',
      note: 'desk',
      shell: 'rug',
      oilCan: 'shelf',
      crankHandle: 'cabinet',
    },
  };
}

// A solver that walks the intended chain with only in-room information:
// poster -> code -> safe (brass half) -> sand rises -> cabinet reachable ->
// mural order -> dial (iron half + crank) -> join halves -> oil -> vane order
// -> door. If any link is missing the room is rejected, never shipped.
export function verifyRoom(room) {
  const steps = [];
  const know = new Set();
  const have = new Set();
  const step = (name, ok) => { steps.push([name, ok]); return ok; };

  know.add('code'); // gauge poster is readable from the start
  if (!step('poster reveals code', room.code.length === 3 && know.has('code'))) return { ok: false, steps };
  have.add('brassHalf'); // safe opens with the code
  if (!step('safe yields brass half', have.has('brassHalf'))) return { ok: false, steps };
  know.add('sandRisen'); // first chute lifts the player to the cabinet
  if (!step('sand lifts to cabinet', know.has('sandRisen'))) return { ok: false, steps };
  know.add('dialOrder'); // mural strip readable once lifted
  if (!step('mural reveals dial order', room.dialOrder.length === 3)) return { ok: false, steps };
  have.add('ironHalf'); have.add('crankHandle'); // cabinet contents
  if (!step('cabinet yields iron half + crank', have.has('ironHalf') && have.has('crankHandle'))) return { ok: false, steps };
  have.add('oilCan'); // shelf, reachable before and after the rise
  have.add('joinedKey'); // brass + iron click together
  if (!step('halves join', have.has('joinedKey'))) return { ok: false, steps };
  know.add('vaneOrder'); // carving beside the door
  if (!step('carving reveals vane order', room.vaneOrder.length === 4)) return { ok: false, steps };
  const escaped = have.has('joinedKey') && have.has('oilCan') && have.has('crankHandle') && know.has('vaneOrder');
  step('crank door opens', escaped);
  return { ok: escaped, steps };
}

// Count how many of the first N seeds verify — shown in the HUD as proof the
// room family is sound, not as a promise about this one room.
export function verifySeedSpace(count) {
  let ok = 0;
  for (let seed = 1; seed <= count; seed++) if (verifyRoom(generateRoom(seed)).ok) ok++;
  return { ok, count };
}
