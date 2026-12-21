// Canvas rendering: one room in a single frame, numbers-dense HUD,
// inventory of what you have found, and docked lock panels that never
// hide the room. What matters catches the eye second: first the sand,
// then the three lock plates, then the clue in plain sight.

import { W, H, ROOM, FLOOR_Y, SAND_STEP, HOTSPOTS, ITEMS, SYMBOL_GLYPH, RIVAL, WARDEN } from './config.js';
import { objectiveFor, scoreFor } from './puzzles.js';

const INK = '#f3e5c3';
const DIM = '#c9b48a';
const BRASS = '#d9a441';
const SAND = '#e0b458';
const SAND_D = '#b9822e';

export function sandY(s) { return FLOOR_Y - s.sand * SAND_STEP; }
export function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function text(g, str, x, y, size = 16, color = INK, align = 'left', font = 'Georgia, serif', bold = false) {
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.font = (bold ? 'bold ' : '') + size + 'px ' + font;
  g.fillText(str, x, y);
}

export function draw(g, s, t) {
  const [wall, accent] = s.room.palette;
  g.fillStyle = '#10131a'; g.fillRect(0, 0, W, H);
  drawHud(g, s);
  // Room shell
  const grad = g.createLinearGradient(0, ROOM.y, 0, FLOOR_Y);
  grad.addColorStop(0, wall); grad.addColorStop(1, '#0d1a1c');
  g.fillStyle = grad; g.fillRect(ROOM.x, ROOM.y, ROOM.w, ROOM.h);
  g.strokeStyle = 'rgba(243,229,195,0.10)'; g.lineWidth = 1;
  for (let x = ROOM.x + 86; x < ROOM.x + ROOM.w; x += 86) { g.beginPath(); g.moveTo(x, ROOM.y); g.lineTo(x, FLOOR_Y); g.stroke(); }
  for (let y = ROOM.y + 74; y < FLOOR_Y; y += 74) { g.beginPath(); g.moveTo(ROOM.x, y); g.lineTo(ROOM.x + ROOM.w, y); g.stroke(); }
  drawWindow(g, s, t);
  drawPoster(g, s);
  drawBookcase(g, s);
  drawDesk(g, s);
  drawSafeAndCabinet(g, s);
  drawDoor(g, s);
  drawLowFurniture(g, s);
  drawChutes(g, s, t);
  drawObjective(g, s);
  drawSand(g, s, t);
  drawPlayer(g, s, t);
  drawHotspotHints(g, s);
  g.strokeStyle = BRASS; g.lineWidth = 3; g.strokeRect(ROOM.x, ROOM.y, ROOM.w, ROOM.h);
  drawInventory(g, s);
  if (s.modal) drawModal(g, s);
  if (s.ending) drawEnding(g, s);
  if (s.toast && t < s.toastUntil) {
    const w = Math.min(920, 24 + s.toast.length * 8.4);
    g.fillStyle = 'rgba(10,14,18,0.92)'; rr(g, W / 2 - w / 2, 574, w, 34, 8); g.fill();
    g.strokeStyle = accent; g.lineWidth = 1.5; rr(g, W / 2 - w / 2, 574, w, 34, 8); g.stroke();
    text(g, s.toast, W / 2, 592, 16, INK, 'center');
  }
}

function drawHud(g, s) {
  g.fillStyle = '#171c26'; g.fillRect(0, 0, W, 86);
  g.fillStyle = BRASS; g.fillRect(0, 84, W, 2);
  text(g, 'SANDLOCK', 36, 30, 34, INK, 'left', 'Georgia, serif', true);
  text(g, 'the Hour House of Sefra Dunes — every lock opened buries the room', 38, 62, 15, DIM);
  const cells = [
    ['TIME', fmtTime(s.timeLeft)], ['SAND MARK', s.sand + ' / 5'],
    ['LOCKS', s.locks.filter(Boolean).length + ' / 3'], ['SCORE', String(scoreFor(s))],
    ['MARKS', s.coins * 25 + ' ◍'], ['SEED', '#' + s.room.seed],
    [RIVAL.toUpperCase(), '6:12'], ['DIGS·WRONG·HINT', s.digs + '·' + s.wrong + '·' + s.hints],
  ];
  cells.forEach(([k, v], i) => {
    const x = 560 + i * 88;
    text(g, k, x, 24, 11, DIM, 'center', 'monospace');
    text(g, v, x, 52, 21, k === 'TIME' && s.timeLeft < 60 ? '#ff8a7a' : INK, 'center', 'monospace', true);
  });
}

