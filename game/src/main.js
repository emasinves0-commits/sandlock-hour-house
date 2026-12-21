// SANDLOCK main: state, input, the sand economy, and shot presets.
// Click hotspots to search; A/D or arrows walk; 1-8 select inventory;
// H asks for a hint once the room has stalled; R deals a new seeded room.

import { W, H, HOTSPOTS, ITEMS, TIME_LIMIT, SLOW_CHUTE_EVERY, SAND_MAX, HINT_STALL, ENDINGS } from './config.js';
import { makeRoom } from './world.js';
import { hintFor, cycleSymbol, achievementsFor } from './puzzles.js';
import { draw } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);

let s;
function newGame(seed) {
  s = {
    room: makeRoom(seed), sand: 0, locks: [false, false, false],
    inv: new Set(), selected: null, searched: new Set(),
    coins: 0, digs: 0, wrong: 0, hints: 0,
    timeLeft: TIME_LIMIT, elapsed: 0, stall: 0, slowTimer: 0,
    playerX: 700, stoolX: 742, hover: null, modal: null,
    keypadEntry: '', dialShown: ['SUN', 'MOON', 'STAR'],
    crankEntry: [], crankAngle: 0, oiled: false, doorOpen: false,
    escaped: false, ending: null, achievements: [],
    toast: '', toastUntil: 0, pouring: 0,
    flags: { lootedLowFirst: false, keypadTries: 0, dialTries: 0, seeds: 0, grateDigs: 0 },
    best: Number(localStorage.getItem('sandlock-best') || 0) || null,
  };
  say('Warden Pell locks the hour door. “Loot low, then climb.” Mara Vane did it in 6:12.');
  return s;
}

function say(msg, secs = 4.2) {
  s.toast = msg; s.toastUntil = performance.now() / 1000 + secs;
  status.textContent = msg;
}
function progress() { s.stall = 0; }

function give(item, msg) {
  if (!s.inv.has(item)) { s.inv.add(item); sfx.pickup(); }
  say(msg); progress();
}
function tipChute(why) {
  s.sand = Math.min(SAND_MAX, s.sand + 1);
  s.pouring = 2.2; sfx.sand();
  say(why + ' Chute ' + s.sand + ' tips — sand mark ' + s.sand + '/5. Low clues bury; high ones come to you.', 5);
  if (s.sand >= SAND_MAX) endGame(false);
}
function endGame(escaped) {
  if (s.ending) return;
  s.escaped = escaped;
  s.ending = escaped ? (s.sand <= 2 ? ENDINGS[0] : ENDINGS[1]) : ENDINGS[2];
  s.achievements = achievementsFor(s);
  s.modal = null;
  if (escaped) {
    sfx.escape();
    const score = 1000 + Math.max(0, Math.floor(s.timeLeft)) * 2 + s.coins * 25 -
      s.hints * 40 - s.wrong * 15 - s.digs * 5 + (s.elapsed < 372 ? 300 : 0);
    if (!s.best || score > s.best) { s.best = score; localStorage.setItem('sandlock-best', String(score)); }
  }
}

function buried(h) { return h.level === 'low' && s.sand >= 1 && !s.searched.has(h.id); }
function reachable(h) {
  if (h.level === 'high') return s.sand >= 1 || Math.abs(s.stoolX + 38 - (h.x + h.w / 2)) < 130;
  return true;
}

