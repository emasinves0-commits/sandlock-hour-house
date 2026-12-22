// SANDLOCK entry: input, panels and the game loop. The room is one frame;
// every lock you open tips a sand chute into it, burying low clues and
// lifting you to high ones — the sand is both the clock and the ladder.
import { ENDINGS, ITEMS, SYMBOLS, SYMBOL_GLYPHS } from './config.js';
import { generateRoom, verifySeedSpace } from './world.js';
import {
  award, cabinetReachable, freshState, give, has, isBuried, joinHalves,
  tickClock, tryCrankTurn, tryDial, tryKeypad,
} from './puzzles.js';
import { HOTSPOTS, drawRoom } from './render.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('room');
const ctx = canvas.getContext('2d');
const panel = document.getElementById('panel');
const proof = verifySeedSpace(2000);

const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed')) || (1 + Math.floor(Math.random() * 13824));
let state = freshState(generateRoom(seed));
let hoverId = null;
let lastFrame = performance.now();

// Screenshot staging: ?shot=cover|dial|door|escaped poses a real mid-game
// state so the cover shows the complete room, locks, keypad and inventory.
function stageShot(name) {
  if (!name) return;
  state.startedAt = performance.now();
  if (name === 'cover') {
    state.readPoster = true;
    give(state, 'lens'); give(state, 'note');
    state.message = 'Lock 1: the gauge poster is the code, in plain sight. Lock 2 waits too high — until the sand lifts you.';
  } else if (name === 'dial') {
    state.readPoster = true; state.readMural = true;
    give(state, 'lens'); give(state, 'note'); give(state, 'shell'); give(state, 'brassHalf');
    state.locks.safe = true; state.sandLevel = 1; state.pour = 1;
    state.secondsLeft = 372;
    state.panel = 'dial';
    state.message = 'The first chute tipped. Standing on risen sand, the symbol dial is finally in reach.';
  } else if (name === 'door') {
    give(state, 'lens'); give(state, 'shell'); give(state, 'joinedKey');
    give(state, 'oilCan'); give(state, 'crankHandle');
    state.locks.safe = true; state.locks.dial = true;
    state.sandLevel = 2; state.pour = 1; state.oiled = true;
    state.crankTurns = state.room.vaneOrder.slice(0, 2);
    state.secondsLeft = 148;
    state.message = 'Lock 3: joined key in, crank oiled. Turn in the weathervane order.';
  } else if (name === 'escaped') {
    give(state, 'lens'); give(state, 'shell'); give(state, 'joinedKey');
    state.locks.safe = true; state.locks.dial = true; state.locks.door = true;
    state.sandLevel = 3; state.pour = 1;
    state.secondsLeft = 201;
    state.over = 'swift';
    ['first-pour', 'plain-sight', 'lifted', 'dial-true', 'joined', 'oiled', 'vane-order', 'beat-mara', 'keepsake']
      .forEach((id) => state.achievements.add(id));
    state.message = ENDINGS.swift;
  }
  renderPanel();
}
stageShot(params.get('shot'));

function say(text) {
  state.message = text;
}

function startClock() {
  if (state.startedAt === null) state.startedAt = performance.now();
  ensureAudio();
}

function takeItem(itemId, text) {
  if (has(state, itemId)) { say('Already in your pockets.'); return; }
  give(state, itemId);
  sfx.pickup();
  say(text);
}

function useSelectedOn(spotId) {
  const sel = state.selected;
  if (!sel) return false;
  if ((sel === 'brassHalf' || sel === 'ironHalf') && has(state, 'brassHalf') && has(state, 'ironHalf')) {
    if (joinHalves(state)) { sfx.join(); state.selected = 'joinedKey'; return true; }
  }
  if (sel === 'oilCan' && spotId === 'door') {
    if (!state.locks.dial) { say('The crank is behind Lock 2\u2019s work first.'); return true; }
    state.oiled = true;
    state.inventory = state.inventory.filter((i) => i !== 'oilCan');
    state.selected = null;
    award(state, 'oiled');
    sfx.click();
    say('Oil runs into the crank bearing. It turns like it remembers how.');
    return true;
  }
  if (sel === 'lens' && spotId === 'poster') {
    state.readPoster = true;
    say(`Through the lens the gauges read ${state.room.gauges.join(', ')} — top to bottom, that is a code.`);
    return true;
  }
  say(`${ITEMS[sel].name}: ${ITEMS[sel].note}`);
  return true;
}