function drawObjective(g, s) {
  g.fillStyle = 'rgba(10,14,18,0.82)'; g.fillRect(ROOM.x, ROOM.y, ROOM.w, 30);
  text(g, '▸ ' + objectiveFor(s), ROOM.x + 14, ROOM.y + 16, 16, INK);
  const hintReady = s.stall >= 45 && !s.ending;
  text(g, hintReady ? '[H] hint ready' : '[H] hint in ' + Math.max(0, Math.ceil(45 - s.stall)) + 's',
    ROOM.x + ROOM.w - 14, ROOM.y + 16, 14, hintReady ? '#ffe9a8' : DIM, 'right', 'monospace');
}
function drawWindow(g, s, t) {
  const x = 92, y = 150, w = 196, h = 230;
  g.save();
  g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + 70); g.quadraticCurveTo(x + w / 2, y - 46, x + w, y + 70);
  g.lineTo(x + w, y + h); g.closePath(); g.clip();
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#f7c873'); sky.addColorStop(0.6, '#e08e4a'); sky.addColorStop(1, '#b45f33');
  g.fillStyle = sky; g.fillRect(x, y - 50, w, h + 50);
  g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x + 138, y + 62, 26, 0, 7); g.fill();
  g.fillStyle = '#c97b3d';
  g.beginPath(); g.moveTo(x, y + 168); g.quadraticCurveTo(x + 70, y + 128, x + w, y + 176);
  g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill();
  g.fillStyle = '#a85f2e';
  g.beginPath(); g.moveTo(x, y + 202); g.quadraticCurveTo(x + 110, y + 164, x + w, y + 208);
  g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill();
  g.restore();
  g.strokeStyle = '#5a3d1e'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + 70); g.quadraticCurveTo(x + w / 2, y - 46, x + w, y + 70);
  g.lineTo(x + w, y + h); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(x + w / 2, y + 8); g.lineTo(x + w / 2, y + h); g.stroke();
  // Weathervane: the crank clue, hidden in plain sight
  const vx = x + w / 2, vy = y + 44;
  g.strokeStyle = '#3a2a16'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(vx, vy + 34); g.lineTo(vx, vy - 22); g.stroke();
  s.room.crank.forEach((c, i) => {
    const dir = c === 'L' ? -1 : 1;
    g.fillStyle = '#3a2a16';
    g.beginPath();
    g.moveTo(vx + dir * 30, vy - 16 + i * 14); g.lineTo(vx, vy - 22 + i * 14); g.lineTo(vx, vy - 10 + i * 14);
    g.fill();
    text(g, c, vx + dir * 40, vy - 16 + i * 14, 13, '#3a2a16', 'center', 'monospace', true);
  });
  text(g, 'weathervane', vx, y + h + 14, 13, DIM, 'center');
}

function drawPoster(g, s) {
  const x = 640, y = 190, w = 190, h = 150;
  g.fillStyle = '#e8d9b0'; rr(g, x, y, w, h, 6); g.fill();
  g.strokeStyle = '#8a6a34'; g.lineWidth = 3; rr(g, x, y, w, h, 6); g.stroke();
  text(g, 'PELL’S RULE', x + w / 2, y + 24, 19, '#4a3418', 'center', 'Georgia, serif', true);
  text(g, 'loot low, then climb', x + w / 2, y + 46, 14, '#6a4d22', 'center');
  // Gauge digits + arrow reading order: the keypad clue in plain sight
  s.room.gauges.forEach((d, i) => {
    const gx = x + 28 + i * 44;
    g.fillStyle = '#fff6da'; rr(g, gx - 17, y + 62, 34, 44, 5); g.fill();
    g.strokeStyle = '#8a6a34'; g.lineWidth = 2; rr(g, gx - 17, y + 62, 34, 44, 5); g.stroke();
    text(g, String(d), gx, y + 85, 28, '#4a3418', 'center', 'monospace', true);
    const pos = s.room.order.indexOf(i) + 1;
    text(g, '①②③④'[pos - 1], gx, y + 122, 17, '#a33b2e', 'center', 'monospace', true);
  });
  text(g, '3rd dial: ' + SYMBOL_GLYPH[s.room.dial[2]] + ' ' + s.room.dial[2],
    x + w / 2, y + 140, 13, '#6a4d22', 'center');
}