function search(id) {
  const h = HOTSPOTS.find((x) => x.id === id);
  s.playerX = Math.max(90, Math.min(1190, h.x + h.w / 2));
  if (buried(h)) {
    if (s.selected !== 'scoop') {
      say('Buried under sand mark ' + s.sand + '. Select the brass scoop (toolbox), then dig.');
      sfx.wrong(); return;
    }
    s.digs++; sfx.dig(); progress();
    if (id === 'grate' && ++s.flags.grateDigs < 3) {
      say('Digging the grate… ' + s.flags.grateDigs + '/3. Something glints below.'); return;
    }
    say('You dig the ' + h.label.toLowerCase() + ' back into the light.');
  }
  if (!reachable(h)) {
    say('Too high — for now. Open a lock and let the sand lift you, or drag the stool under it.');
    sfx.wrong(); return;
  }
  sfx.click();
  switch (id) {
    case 'toolbox':
      if (!s.searched.has(id)) { s.searched.add(id); give('scoop', 'Brass scoop. Whatever the sand buries, this digs back.'); }
      else say('Toolbox: string, a bent nail, Pell’s spare pencil. Nothing else.');
      break;
    case 'rug':
      if (!s.searched.has(id)) {
        s.searched.add(id); s.coins += 1;
        if (!s.locks[0]) s.flags.lootedLowFirst = true;
        give('token', 'Under the rug: a copper token, 25 glass marks. Looted low, as Pell advised.');
      } else say('The rug’s pattern is four chutes, pouring. Cheerful.');
      break;
    case 'plant':
      if (!s.searched.has(id)) {
        s.searched.add(id); s.coins += 2; s.flags.seeds++;
        give('seedcoin', 'In the glass fern’s soil: a glass seed, 40 marks. It hums near sand.');
      } else say('The fern is glass. Even the soil is pretending.');
      break;
    case 'grate':
      if (!s.searched.has(id)) {
        s.searched.add(id);
        if (!s.locks[0]) s.flags.lootedLowFirst = true;
        give('halfB', 'Half-key B, cold from under the grate. ' + (s.locks[1] ? 'Join it with A.' : 'Keep it low-looted and safe.'));
        maybeJoinKey();
      } else say('Below the grate: dark, and the smell of old rain.');
      break;
    case 'barrel':
      if (!s.searched.has(id)) { s.searched.add(id); give('oil', 'Oil can, still full. Rusted cranks fear this.'); }
      else say('The barrel echoes. Pell counts every drop.');
      break;
    case 'desk':
      if (!s.searched.has(id)) { s.searched.add(id); give('journal', 'Pell’s journal. Click it in your inventory to read.'); s.modal = 'journal'; }
      else s.modal = 'journal';
      break;
    case 'books':
      say('Bookcase: dial order begins ' + s.room.dial[0] + ', then ' + s.room.dial[1] +
        '. A margin note: “Mara was here. 6:12.”'); progress();
      break;
    case 'poster': s.modal = 'poster'; break;
    case 'safe':
      if (s.locks[0]) say('Safe open and empty. The sand did the rest.');
      else s.modal = 'keypad';
      break;
    case 'cabinet':
      if (s.locks[1]) say('Cabinet open. Crank and half-key A are yours already.');
      else if (!s.inv.has('dialring')) say('The dial is missing its ring. Lock 1, the keypad safe, keeps such things.');
      else s.modal = 'dial';
      break;
    case 'door':
      if (s.doorOpen) { endGame(true); }
      else s.modal = 'door';
      break;
    case 'stool':
      s.stoolX = s.stoolX < 800 ? 880 : 742;
      say(s.stoolX > 800 ? 'Stool dragged under the dial cabinet.' : 'Stool back by the kettle.');
      progress();
      break;
    case 'lamp': say('The lamp swings. Every shadow in the room points at a chute.'); break;
    case 'window':
      say('Weathervane turns ' + s.room.crank.join(', ') + '. The dunes keep their own ledger.');
      progress();
      break;
    case 'shelf':
      if (!s.searched.has(id)) {
        s.searched.add(id); s.coins += 2; s.flags.seeds++;
        give('seedcoin', 'Second glass seed, high on the shelf. The sand lifted you to it.');
      } else say('Dust, and a ring where a jar once stood.');
      break;
    case 'map': say('Sefra Dunes: four chutes drawn as rivers. Pell has a sense of humour.'); break;
    case 'kettle': say('Kettle, still warm. Pell was here minutes ago. So was the sand.'); break;
    case 'chutes':
      say('Gauges read ' + s.room.gauges.join(' · ') + '. The poster’s red marks give the order.');
      progress();
      break;
  }
}

function maybeJoinKey() {
  if (s.inv.has('halfA') && s.inv.has('halfB') && !s.inv.has('wholekey')) {
    s.inv.delete('halfA'); s.inv.delete('halfB');
    give('wholekey', 'The halves click into the warden key. One lock left.');
  }
}

