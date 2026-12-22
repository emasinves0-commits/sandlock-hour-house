// Puzzle state and rules: what each lock needs, what the sand buries, and
// which hint the room offers when it has stalled. No drawing lives here.
import { CLOCK } from './config.js';

export function freshState(room) {
  return {
    room,
    startedAt: null,
    secondsLeft: CLOCK.totalSeconds,
    sandLevel: 0,            // 0, 1, 2, 3 — one per opened lock
    pour: 0,                 // 0..1 progress of the current chute pour
    locks: { safe: false, dial: false, door: false },
    inventory: [],
    selected: null,
    readPoster: false,
    readMural: false,
    readCarving: false,
    oiled: false,
    crankTurns: [],          // compass points turned so far
    keypadEntry: '',
    dialEntry: [],
    achievements: new Set(),
    lastProgressAt: 0,       // seconds elapsed at last real progress
    message: 'Warden Pell locks the hour-house door. \u201cEight minutes. The sand is the ladder.\u201d',
    over: null,              // ending key once finished
    panel: null,             // 'keypad' | 'dial' | null
  };
}

export function elapsed(state) {
  return CLOCK.totalSeconds - state.secondsLeft;
}

export function award(state, id) {
  if (!state.achievements.has(id)) {
    state.achievements.add(id);
    return true;
  }
  return false;
}

export function give(state, itemId) {
  if (!state.inventory.includes(itemId)) state.inventory.push(itemId);
}

export function has(state, itemId) {
  return state.inventory.includes(itemId);
}

function progress(state) {
  state.lastProgressAt = elapsed(state);
}

// Opening a lock tips its chute: the floor climbs, low clues go under.
export function openLock(state, lockId) {
  if (state.locks[lockId]) return false;
  state.locks[lockId] = true;
  state.sandLevel = Math.min(3, state.sandLevel + 1);
  state.pour = 0.0001; // animation runs until it reaches 1
  progress(state);
  return true;
}

// Low hotspots are buried once the first chute has tipped.
export function isBuried(state, spot) {
  return state.sandLevel >= 1 && (spot === 'rug' || spot === 'floorboard');
}

// The cabinet sits high: only risen sand puts it within reach.
export function cabinetReachable(state) {
  return state.sandLevel >= 1;
}

export function tryKeypad(state, digit) {
  state.keypadEntry = (state.keypadEntry + digit).slice(-3);
  if (state.keypadEntry.length < 3) return 'typing';
  if (state.keypadEntry === state.room.code) {
    state.keypadEntry = '';
    state.panel = null;
    give(state, 'brassHalf');
    openLock(state, 'safe');
    award(state, 'first-pour');
    if (state.readPoster) award(state, 'plain-sight');
    state.message = 'The safe clicks open: a brass half-key. Above you, a chute tips — sand pours in and the floor begins to climb.';
    return 'opened';
  }
  state.keypadEntry = '';
  state.message = 'The keypad buzzes, unimpressed. The gauge poster is still right there.';
  return 'wrong';
}

export function tryDial(state, symbol) {
  state.dialEntry.push(symbol);
  const want = state.room.dialOrder;
  const at = state.dialEntry.length - 1;
  if (state.dialEntry[at] !== want[at]) {
    state.dialEntry = [];
    state.message = 'A dial ring grinds back to blank. The mural order, left to right.';
    return 'wrong';
  }
  if (state.dialEntry.length === 3) {
    state.dialEntry = [];
    state.panel = null;
    give(state, 'ironHalf');
    give(state, 'crankHandle');
    openLock(state, 'dial');
    award(state, 'dial-true');
    state.message = 'The cabinet swings open: an iron half-key and a crank handle. The second chute tips; sand climbs to your knees.';
    return 'opened';
  }
  return 'turning';
}

export function joinHalves(state) {
  if (!has(state, 'brassHalf') || !has(state, 'ironHalf')) return false;
  state.inventory = state.inventory.filter((i) => i !== 'brassHalf' && i !== 'ironHalf');
  give(state, 'joinedKey');
  award(state, 'joined');
  progress(state);
  state.message = 'Brass meets iron with a clean click. One true key.';
  return true;
}

// The crank door: handle fitted, oiled, key turned, then four turns in the
// weathervane order. Wrong order resets the turns, never the whole room.
export function tryCrankTurn(state, point) {
  if (!has(state, 'crankHandle')) {
    state.message = 'The door socket is empty. It wants a crank handle.';
    return 'no-handle';
  }
  if (!state.oiled) {
    state.message = 'The crank screams and refuses. It wants oil first.';
    return 'dry';
  }
  if (!has(state, 'joinedKey')) {
    state.message = 'The keyhole beside the crank is one whole keyhole. Half-keys will not do.';
    return 'no-key';
  }
  state.crankTurns.push(point);
  const want = state.room.vaneOrder;
  const at = state.crankTurns.length - 1;
  if (state.crankTurns[at] !== want[at]) {
    state.crankTurns = [];
    state.message = 'The mechanism resets with a sigh of sand. The carving shows the order.';
    return 'wrong';
  }
  progress(state);
  if (state.crankTurns.length === 4) {
    openLock(state, 'door');
    award(state, 'vane-order');
    if (elapsed(state) < CLOCK.rivalSeconds) award(state, 'beat-mara');
    if (has(state, 'shell')) award(state, 'keepsake');
    state.over = elapsed(state) < CLOCK.rivalSeconds ? 'swift' : 'buried';
    state.message = 'The crank door rolls aside on a wave of sand. Daylight.';
    return 'escaped';
  }
  state.message = `The crank turns ${point}. Something deep in the wall agrees. (${state.crankTurns.length}/4)`;
  return 'turning';
}

// Hints are stall-only: nothing for the first 45 quiet seconds, then the
// room itself points at the next honest step.
export function currentHint(state) {
  if (state.over) return null;
  if (elapsed(state) - state.lastProgressAt < CLOCK.hintStallSeconds) return null;
  if (!state.locks.safe) return 'Hint: the gauge poster\u2019s three readings, top to bottom, are the safe code.';
  if (!state.locks.dial) return 'Hint: stand on the risen sand — the mural strip and the dial cabinet are in reach now.';
  if (!has(state, 'joinedKey')) return 'Hint: select one half-key, then click the other. They were made to join.';
  if (!state.oiled) return 'Hint: the oil can is on the shelf. Oil the crank before turning it.';
  return 'Hint: turn the crank in the weathervane carving\u2019s order, beside the door.';
}

export function tickClock(state, dt) {
  if (state.over || state.startedAt === null) return;
  state.secondsLeft = Math.max(0, state.secondsLeft - dt);
  if (state.pour > 0 && state.pour < 1) state.pour = Math.min(1, state.pour + dt / 2.4);
  if (state.secondsLeft <= 0 && !state.over) {
    state.over = 'warden';
    state.message = 'The last grain falls. Pell\u2019s key turns from outside.';
  }
}
