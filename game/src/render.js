// Rendering: the whole hour-house in one frame — timber walls, three lock
// plates, the gauge poster clue in plain sight, rising sand, and a HUD dense
// with the numbers that matter (clock, rival ghost, locks, seed proof).
import { CLOCK, INVENTORY_SLOTS, ITEMS, LOCKS, PALETTE, ROOM, SYMBOL_GLYPHS } from './config.js';
import { cabinetReachable, currentHint, elapsed, isBuried } from './puzzles.js';

// Clickable regions, in canvas coordinates. main.js hit-tests against these.
export const HOTSPOTS = [
  { id: 'poster',   x: 92,   y: 150, w: 150, h: 190, label: 'Gauge poster' },
  { id: 'safe',     x: 92,   y: 372, w: 170, h: 150, label: 'Keypad safe · Lock 1' },
  { id: 'desk',     x: 300,  y: 452, w: 190, h: 110, label: 'Desk' },
  { id: 'rug',      x: 520,  y: 548, w: 170, h: 58,  label: 'Rug' },
  { id: 'floorboard', x: 720, y: 560, w: 120, h: 46, label: 'Loose floorboard' },
  { id: 'mural',    x: 470,  y: 140, w: 300, h: 92,  label: 'Mural strip' },
  { id: 'cabinet',  x: 520,  y: 262, w: 200, h: 150, label: 'Symbol dial cabinet · Lock 2' },
  { id: 'shelf',    x: 800,  y: 300, w: 150, h: 90,  label: 'Shelf' },
  { id: 'carving',  x: 986,  y: 150, w: 110, h: 150, label: 'Weathervane carving' },
  { id: 'door',     x: 1010, y: 320, w: 180, h: 292, label: 'Crank door · Lock 3' },
  { id: 'chute1',   x: 120,  y: 96,  w: 90,  h: 44,  label: 'Sand chute' },
  { id: 'chute2',   x: 575,  y: 96,  w: 90,  h: 44,  label: 'Sand chute' },
  { id: 'chute3',   x: 1055, y: 96,  w: 90,  h: 44,  label: 'Sand chute' },
  { id: 'window',   x: 820,  y: 140, w: 120, h: 110, label: 'Barred window' },
  { id: 'clock',    x: 300,  y: 150, w: 110, h: 150, label: 'Hour clock' },
  { id: 'portrait', x: 800,  y: 430, w: 120, h: 130, label: 'Portrait of Mara Vane' },
  { id: 'crate',    x: 300,  y: 330, w: 130, h: 100, label: 'Crate' },
  { id: 'lamp',     x: 448,  y: 330, w: 60,  h: 90,  label: 'Oil lamp' },
];

export function sandSurfaceY(state) {
  const rise = state.sandLevel * ROOM.sandRisePerLock;
  const animating = state.pour > 0 && state.pour < 1 ? (1 - state.pour) * ROOM.sandRisePerLock : 0;
  return ROOM.floorY - rise + animating;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function plate(ctx, x, y, text, done) {
  ctx.fillStyle = done ? '#3d5a2a' : '#241a10';
  rr(ctx, x, y, 232, 26, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = done ? PALETTE.good : PALETTE.brassLight;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText((done ? '✓ ' : '🔒 ') + text, x + 116, y + 18);
}

function drawWalls(ctx, state) {
  const grad = ctx.createLinearGradient(0, 60, 0, ROOM.floorY);
  grad.addColorStop(0, PALETTE.wallTop);
  grad.addColorStop(1, PALETTE.wallBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 60, ROOM.width, ROOM.floorY - 60 + 40);
  // Timber planks
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= ROOM.width; x += 106) {
    ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, ROOM.floorY + 30); ctx.stroke();
  }
  ctx.fillStyle = PALETTE.timberDark;
  ctx.fillRect(0, 60, ROOM.width, 34);
  ctx.fillRect(0, 300, ROOM.width, 14);
  // Warm lamp glow in the middle of the room
  const glow = ctx.createRadialGradient(640, 340, 60, 640, 340, 620);
  glow.addColorStop(0, 'rgba(255,196,96,0.20)');
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 60, ROOM.width, 560);
  void state;
}