function drawBookcase(g, s) {
  const x = 448, y = 252, w = 150, h = 232;
  g.fillStyle = '#4a3220'; g.fillRect(x, y, w, h);
  const cols = ['#8a3b2e', '#2e5a6a', '#b9822e', '#4a5a3a', '#6a3a5a', '#a35a2e'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = y + 14 + shelf * 56;
    for (let i = 0; i < 7; i++) {
      g.fillStyle = cols[(i + shelf * 3) % cols.length];
      g.fillRect(x + 10 + i * 19, sy + (i % 3) * 3, 14, 40 - (i % 3) * 3);
    }
    g.fillStyle = '#5f4128'; g.fillRect(x + 4, sy + 42, w - 8, 6);
  }
  g.strokeStyle = '#2e1f12'; g.lineWidth = 4; g.strokeRect(x, y, w, h);
  text(g, 'dial: ' + SYMBOL_GLYPH[s.room.dial[0]] + ' then ' + SYMBOL_GLYPH[s.room.dial[1]],
    x + w / 2, y - 14, 14, DIM, 'center');
  // High shelf with second glass seed
  g.fillStyle = '#5f4128'; g.fillRect(330, 208, 150, 10);
  if (!s.searched.has('shelf')) {
    g.fillStyle = '#ffe9a8'; g.beginPath();
    g.moveTo(405, 182); g.lineTo(417, 198); g.lineTo(405, 208); g.lineTo(393, 198); g.fill();
  }
  text(g, 'high shelf', 405, 232, 13, DIM, 'center');
  // Dune map
  g.fillStyle = '#dcc491'; rr(g, 1046, 120, 164, 76, 5); g.fill();
  g.strokeStyle = '#8a6a34'; g.lineWidth = 2; rr(g, 1046, 120, 164, 76, 5); g.stroke();
  g.strokeStyle = '#a3763a'; g.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    g.beginPath(); g.moveTo(1058, 176 - i * 16);
    g.quadraticCurveTo(1128, 150 - i * 18, 1198, 172 - i * 15); g.stroke();
  }
  text(g, 'SEFRA DUNES', 1128, 136, 13, '#4a3418', 'center', 'Georgia, serif', true);
}

function drawDesk(g, s) {
  const x = 196, y = 420;
  g.fillStyle = '#5f4128'; g.fillRect(x, y + 34, 210, 16);
  g.fillRect(x + 8, y + 50, 18, 62); g.fillRect(x + 184, y + 50, 18, 62);
  g.fillStyle = '#4a3220'; g.fillRect(x + 56, y + 52, 98, 34);
  g.strokeStyle = BRASS; g.lineWidth = 2; g.strokeRect(x + 56, y + 52, 98, 34);
  g.fillStyle = BRASS; g.beginPath(); g.arc(x + 105, y + 69, 5, 0, 7); g.fill();
  // Ledger + candle
  g.fillStyle = '#e8d9b0'; g.fillRect(x + 24, y + 16, 74, 18);
  g.strokeStyle = '#8a6a34'; g.strokeRect(x + 24, y + 16, 74, 18);
  text(g, 'LEDGER', x + 61, y + 26, 12, '#4a3418', 'center', 'monospace', true);
  g.fillStyle = '#f3e5c3'; g.fillRect(x + 168, y + 8, 10, 26);
  g.fillStyle = '#ffb347'; g.beginPath(); g.ellipse(x + 173, y + 2, 5, 9, 0, 0, 7); g.fill();
  const glow = g.createRadialGradient(x + 173, y, 4, x + 173, y, 130);
  glow.addColorStop(0, 'rgba(255,179,71,0.28)'); glow.addColorStop(1, 'rgba(255,179,71,0)');
  g.fillStyle = glow; g.fillRect(x + 40, y - 130, 270, 200);
  text(g, WARDEN + '’s desk', x + 105, y + 126, 13, DIM, 'center');
}

function lockPlate(g, x, y, n, open) {
  g.fillStyle = open ? '#2e6a3a' : '#7a2e24'; rr(g, x - 42, y - 15, 84, 30, 7); g.fill();
  g.strokeStyle = BRASS; g.lineWidth = 2; rr(g, x - 42, y - 15, 84, 30, 7); g.stroke();
  text(g, (open ? '✓ ' : '🔒 ') + n, x, y + 1, 15, '#fff6da', 'center', 'monospace', true);
}