function clickSpot(spot) {
  startClock();
  if (state.over) return;
  if (useSelectedOn(spot.id) && spot.id !== 'safe' && spot.id !== 'cabinet') return;
  switch (spot.id) {
    case 'poster':
      state.readPoster = true;
      sfx.click();
      say(`Gauge poster, in plain sight: pressures ${state.room.gauges.join(' · ')}, top to bottom. A keypad code, surely.`);
      break;
    case 'safe':
      if (state.locks.safe) say('The safe stands open and empty. The sand it released is still settling.');
      else { state.panel = state.panel === 'keypad' ? null : 'keypad'; sfx.click(); }
      break;
    case 'desk':
      takeItem('lens', 'On the desk: a gauge lens and Pell\u2019s note — \u201cThe sand is the ladder. Mind what it buries.\u201d');
      give(state, 'note');
      break;
    case 'rug':
      if (isBuried(state, 'rug')) say('The rug is under the sand now. Whatever ticked there is buried.');
      else takeItem('shell', 'Under the rug: a clock shell. It ticks against your palm. A keepsake — if you get out.');
      break;
    case 'floorboard':
      if (isBuried(state, 'floorboard')) say('Buried. The sand keeps what it covers.');
      else say('Under the loose board: tally marks, hundreds. Previous guests, counting chutes.');
      break;
    case 'mural':
      state.readMural = true;
      say(`Mural strip, left to right: ${state.room.dialOrder.map((s) => SYMBOL_GLYPHS[s]).join('  ')}. The dial cabinet wants that order.`);
      break;
    case 'cabinet':
      if (state.locks.dial) say('The cabinet stands open. Sand sifts from its hinges.');
      else if (!cabinetReachable(state)) {
        sfx.wrong();
        say('Too high. Your fingers brush the cabinet\u2019s shadow. Open Lock 1 and let the sand lift you.');
      } else {
        award(state, 'lifted');
        state.panel = state.panel === 'dial' ? null : 'dial';
        sfx.click();
      }
      break;
    case 'shelf':
      takeItem('oilCan', 'On the shelf: an oil can, still heavy. The crank will want this.');
      break;
    case 'carving':
      state.readCarving = true;
      say(`Weathervane carving: ${state.room.vaneOrder.join(' → ')}. The crank turns in that order, or not at all.`);
      break;
    case 'door': {
      if (!state.locks.dial) { say('The crank door. Its socket is empty and its keyhole is whole. Locks 1 and 2 first.'); break; }
      // Clicking the door cycles the next compass point as a turn attempt;
      // keyboard N/E/S/W turns precisely.
      say('Turn the crank with keys N · E · S · W, in the weathervane order. Oil first, joined key in.');
      break;
    }
    case 'window':
      say('Barred. Dunes, a flag, and Mara Vane\u2019s footprints already filling with sand.');
      break;
    case 'clock':
      say('The hour clock. Eight minutes, no pause, no mercy. Pell winds it from outside.');
      break;
    case 'portrait':
      say('Mara Vane, escaped in 6:12. The plaque under her portrait is polished by rivals touching it for luck.');
      break;
    case 'crate':
      say('A crate of spare hourglasses, all broken the same way: from the inside.');
      break;
    case 'lamp':
      say('An oil lamp, trimmed and steady. Its light makes the brass plates readable.');
      break;
    default:
      if (spot.id.startsWith('chute')) {
        say('A sand chute, armed by its lock. Open the lock and it tips: low clues bury, high ones come into reach.');
      }
  }
  renderPanel();
}