function drawChutes(ctx, state) {
  for (const [i, x] of [120, 575, 1055].entries()) {
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath();
    ctx.moveTo(x, 94); ctx.lineTo(x + 90, 94); ctx.lineTo(x + 62, 140); ctx.lineTo(x + 28, 140);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.sand;
    ctx.fillRect(x + 8, 98, 74, 10);
    const tipped = state.sandLevel > i;
    ctx.fillStyle = tipped ? PALETTE.danger : PALETTE.dim;
    ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(tipped ? 'TIPPED' : 'ARMED', x + 45, 128);
    // Pouring stream while this chute is the one tipping
    if (state.pour > 0 && state.pour < 1 && state.sandLevel === i + 1) {
      ctx.fillStyle = 'rgba(217,184,120,0.75)';
      const w = 26 * Math.sin(state.pour * Math.PI);
      ctx.fillRect(x + 45 - w / 2, 140, w, sandSurfaceY(state) - 140);
    }
  }
}

function drawPoster(ctx, state) {
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, 92, 150, 150, 190, 4); ctx.fill();
  ctx.strokeStyle = PALETTE.timberDark; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#33241a';
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('PRESSURE', 167, 176);
  ctx.font = '11px Georgia, serif';
  ctx.fillText('read top to bottom', 167, 193);
  state.room.gauges.forEach((g, i) => {
    const cx = 167, cy = 228 + i * 38;
    ctx.beginPath(); ctx.arc(cx - 34, cy, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#fff8e6'; ctx.fill();
    ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 2; ctx.stroke();
    const ang = Math.PI * 0.75 + (g / 10) * Math.PI * 1.5;
    ctx.beginPath(); ctx.moveTo(cx - 34, cy);
    ctx.lineTo(cx - 34 + Math.cos(ang) * 11, cy + Math.sin(ang) * 11);
    ctx.strokeStyle = PALETTE.danger; ctx.stroke();
    ctx.fillStyle = '#33241a';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(String(g), cx + 26, cy + 8);
  });
}

function drawSafe(ctx, state) {
  ctx.fillStyle = '#2e3438';
  rr(ctx, 92, 372, 170, 150, 10); ctx.fill();
  ctx.strokeStyle = '#59636a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = state.locks.safe ? '#10181c' : '#1c2226';
  rr(ctx, 108, 388, 138, 118, 8); ctx.fill();
  if (state.locks.safe) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('OPEN', 177, 440);
    ctx.font = '13px Georgia, serif'; ctx.fillStyle = PALETTE.dim;
    ctx.fillText('brass half-key taken', 177, 464);
  } else {
    // Keypad grid drawn on the safe face
    ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
    for (let d = 1; d <= 9; d++) {
      const cx = 140 + ((d - 1) % 3) * 37, cy = 414 + Math.floor((d - 1) / 3) * 32;
      ctx.fillStyle = '#39424a'; rr(ctx, cx - 14, cy - 13, 28, 26, 5); ctx.fill();
      ctx.fillStyle = PALETTE.ink; ctx.fillText(String(d), cx, cy + 5);
    }
    ctx.fillStyle = '#0d1418'; rr(ctx, 126, 486, 102, 20, 4); ctx.fill();
    ctx.fillStyle = PALETTE.brassLight; ctx.font = 'bold 15px monospace';
    ctx.fillText(state.keypadEntry.padEnd(3, '·'), 177, 501);
  }
  plate(ctx, 61, 532, LOCKS[0].plate, state.locks.safe);
}