function drawSafeAndCabinet(g, s) {
  // Dial cabinet (high)
  let x = 856, y = 176;
  g.fillStyle = '#3d2c1c'; rr(g, x, y, 150, 150, 8); g.fill();
  g.strokeStyle = BRASS; g.lineWidth = 3; rr(g, x, y, 150, 150, 8); g.stroke();
  text(g, 'DIAL CABINET', x + 75, y + 22, 15, INK, 'center', 'Georgia, serif', true);
  s.dialShown.forEach((sym, i) => {
    const cx = x + 38 + i * 38;
    g.fillStyle = '#171c26'; g.beginPath(); g.arc(cx, y + 66, 17, 0, 7); g.fill();
    g.strokeStyle = s.locks[1] ? '#7ac74f' : BRASS; g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx, y + 66, 17, 0, 7); g.stroke();
    text(g, SYMBOL_GLYPH[sym], cx, y + 67, 19, INK, 'center');
  });
  lockPlate(g, x + 75, y + 116, 'LOCK 2', s.locks[1]);
  // Keypad safe (mid)
  x = 856; y = 392;
  g.fillStyle = '#232a36'; rr(g, x, y, 150, 150, 8); g.fill();
  g.strokeStyle = '#8a97a8'; g.lineWidth = 3; rr(g, x, y, 150, 150, 8); g.stroke();
  text(g, 'KEYPAD SAFE', x + 75, y + 22, 15, INK, 'center', 'Georgia, serif', true);
  g.fillStyle = '#0d2b1e'; rr(g, x + 34, y + 36, 82, 26, 4); g.fill();
  text(g, s.locks[0] ? 'OPEN' : '• • • •', x + 75, y + 50, 16, '#7ac74f', 'center', 'monospace', true);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    g.fillStyle = '#39445a'; rr(g, x + 38 + c * 26, y + 70 + r * 22, 20, 17, 3); g.fill();
    text(g, String(r * 3 + c + 1), x + 48 + c * 26, y + 79 + r * 22, 12, INK, 'center', 'monospace');
  }
  lockPlate(g, x + 75, y + 136, 'LOCK 1', s.locks[0]);
}

function drawDoor(g, s) {
  const x = 1052, y = 216, w = 158, h = 388;
  if (s.doorOpen) {
    const sky = g.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#ffe9a8'); sky.addColorStop(1, '#e08e4a');
    g.fillStyle = sky; g.fillRect(x, y, w, h);
    text(g, 'OUT →', x + w / 2, y + 90, 30, '#4a3418', 'center', 'Georgia, serif', true);
  } else {
    g.fillStyle = '#4a3220'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#2e1f12'; g.lineWidth = 3;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + i * w / 4, y); g.lineTo(x + i * w / 4, y + h); g.stroke(); }
    g.strokeStyle = BRASS; g.lineWidth = 5; g.strokeRect(x, y, w, h);
    text(g, 'HOUR DOOR', x + w / 2, y + 30, 17, INK, 'center', 'Georgia, serif', true);
    // Three lock plates mirror the three locks
    s.locks.forEach((open, i) => lockPlate(g, x + w / 2, y + 84 + i * 62, 'LOCK ' + (i + 1), open));
    // Crank wheel
    const cx = x + w / 2, cy = y + 292;
    g.strokeStyle = s.oiled ? BRASS : '#7a6a4a'; g.lineWidth = 6;
    g.beginPath(); g.arc(cx, cy, 30, s.crankAngle, s.crankAngle + 7); g.stroke();
    for (let i = 0; i < 3; i++) {
      const a = s.crankAngle + i * 2.1;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); g.stroke();
    }
    text(g, s.inv.has('crank') ? (s.oiled ? 'crank oiled' : 'crank rusted') : 'crank socket empty',
      cx, cy + 48, 13, DIM, 'center');
  }
}