function tryKeypad() {
  s.flags.keypadTries++;
  if (s.keypadEntry === s.room.code) {
    s.locks[0] = true; s.modal = null; sfx.lock();
    s.inv.add('ironkey'); s.inv.add('dialring');
    progress();
    tipChute('LOCK 1 OPEN: iron key + dial ring.');
  } else {
    s.wrong++; sfx.wrong(); s.keypadEntry = '';
    say('Wrong code (' + s.wrong + '). The safe ticks, and somewhere sand shifts.');
  }
}
function tryDial() {
  s.flags.dialTries++;
  if (s.dialShown.join() === s.room.dial.join()) {
    s.locks[1] = true; s.modal = null; sfx.lock();
    s.inv.add('crank'); s.inv.add('halfA');
    progress(); maybeJoinKey();
    tipChute('LOCK 2 OPEN: door crank + half-key A.');
  } else {
    s.wrong++; sfx.wrong();
    say('The dial grinds and refuses (' + s.wrong + ' wrong). Bookcase, then poster.');
  }
}
function tryCrank(dir) {
  if (!s.inv.has('wholekey')) { say('The door wants the warden key first — both halves.'); sfx.wrong(); return; }
  if (!s.inv.has('crank')) { say('No crank. The dial cabinet, Lock 2, holds it.'); sfx.wrong(); return; }
  if (!s.oiled) {
    if (s.inv.has('oil')) {
      s.oiled = true; sfx.crank(); progress();
      say('Oil in the socket. Now turn: ' + s.room.crank.join(', ') + '.');
    } else { say('The crank is rusted solid. Oil can: the barrel, low. Dig if buried.'); sfx.wrong(); }
    return;
  }
  s.crankEntry.push(dir); s.crankAngle += dir === 'R' ? 1.05 : -1.05; sfx.crank();
  const want = s.room.crank.slice(0, s.crankEntry.length).join();
  if (s.crankEntry.join() !== want) {
    s.wrong++; s.crankEntry = []; sfx.wrong();
    say('Wrong turn — the mechanism resets (' + s.wrong + ' wrong). Weathervane: ' + s.room.crank.join(', ') + '.');
    return;
  }
  if (s.crankEntry.length === 3) {
    s.locks[2] = true; s.doorOpen = true; s.modal = null; sfx.lock(); progress();
    tipChute('LOCK 3 OPEN: the hour door swings wide.');
    if (!s.ending) say('The door is open. Click it and walk out — before the next chute.', 6);
  } else say('Turn ' + s.crankEntry.length + '/3 true. Keep going.');
}

// ---- input -------------------------------------------------------------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
function modalHit(x, y) {
  const px = 872, py = 150;
  if (x > px + 290 && y > py + 388) { s.modal = null; return true; }
  if (s.modal === 'keypad') {
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      const bx = px + 76 + c * 76, by = py + 162 + r * 58;
      if (x >= bx && x <= bx + 64 && y >= by && y <= by + 48) {
        const label = labels[r * 3 + c]; sfx.key();
        if (label === '⌫') s.keypadEntry = s.keypadEntry.slice(0, -1);
        else if (label === '⏎') { if (s.keypadEntry.length === 4) tryKeypad(); }
        else if (s.keypadEntry.length < 4) s.keypadEntry += label;
        return true;
      }
    }
  } else if (s.modal === 'dial') {
    for (let i = 0; i < 3; i++) {
      const cx = px + 76 + i * 110, cy = py + 190;
      if (Math.abs(x - cx) < 52 && Math.abs(y - cy) < 92) {
        s.dialShown[i] = cycleSymbol(s.dialShown[i], y < cy ? 1 : -1); sfx.dial(); return true;
      }
    }
    if (x >= px + 96 && x <= px + 276 && y >= py + 316 && y <= py + 368) { tryDial(); return true; }
  } else if (s.modal === 'door') {
    if (x >= px + 52 && x <= px + 172 && y >= py + 282 && y <= py + 338) { tryCrank('L'); return true; }
    if (x >= px + 200 && x <= px + 320 && y >= py + 282 && y <= py + 338) { tryCrank('R'); return true; }
  }
  return x >= px && x <= px + 372 && y >= py && y <= py + 430;
}