function drawMuralAndCabinet(ctx, state) {
  // Mural strip: three symbols left to right, the dial order in plain sight
  ctx.fillStyle = '#584430';
  rr(ctx, 470, 140, 300, 92, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.dim; ctx.font = '11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('MURAL — LEFT TO RIGHT', 620, 160);
  state.room.dialOrder.forEach((sym, i) => {
    const cx = 545 + i * 75;
    ctx.beginPath(); ctx.arc(cx, 196, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#2b2118'; ctx.fill();
    ctx.strokeStyle = PALETTE.brassLight; ctx.stroke();
    ctx.fillStyle = PALETTE.brassLight; ctx.font = '26px Georgia, serif';
    ctx.fillText(SYMBOL_GLYPHS[sym], cx, 205);
  });
  // Dial cabinet, high on the wall
  const reach = cabinetReachable(state);
  ctx.fillStyle = reach ? '#5a3d20' : '#43301c';
  rr(ctx, 520, 262, 200, 150, 8); ctx.fill();
  ctx.strokeStyle = reach ? PALETTE.brassLight : PALETTE.timber; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#33241a';
  rr(ctx, 536, 278, 168, 92, 6); ctx.fill();
  if (state.locks.dial) {
    ctx.fillStyle = PALETTE.good; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('OPEN', 620, 318);
    ctx.font = '13px Georgia, serif'; ctx.fillStyle = PALETTE.dim;
    ctx.fillText('iron half + crank taken', 620, 342);
  } else {
    state.room.dialOrder.forEach((_, i) => {
      const cx = 572 + i * 48;
      ctx.beginPath(); ctx.arc(cx, 324, 20, 0, Math.PI * 2);
      ctx.fillStyle = '#241a10'; ctx.fill();
      ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = PALETTE.brassLight; ctx.font = '20px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(state.dialEntry[i] ? SYMBOL_GLYPHS[state.dialEntry[i]] : '?', cx, 331);
    });
    ctx.fillStyle = reach ? PALETTE.good : PALETTE.danger;
    ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(reach ? 'IN REACH — sand lifted you' : 'TOO HIGH — need risen sand', 620, 398);
  }
  plate(ctx, 504, 422, LOCKS[1].plate, state.locks.dial);
}

function drawDoor(ctx, state) {
  const open = state.locks.door;
  ctx.fillStyle = open ? '#f7e3ae' : '#3d2b16';
  rr(ctx, 1010, 320, 180, 292, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 4; ctx.stroke();
  if (open) {
    ctx.fillStyle = '#8a6a30'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('DAYLIGHT', 1100, 440);
    ctx.font = '40px Georgia, serif';
    ctx.fillText('☀', 1100, 500);
  } else {
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
    for (let x = 1046; x < 1190; x += 36) {
      ctx.beginPath(); ctx.moveTo(x, 324); ctx.lineTo(x, 608); ctx.stroke();
    }
    // Crank wheel with compass points
    const cx = 1100, cy = 452;
    ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.strokeStyle = state.oiled ? PALETTE.brassLight : '#8a7a5a'; ctx.lineWidth = 8; ctx.stroke();
    ctx.lineWidth = 6;
    for (const [dx, dy] of [[0, -56], [56, 0], [0, 56], [-56, 0]]) {
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx, cy + dy); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brass; ctx.fill();
    ctx.fillStyle = PALETTE.ink; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('N', cx, cy - 66); ctx.fillText('S', cx, cy + 82);
    ctx.fillText('E', cx + 72, cy + 6); ctx.fillText('W', cx - 72, cy + 6);
    ctx.font = '13px Georgia, serif'; ctx.fillStyle = PALETTE.dim;
    const turns = state.crankTurns.join(' → ') || 'no turns yet';
    ctx.fillText(`crank: ${turns}  (${state.crankTurns.length}/4)`, cx, 566);
    ctx.fillText(state.oiled ? 'oiled ✓' : 'dry — wants oil', cx, 588);
  }
  plate(ctx, 984, 278, LOCKS[2].plate, open);
}

function drawFurniture(ctx, state) {
  ctx.textAlign = 'center';
  // Hour clock
  ctx.fillStyle = '#33241a'; rr(ctx, 300, 150, 110, 150, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.timber; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(355, 205, 38, 0, Math.PI * 2);
  ctx.fillStyle = '#f3e7cf'; ctx.fill(); ctx.strokeStyle = PALETTE.brass; ctx.stroke();
  const frac = state.secondsLeft / CLOCK.totalSeconds;
  const ang = -Math.PI / 2 + (1 - frac) * Math.PI * 2;
  ctx.beginPath(); ctx.moveTo(355, 205); ctx.lineTo(355 + Math.cos(ang) * 30, 205 + Math.sin(ang) * 30);
  ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = PALETTE.dim; ctx.font = '12px Georgia, serif';
  ctx.fillText('HOUR CLOCK', 355, 282);
  // Crate + lamp
  ctx.fillStyle = '#5a4023'; rr(ctx, 300, 330, 130, 100, 4); ctx.fill();
  ctx.strokeStyle = PALETTE.timberDark; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(300, 330); ctx.lineTo(430, 430); ctx.moveTo(430, 330); ctx.lineTo(300, 430); ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(478, 356, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33241a'; ctx.fillRect(470, 374, 16, 42);
  // Desk
  ctx.fillStyle = '#4c3319'; rr(ctx, 300, 452, 190, 24, 3); ctx.fill();
  ctx.fillRect(314, 476, 16, 86); ctx.fillRect(460, 476, 16, 86);
  ctx.fillStyle = PALETTE.ink; ctx.font = '20px Georgia, serif';
  ctx.fillText('🔍 ✉', 395, 446);
  ctx.font = '12px Georgia, serif'; ctx.fillStyle = PALETTE.dim;
  ctx.fillText('DESK', 395, 500);
  // Shelf with oil can
  ctx.fillStyle = '#4c3319'; ctx.fillRect(800, 378, 150, 12);
  ctx.font = '30px Georgia, serif';
  ctx.fillText(state.inventory.includes('oilCan') || state.oiled ? '·' : '🛢', 875, 368);
  ctx.font = '12px Georgia, serif'; ctx.fillStyle = PALETTE.dim;
  ctx.fillText('SHELF', 875, 408);
  // Barred window
  ctx.fillStyle = '#a8c4d4'; rr(ctx, 820, 140, 120, 110, 4); ctx.fill();
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 5; ctx.stroke();
  ctx.lineWidth = 4;
  for (let x = 850; x < 940; x += 30) { ctx.beginPath(); ctx.moveTo(x, 140); ctx.lineTo(x, 250); ctx.stroke(); }
  // Weathervane carving
  ctx.fillStyle = '#584430'; rr(ctx, 986, 150, 110, 118, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.dim; ctx.font = '11px Georgia, serif';
  ctx.fillText('WEATHERVANE', 1041, 170);
  ctx.fillStyle = PALETTE.brassLight; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(state.room.vaneOrder.join('→'), 1041, 204);
  ctx.font = '22px Georgia, serif';
  ctx.fillText('🐓', 1041, 240);
  // Portrait of the rival
  ctx.fillStyle = '#33241a'; rr(ctx, 800, 430, 120, 130, 4); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '44px Georgia, serif';
  ctx.fillText('👩', 860, 492);
  ctx.fillStyle = PALETTE.dim; ctx.font = '12px Georgia, serif';
  ctx.fillText('MARA VANE · 6:12', 860, 532);
  // Rug + floorboard (low things the sand buries)
  if (!isBuried(state, 'rug')) {
    ctx.fillStyle = '#7a3b2e'; rr(ctx, 520, 548, 170, 58, 8); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.ink; ctx.font = '13px Georgia, serif';
    ctx.fillText('RUG — something ticks under it', 605, 582);
  }
  if (!isBuried(state, 'floorboard')) {
    ctx.fillStyle = '#6b4a2a'; rr(ctx, 720, 560, 120, 46, 3); ctx.fill();
    ctx.strokeStyle = PALETTE.timberDark; ctx.stroke();
    ctx.fillStyle = PALETTE.dim; ctx.font = '12px Georgia, serif';
    ctx.fillText('LOOSE BOARD', 780, 588);
  }
}

function drawSand(ctx, state) {
  const y = sandSurfaceY(state);
  const grad = ctx.createLinearGradient(0, y, 0, 652);
  grad.addColorStop(0, PALETTE.sand);
  grad.addColorStop(1, PALETTE.sandDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 652);
  ctx.lineTo(0, y + 8);
  for (let x = 0; x <= ROOM.width; x += 80) {
    ctx.quadraticCurveTo(x + 40, y - 10 - ((x / 80) % 3) * 4, x + 80, y + 6);
  }
  ctx.lineTo(ROOM.width, 652);
  ctx.closePath(); ctx.fill();
  // Grain sparkle, deterministic so frames do not shimmer
  ctx.fillStyle = 'rgba(255,240,200,0.5)';
  for (let i = 0; i < 90; i++) {
    const gx = (i * 173) % ROOM.width;
    const gy = y + 12 + ((i * 97) % Math.max(10, 640 - y));
    if (gy < 648) ctx.fillRect(gx, gy, 2.5, 2.5);
  }
  ctx.fillStyle = 'rgba(60,40,16,0.85)';
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(`SAND LEVEL ${state.sandLevel}/3 — every lock tips a chute: low clues bury, high ones come into reach`, 18, 642);
}

function fmt(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawHud(ctx, state, proof) {
  ctx.fillStyle = '#171008';
  ctx.fillRect(0, 0, ROOM.width, 60);
  ctx.fillStyle = PALETTE.brassLight;
  ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('SANDLOCK', 18, 40);
  ctx.font = '13px Georgia, serif'; ctx.fillStyle = PALETTE.dim;
  ctx.fillText('the hour-house · 3 locks · 18 hotspots · 8 inventory slots', 196, 38);
  const locksOpen = Object.values(state.locks).filter(Boolean).length;
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px monospace';
  ctx.fillStyle = state.secondsLeft < 60 ? PALETTE.danger : PALETTE.ink;
  ctx.fillText(`⏳ ${fmt(state.secondsLeft)}`, 1262, 28);
  ctx.font = '13px Georgia, serif'; ctx.fillStyle = PALETTE.dim;
  const ghost = elapsed(state) < CLOCK.rivalSeconds
    ? `Mara ghost ${fmt(CLOCK.rivalSeconds - elapsed(state))} ahead`
    : 'Mara ghost already out';
  ctx.fillText(`locks ${locksOpen}/3 · seed #${state.room.seed} · ${proof.ok}/${proof.count} seeded rooms proven escapable · ${ghost}`, 1262, 50);
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#171008';
  ctx.fillRect(0, 652, ROOM.width, 68);
  // Inventory slots
  for (let i = 0; i < INVENTORY_SLOTS; i++) {
    const x = 18 + i * 62, y = 656;
    const itemId = state.inventory[i];
    ctx.fillStyle = state.selected === itemId && itemId ? '#5a4023' : '#2b2118';
    rr(ctx, x, y, 54, 52, 8); ctx.fill();
    ctx.strokeStyle = state.selected === itemId && itemId ? PALETTE.brassLight : '#584430';
    ctx.lineWidth = 2; ctx.stroke();
    if (itemId) {
      ctx.font = '26px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(ITEMS[itemId].glyph, x + 27, y + 30);
      ctx.fillStyle = PALETTE.dim; ctx.font = '9px Georgia, serif';
      ctx.fillText(ITEMS[itemId].name.split(' ')[0], x + 27, y + 46);
    }
  }
  ctx.fillStyle = PALETTE.dim; ctx.font = '10px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('INVENTORY — click item, then its place', 18, 718);
  // Message + hint
  const hint = currentHint(state);
  ctx.fillStyle = PALETTE.ink; ctx.font = '16px Georgia, serif';
  wrapText(ctx, state.message, 540, 678, 720, 20);
  if (hint) {
    ctx.fillStyle = PALETTE.brassLight; ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText(hint, 540, 712);
  } else {
    ctx.fillStyle = PALETTE.dim; ctx.font = '13px Georgia, serif';
    ctx.fillText(`achievements ${state.achievements.size}/9 · hints come only after 45 quiet seconds · R = new room`, 540, 712);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineHeight;
      if (yy > y + lineHeight) break;
    } else line = test;
  }
  if (line && yy <= y + lineHeight) ctx.fillText(line, x, yy);
}

export function drawRoom(ctx, state, proof, hoverId) {
  drawWalls(ctx, state);
  drawChutes(ctx, state);
  drawPoster(ctx, state);
  drawMuralAndCabinet(ctx, state);
  drawFurniture(ctx, state);
  drawSafe(ctx, state);
  drawDoor(ctx, state);
  drawSand(ctx, state);
  if (hoverId) {
    const spot = HOTSPOTS.find((h) => h.id === hoverId);
    if (spot) {
      ctx.strokeStyle = 'rgba(232,196,118,0.9)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      rr(ctx, spot.x - 4, spot.y - 4, spot.w + 8, spot.h + 8, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(23,16,8,0.92)';
      const label = spot.label;
      ctx.font = 'bold 14px Georgia, serif';
      const w = ctx.measureText(label).width + 22;
      rr(ctx, Math.min(spot.x, ROOM.width - w - 8), Math.max(64, spot.y - 34), w, 26, 6);
      ctx.fill();
      ctx.fillStyle = PALETTE.brassLight; ctx.textAlign = 'left';
      ctx.fillText(label, Math.min(spot.x, ROOM.width - w - 8) + 11, Math.max(64, spot.y - 34) + 18);
    }
  }
  drawHud(ctx, state, proof);
  drawBottomBar(ctx, state);
}