function drawLowFurniture(g, s) {
  // Rug, plant, grate, barrel, toolbox, stool, kettle, lamp
  g.fillStyle = '#7a2e3a'; rr(g, 120, 560, 190, 34, 6); g.fill();
  g.strokeStyle = BRASS; g.lineWidth = 2; rr(g, 128, 566, 174, 22, 4); g.stroke();
  g.fillStyle = '#8a4a2e'; g.beginPath();
  g.moveTo(84, 540); g.lineTo(128, 540); g.lineTo(118, 584); g.lineTo(94, 584); g.fill();
  g.strokeStyle = '#3a7a4a'; g.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    g.beginPath(); g.moveTo(106, 542);
    g.quadraticCurveTo(76 + i * 13, 492, 66 + i * 17, 458 + (i % 3) * 14); g.stroke();
  }
  g.fillStyle = '#232a36'; g.fillRect(356, 566, 110, 30);
  g.strokeStyle = '#8a97a8'; g.lineWidth = 3;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(366 + i * 18, 568); g.lineTo(366 + i * 18, 594); g.stroke(); }
  text(g, 'grate', 411, 552, 13, DIM, 'center');
  g.fillStyle = '#5f4128'; rr(g, 486, 470, 86, 112, 10); g.fill();
  g.strokeStyle = '#2e1f12'; g.lineWidth = 3;
  [492, 526, 560].forEach((yy) => { g.beginPath(); g.moveTo(486, yy); g.lineTo(572, yy); g.stroke(); });
  text(g, 'OIL', 529, 510, 17, INK, 'center', 'monospace', true);
  g.fillStyle = '#7a2e24'; rr(g, 600, 516, 110, 58, 7); g.fill();
  g.strokeStyle = BRASS; g.lineWidth = 2.5; rr(g, 600, 516, 110, 58, 7); g.stroke();
  g.beginPath(); g.arc(655, 516, 24, Math.PI, 0); g.stroke();
  text(g, 'TOOLS', 655, 546, 15, INK, 'center', 'monospace', true);
  const sx = s.stoolX;
  g.fillStyle = '#5f4128'; g.fillRect(sx, 540, 76, 12);
  g.fillRect(sx + 8, 552, 10, 34); g.fillRect(sx + 58, 552, 10, 34);
  text(g, 'stool', sx + 38, 528, 13, DIM, 'center');
  g.fillStyle = '#5f4128'; g.fillRect(730, 508, 94, 10); g.fillRect(738, 518, 10, 40); g.fillRect(806, 518, 10, 40);
  g.fillStyle = '#39445a'; g.beginPath(); g.ellipse(777, 486, 30, 24, 0, 0, 7); g.fill();
  g.strokeStyle = '#8a97a8'; g.lineWidth = 3;
  g.beginPath(); g.arc(777, 466, 16, Math.PI, 0); g.stroke();
  // Hanging lamp
  g.strokeStyle = '#2e1f12'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(595, 92); g.lineTo(595, 150); g.stroke();
  g.fillStyle = '#ffb347'; g.beginPath(); g.ellipse(595, 168, 17, 24, 0, 0, 7); g.fill();
  const glow = g.createRadialGradient(595, 168, 6, 595, 168, 190);
  glow.addColorStop(0, 'rgba(255,179,71,0.30)'); glow.addColorStop(1, 'rgba(255,179,71,0)');
  g.fillStyle = glow; g.fillRect(405, 0, 380, 360);
}

function drawChutes(g, s, t) {
  for (let i = 0; i < 4; i++) {
    const x = 392 + i * 150;
    const active = i < s.sand;
    g.fillStyle = '#6a4d22';
    g.beginPath(); g.moveTo(x - 44, 124); g.lineTo(x + 44, 124); g.lineTo(x + 16, 172); g.lineTo(x - 16, 172); g.fill();
    g.strokeStyle = BRASS; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#171c26'; rr(g, x - 20, 132, 40, 30, 5); g.fill();
    text(g, String(s.room.gauges[i]), x, 148, 21, active ? '#ffb347' : INK, 'center', 'monospace', true);
    if (active || s.pouring > 0) {
      g.fillStyle = 'rgba(224,180,88,0.75)';
      for (let p = 0; p < 26; p++) {
        const px = x + Math.sin(p * 12.9898) * 13;
        const py = 174 + ((p * 47 + t * 260) % Math.max(40, sandY(s) - 182));
        g.fillRect(px, py, 3, 7);
      }
    }
  }
  text(g, 'four chutes · gauges in plain sight', 430, 190, 13, DIM, 'center');
}