function renderPanel() {
  if (!state.panel || state.over) {
    panel.style.display = state.over ? 'block' : 'none';
    if (state.over) {
      panel.innerHTML = `<h2>${state.over === 'warden' ? '⏳ Time' : '☀ Escaped'}</h2>
        <p>${ENDINGS[state.over]}</p>
        <p>Achievements ${state.achievements.size}/9 · seed #${state.room.seed}</p>
        <button id="again">New room (R)</button>`;
      document.getElementById('again').onclick = newRoom;
    }
    return;
  }
  panel.style.display = 'block';
  if (state.panel === 'keypad') {
    panel.innerHTML = `<h2>🔒 Lock 1 · Keypad Safe</h2>
      <p>Three digits. The gauge poster reads top to bottom.</p>
      <div class="entry">${state.keypadEntry.padEnd(3, '·')}</div>
      <div class="grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-digit="${d}">${d}</button>`).join('')}</div>
      <button id="closePanel">Step back</button>`;
    panel.querySelectorAll('[data-digit]').forEach((b) => {
      b.onclick = () => {
        startClock(); sfx.keypad();
        const result = tryKeypad(state, b.dataset.digit);
        if (result === 'opened') { sfx.unlock(); sfx.pour(); }
        if (result === 'wrong') sfx.wrong();
        renderPanel();
      };
    });
  } else if (state.panel === 'dial') {
    panel.innerHTML = `<h2>🔒 Lock 2 · Symbol Dial</h2>
      <p>Three symbols, mural order, left to right.</p>
      <div class="entry">${[0, 1, 2].map((i) => state.dialEntry[i] ? SYMBOL_GLYPHS[state.dialEntry[i]] : '·').join(' ')}</div>
      <div class="grid">${SYMBOLS.map((s) => `<button data-symbol="${s}" title="${s}">${SYMBOL_GLYPHS[s]}</button>`).join('')}</div>
      <button id="closePanel">Step back</button>`;
    panel.querySelectorAll('[data-symbol]').forEach((b) => {
      b.onclick = () => {
        startClock(); sfx.dial();
        const result = tryDial(state, b.dataset.symbol);
        if (result === 'opened') { sfx.unlock(); sfx.pour(); }
        if (result === 'wrong') sfx.wrong();
        renderPanel();
      };
    });
  }
  const close = document.getElementById('closePanel');
  if (close) close.onclick = () => { state.panel = null; renderPanel(); };
}

function newRoom() {
  seed = 1 + Math.floor(Math.random() * 13824);
  state = freshState(generateRoom(seed));
  renderPanel();
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = canvasPos(event);
  const spot = HOTSPOTS.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
  hoverId = spot ? spot.id : null;
  canvas.style.cursor = spot ? 'pointer' : 'default';
});

canvas.addEventListener('click', (event) => {
  const { x, y } = canvasPos(event);
  // Inventory bar first
  if (y >= 652) {
    const index = Math.floor((x - 18) / 62);
    const itemId = state.inventory[index];
    if (itemId && x - 18 - index * 62 <= 54) {
      startClock();
      if (state.selected && state.selected !== itemId &&
          (state.selected === 'brassHalf' || state.selected === 'ironHalf') &&
          (itemId === 'brassHalf' || itemId === 'ironHalf')) {
        if (joinHalves(state)) { sfx.join(); state.selected = 'joinedKey'; }
      } else {
        state.selected = state.selected === itemId ? null : itemId;
        sfx.click();
        if (state.selected) say(`${ITEMS[itemId].name} — ${ITEMS[itemId].note}`);
      }
    }
    return;
  }
  const spot = HOTSPOTS.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
  if (spot) clickSpot(spot);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toUpperCase();
  if (key === 'R') { newRoom(); return; }
  if (state.over) return;
  startClock();
  if (state.panel === 'keypad' && /^[1-9]$/.test(key)) {
    sfx.keypad();
    const result = tryKeypad(state, key);
    if (result === 'opened') { sfx.unlock(); sfx.pour(); }
    if (result === 'wrong') sfx.wrong();
    renderPanel();
    return;
  }
  if (['N', 'E', 'S', 'W'].includes(key) && state.locks.dial) {
    const result = tryCrankTurn(state, key);
    if (result === 'escaped') { sfx.escape(); renderPanel(); }
    else if (result === 'wrong' || result === 'dry' || result === 'no-key') sfx.wrong();
    else sfx.crank();
  }
});

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  const wasOver = state.over;
  tickClock(state, dt);
  if (state.over && !wasOver) renderPanel();
  drawRoom(ctx, state, proof, hoverId);
  requestAnimationFrame(frame);
}
renderPanel();
requestAnimationFrame(frame);