canvas.addEventListener('pointermove', (e) => {
  const { x, y } = toGame(e);
  const h = [...HOTSPOTS].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  s.hover = h ? h.id : null;
});
canvas.addEventListener('pointerdown', (e) => {
  const { x, y } = toGame(e);
  if (s.ending) return;
  if (s.modal && modalHit(x, y)) return;
  if (y >= 654 && y <= 710) { // inventory slots
    const i = Math.floor((x - 36) / 118);
    const id = [...s.inv][i];
    if (id && x - 36 - i * 118 <= 108) {
      s.selected = s.selected === id ? null : id; sfx.click();
      say(ITEMS[id].name + ' — ' + ITEMS[id].use);
      if (id === 'journal') s.modal = 'journal';
    }
    return;
  }
  const h = [...HOTSPOTS].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (h) search(h.id);
  else s.playerX = Math.max(90, Math.min(1190, x));
});

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape') s.modal = null;
  else if (k === 'r') newGame(s.room.seed + 1);
  else if (k === 'n') newGame(s.room.seed + 1);
  else if (k === 'a' || k === 'arrowleft') s.playerX = Math.max(90, s.playerX - 36);
  else if (k === 'd' || k === 'arrowright') s.playerX = Math.min(1190, s.playerX + 36);
  else if (k === 'h') {
    if (s.stall >= HINT_STALL && !s.ending) { s.hints++; say(hintFor(s), 6); progress(); }
    else say('Pell only helps a stalled room. Hint in ' + Math.ceil(HINT_STALL - s.stall) + 's.');
  } else if (/^[1-8]$/.test(k)) {
    const id = [...s.inv][Number(k) - 1];
    if (id) { s.selected = id; say(ITEMS[id].name + ' — ' + ITEMS[id].use); }
  } else if (s.modal === 'keypad' && /^[0-9]$/.test(k)) {
    if (s.keypadEntry.length < 4) s.keypadEntry += k;
  } else if (s.modal === 'keypad' && k === 'enter' && s.keypadEntry.length === 4) tryKeypad();
  else if (s.modal === 'keypad' && k === 'backspace') s.keypadEntry = s.keypadEntry.slice(0, -1);
});

// ---- shot presets: real states of the real game, for screenshots -------
function applyShot(n) {
  const loot = (id) => s.searched.add(id);
  if (n >= 1) {
    ['toolbox', 'rug', 'plant', 'desk'].forEach(loot);
    ['scoop', 'token', 'seedcoin', 'journal'].forEach((i) => s.inv.add(i));
    s.coins = 3; s.flags.lootedLowFirst = true; s.elapsed = 168; s.timeLeft = TIME_LIMIT - 168;
    s.selected = 'scoop'; s.playerX = 760;
    s.locks[0] = true; s.sand = 1; s.pouring = 99;
    s.inv.add('ironkey'); s.inv.add('dialring');
    say('LOCK 1 open — chute 1 tips. Sand buries the low clues and lifts you to the dial cabinet.');
  }
  if (n >= 2) {
    s.locks[0] = true; s.sand = 1; s.inv.add('ironkey'); s.inv.add('dialring');
    s.keypadEntry = s.room.code; s.modal = 'dial';
    s.dialShown = [...s.room.dial]; s.elapsed = 214; s.timeLeft = TIME_LIMIT - 214;
    s.playerX = 930;
    say('LOCK 1 open — chute 1 tipped. Sand mark 1 lifts you to the dial cabinet.');
  }
  if (n >= 3) {
    s.locks[1] = true; s.sand = 2; s.inv.add('crank'); s.inv.add('wholekey');
    s.inv.delete('halfA'); s.inv.delete('halfB'); s.oiled = true;
    s.crankEntry = s.room.crank.slice(0, 2); s.modal = 'door';
    s.elapsed = 331; s.timeLeft = TIME_LIMIT - 331; s.playerX = 1010;
    say('LOCK 2 open — sand mark 2. Warden key joined, crank oiled: two true turns.');
  }
  if (n >= 4) {
    s.locks[2] = true; s.sand = 3; s.doorOpen = true; s.modal = null;
    s.elapsed = 358; s.timeLeft = TIME_LIMIT - 358; s.coins = 5;
    endGame(true);
  }
  if (n === 1) s.modal = null;
  s.stall = 0;
}

newGame(Number(params.get('seed') || 7));
const shot = Number(params.get('shot') || 0);
if (shot) applyShot(shot);

// ---- loop ---------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!s.ending && !shot) {
    s.elapsed += dt; s.timeLeft -= dt; s.stall += dt; s.slowTimer += dt;
    if (s.pouring > 0) s.pouring -= dt;
    if (s.slowTimer >= SLOW_CHUTE_EVERY) {
      s.slowTimer = 0;
      tipChute('Pell’s slow chute, uninvited.');
    }
    if (s.timeLeft <= 0) { s.timeLeft = 0; endGame(false); }
  }
  // Fit canvas to window while keeping 1280x720 logical space
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
  canvas.style.left = (innerWidth - W * scale) / 2 + 'px';
  canvas.style.top = (innerHeight - H * scale) / 2 + 'px';
  canvas.style.position = 'fixed';
  draw(g, s, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