function drawSand(g, s, t) {
  const y = sandY(s);
  if (s.sand === 0) {
    g.fillStyle = 'rgba(224,180,88,0.35)';
    g.beginPath(); g.ellipse(617, FLOOR_Y - 4, 300, 12, 0, 0, 7); g.fill();
  } else {
    const grad = g.createLinearGradient(0, y, 0, FLOOR_Y);
    grad.addColorStop(0, SAND); grad.addColorStop(1, SAND_D);
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(ROOM.x, FLOOR_Y);
    for (let x = ROOM.x; x <= ROOM.x + ROOM.w; x += 24) {
      g.lineTo(x, y + Math.sin(x * 0.018 + s.sand) * 7 - Math.max(0, 26 - Math.abs(x - 617) * 0.05));
    }
    g.lineTo(ROOM.x + ROOM.w, FLOOR_Y); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,246,218,0.5)';
    for (let i = 0; i < 90; i++) {
      const x = ROOM.x + ((i * 137) % ROOM.w);
      const yy = y + 8 + ((i * 53) % Math.max(10, FLOOR_Y - y - 12));
      g.fillRect(x, yy, 3, 2);
    }
  }
  // Sand mark ruler
  for (let m = 1; m <= 5; m++) {
    const yy = FLOOR_Y - m * SAND_STEP;
    g.strokeStyle = m <= s.sand ? '#ffb347' : 'rgba(243,229,195,0.35)';
    g.lineWidth = 2; g.beginPath(); g.moveTo(ROOM.x + 6, yy); g.lineTo(ROOM.x + 30, yy); g.stroke();
    text(g, String(m), ROOM.x + 42, yy, 13, m <= s.sand ? '#ffb347' : DIM, 'left', 'monospace', true);
  }
  text(g, 'SAND', ROOM.x + 24, FLOOR_Y - 5 * SAND_STEP - 18, 12, DIM, 'center', 'monospace', true);
}

function drawPlayer(g, s, t) {
  const x = s.playerX;
  const feet = sandY(s) - 2 + Math.sin(t * 2.2) * 1.5;
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath(); g.ellipse(x, feet + 4, 30, 7, 0, 0, 7); g.fill();
  // Cloak, hood, scarf — the glassblower's apprentice
  g.fillStyle = '#2e5a6a';
  g.beginPath(); g.moveTo(x - 24, feet); g.quadraticCurveTo(x - 20, feet - 78, x, feet - 96);
  g.quadraticCurveTo(x + 20, feet - 78, x + 24, feet); g.closePath(); g.fill();
  g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(x, feet - 104, 17, 0, 7); g.fill();
  g.fillStyle = '#24485a';
  g.beginPath(); g.arc(x, feet - 108, 20, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.fillStyle = '#c9552e'; g.fillRect(x - 16, feet - 90, 32, 10);
  g.fillRect(x + 8, feet - 82, 9, 30);
  g.fillStyle = '#171c26';
  g.beginPath(); g.arc(x - 6, feet - 104, 2.4, 0, 7); g.arc(x + 6, feet - 104, 2.4, 0, 7); g.fill();
  if (s.selected && ITEMS[s.selected]) {
    text(g, ITEMS[s.selected].glyph, x + 30, feet - 58, 24, INK, 'center');
  }
  text(g, 'you · apprentice', x, feet - 136, 13, DIM, 'center');
}

function drawHotspotHints(g, s) {
  if (!s.hover || s.modal || s.ending) return;
  const h = HOTSPOTS.find((x) => x.id === s.hover);
  if (!h) return;
  g.strokeStyle = 'rgba(255,233,168,0.95)'; g.lineWidth = 2.5;
  g.setLineDash([7, 5]); rr(g, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 9); g.stroke(); g.setLineDash([]);
  const buried = h.level === 'low' && s.sand >= 1 && !s.searched.has(h.id);
  const label = h.label + (buried ? ' — BURIED, dig with scoop' : '');
  const w = 26 + label.length * 8;
  g.fillStyle = 'rgba(10,14,18,0.94)'; rr(g, h.x + h.w / 2 - w / 2, h.y - 40, w, 30, 7); g.fill();
  g.strokeStyle = BRASS; g.lineWidth = 1.5; rr(g, h.x + h.w / 2 - w / 2, h.y - 40, w, 30, 7); g.stroke();
  text(g, label, h.x + h.w / 2, h.y - 24, 15, INK, 'center');
}

function drawInventory(g, s) {
  g.fillStyle = '#171c26'; g.fillRect(0, 616, W, 104);
  g.fillStyle = BRASS; g.fillRect(0, 616, W, 2);
  text(g, 'INVENTORY — what you have found (click to select · 1-8)', 36, 640, 14, DIM, 'left', 'monospace', true);
  const items = [...s.inv];
  for (let i = 0; i < 8; i++) {
    const x = 36 + i * 118, y = 654;
    const id = items[i];
    g.fillStyle = id && s.selected === id ? '#3a2f16' : '#232a36';
    rr(g, x, y, 108, 56, 8); g.fill();
    g.strokeStyle = id && s.selected === id ? '#ffe9a8' : 'rgba(217,164,65,0.45)';
    g.lineWidth = id && s.selected === id ? 2.5 : 1.5; rr(g, x, y, 108, 56, 8); g.stroke();
    if (id) {
      text(g, ITEMS[id].glyph, x + 22, y + 28, 26, INK, 'center');
      const words = ITEMS[id].name.split(' ');
      text(g, words.slice(0, 2).join(' '), x + 64, y + 20, 13, INK, 'center');
      text(g, words.slice(2).join(' ') || (i + 1) + '', x + 64, y + 40, 12, DIM, 'center');
    } else {
      text(g, '·', x + 54, y + 28, 20, 'rgba(201,180,138,0.4)', 'center');
    }
  }
  text(g, '[R] new room · A/D walk · best ' + (s.best || '—') + ' · ' + WARDEN + ' watches',
    1244, 640, 13, DIM, 'right', 'monospace');
}

function panel(g, title) {
  const x = 872, y = 150, w = 372, h = 430;
  g.fillStyle = 'rgba(13,17,24,0.97)'; rr(g, x, y, w, h, 14); g.fill();
  g.strokeStyle = BRASS; g.lineWidth = 2.5; rr(g, x, y, w, h, 14); g.stroke();
  text(g, title, x + w / 2, y + 34, 22, INK, 'center', 'Georgia, serif', true);
  text(g, '✕ close (Esc)', x + w - 16, y + h - 16, 13, DIM, 'right', 'monospace');
  return { x, y, w, h };
}

function drawModal(g, s) {
  const m = s.modal;
  if (m === 'keypad') {
    const p = panel(g, 'KEYPAD SAFE · LOCK 1');
    text(g, 'Gauges ' + s.room.gauges.join(' · ') + ' — poster order ' +
      s.room.order.map((i) => i + 1).join('-'), p.x + p.w / 2, p.y + 72, 16, DIM, 'center', 'monospace');
    g.fillStyle = '#0d2b1e'; rr(g, p.x + 86, p.y + 92, 200, 52, 8); g.fill();
    text(g, (s.keypadEntry || '····').padEnd(4, '·').split('').join(' '),
      p.x + p.w / 2, p.y + 119, 34, '#7ac74f', 'center', 'monospace', true);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      const label = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎'][r * 3 + c];
      const bx = p.x + 76 + c * 76, by = p.y + 162 + r * 58;
      g.fillStyle = label === '⏎' ? '#2e6a3a' : '#39445a'; rr(g, bx, by, 64, 48, 9); g.fill();
      g.strokeStyle = 'rgba(217,164,65,0.6)'; g.lineWidth = 1.5; rr(g, bx, by, 64, 48, 9); g.stroke();
      text(g, label, bx + 32, by + 25, 24, INK, 'center', 'monospace', true);
    }
    text(g, 'Wrong codes: ' + s.wrong + ' · each tips a little sand', p.x + p.w / 2, p.y + 408, 14, DIM, 'center');
  } else if (m === 'dial') {
    const p = panel(g, 'DIAL CABINET · LOCK 2');
    text(g, 'Bookcase: ' + s.room.dial[0] + ' then ' + s.room.dial[1] +
      ' · poster third: ' + s.room.dial[2], p.x + p.w / 2, p.y + 74, 16, DIM, 'center');
    s.dialShown.forEach((sym, i) => {
      const cx = p.x + 76 + i * 110, cy = p.y + 190;
      g.fillStyle = '#232a36'; g.beginPath(); g.arc(cx, cy, 48, 0, 7); g.fill();
      g.strokeStyle = BRASS; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 48, 0, 7); g.stroke();
      text(g, SYMBOL_GLYPH[sym], cx, cy - 8, 44, INK, 'center');
      text(g, sym, cx, cy + 30, 14, DIM, 'center', 'monospace', true);
      text(g, '▲ click', cx, cy - 72, 14, DIM, 'center');
      text(g, '▼', cx, cy + 72, 16, DIM, 'center');
    });
    g.fillStyle = '#2e6a3a'; rr(g, p.x + 96, p.y + 316, 180, 52, 10); g.fill();
    text(g, 'TURN THE DIAL', p.x + p.w / 2, p.y + 343, 19, '#fff6da', 'center', 'Georgia, serif', true);
    text(g, s.inv.has('dialring') ? 'Dial ring fitted ✓' : 'A ring is missing — Lock 1 holds it',
      p.x + p.w / 2, p.y + 398, 15, s.inv.has('dialring') ? '#7ac74f' : '#ff8a7a', 'center');
  } else if (m === 'door') {
    const p = panel(g, 'HOUR DOOR · LOCK 3');
    const rows = [
      ['Iron key (Lock 1)', s.inv.has('ironkey')],
      ['Warden key, both halves', s.inv.has('wholekey')],
      ['Crank fitted', s.inv.has('crank')],
      ['Crank oiled', s.oiled],
    ];
    rows.forEach(([label, ok], i) => {
      text(g, (ok ? '✓ ' : '○ ') + label, p.x + 52, p.y + 92 + i * 36, 18,
        ok ? '#7ac74f' : DIM);
    });
    text(g, 'Weathervane: ' + s.room.crank.join(' · ') +
      '   entered: ' + (s.crankEntry.join(' · ') || '—'),
      p.x + p.w / 2, p.y + 252, 15, INK, 'center', 'monospace');
    [['◀ LEFT', 'L', p.x + 52], ['RIGHT ▶', 'R', p.x + 200]].forEach(([label, , bx]) => {
      g.fillStyle = '#39445a'; rr(g, bx, p.y + 282, 120, 56, 10); g.fill();
      g.strokeStyle = BRASS; g.lineWidth = 2; rr(g, bx, p.y + 282, 120, 56, 10); g.stroke();
      text(g, label, bx + 60, p.y + 311, 19, INK, 'center', 'Georgia, serif', true);
    });
    text(g, 'Three true turns swing the door — and tip chute three.',
      p.x + p.w / 2, p.y + 382, 15, DIM, 'center');
  } else if (m === 'journal' || m === 'poster') {
    const p = panel(g, m === 'journal' ? 'PELL’S JOURNAL' : 'GAUGE POSTER');
    const lines = m === 'journal' ? [
      '“Loot low, then climb. That is the',
      'whole of my mercy.” — ' + WARDEN,
      '',
      '• Every lock tips another chute.',
      '• Sand buries low clues; the scoop',
      '  digs them back, three digs a grate.',
      '• Sand lifts you to the dial cabinet.',
      '• Gauges read by the red marks:',
      '  ' + s.room.order.map((i) => i + 1).join(' → ') + '  (digits ' + s.room.gauges.join(' ') + ')',
      '• ' + RIVAL + ' escaped in 6:12 and',
      '  left her name scratched by the door.',
    ] : [
      'PELL’S RULE, in plain sight:',
      '',
      'Gauges, left to right:  ' + s.room.gauges.join('   '),
      'Read them in this order:  ' + s.room.order.map((i) => i + 1).join(' → '),
      '',
      'Third dial symbol: ' + SYMBOL_GLYPH[s.room.dial[2]] + ' ' + s.room.dial[2],
      '',
      '“The clue was never hidden.',
      ' It was only high, then low,',
      ' then buried.”',
    ];
    lines.forEach((ln, i) => text(g, ln, p.x + 40, p.y + 92 + i * 30, 17, INK));
  }
}

function drawEnding(g, s) {
  g.fillStyle = 'rgba(10,13,18,0.88)'; g.fillRect(0, 86, W, 530);
  g.fillStyle = 'rgba(13,17,24,0.98)'; rr(g, 340, 140, 600, 440, 16); g.fill();
  g.strokeStyle = BRASS; g.lineWidth = 3; rr(g, 340, 140, 600, 440, 16); g.stroke();
  text(g, s.escaped ? '☀ YOU ARE OUT ☀' : 'THE ROOM KEEPS YOU', 640, 188, 36, INK, 'center', 'Georgia, serif', true);
  text(g, s.ending, 640, 228, 18, DIM, 'center');
  const rows = [
    ['Time', fmtTime(s.elapsed) + '  (' + RIVAL + ' 6:12)'],
    ['Sand mark', s.sand + ' / 5'],
    ['Locks opened', s.locks.filter(Boolean).length + ' / 3'],
    ['Glass marks', String(s.coins * 25)],
    ['Digs · wrong · hints', s.digs + ' · ' + s.wrong + ' · ' + s.hints],
    ['SCORE', String(scoreFor(s))],
  ];
  rows.forEach(([k, v], i) => {
    text(g, k, 440, 278 + i * 38, 18, DIM);
    text(g, v, 840, 278 + i * 38, 19, INK, 'right', 'monospace', true);
  });
  const ach = s.achievements || [];
  text(g, ach.length ? '★ ' + ach.join('  ·  ★ ') : 'No achievements this room — Pell is unimpressed.',
    640, 516, 14.5, '#ffe9a8', 'center');
  text(g, '[R] another seeded room — 13,824 of them, every one proven escapable',
    640, 550, 15, DIM, 'center');
}
