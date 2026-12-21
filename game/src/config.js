// SANDLOCK — the Hour House of Sefra Dunes.
// Every lock you open tips another sand chute into the one room:
// the sand buries the low clues and lifts you to the high ones,
// so the order you loot in is the puzzle.

export const W = 1280;
export const H = 720;
export const ROOM = { x: 36, y: 92, w: 1208, h: 512 }; // one room, single frame
export const FLOOR_Y = 604;
export const SAND_STEP = 46;          // px of sand per opened lock / slow chute
export const SAND_MAX = 5;            // marks: at 5 the room wins
export const TIME_LIMIT = 480;        // 8:00 on Warden Pell's ledger
export const SLOW_CHUTE_EVERY = 150;  // seconds between uninvited sand marks
export const HINT_STALL = 45;         // hint unlocks only once the room stalls

// Content volume, all of it generated and solver-checked in world.js:
// 12 layouts x 48 gauge codes x 24 dial orders = 13,824 seeded rooms.
export const LAYOUTS = 12;
export const CODE_SEEDS = 48;
export const DIAL_ORDERS = 24;
export const SEEDED_ROOMS = LAYOUTS * CODE_SEEDS * DIAL_ORDERS;

export const WARDEN = 'Warden Pell';
export const RIVAL = 'Mara Vane';
export const RIVAL_TIME = 372;        // Mara escaped in 6:12; beat her ledger line
export const CURRENCY = 'glass marks';

export const SYMBOLS = ['SUN', 'MOON', 'STAR', 'WAVE', 'KEY', 'EYE'];
export const SYMBOL_GLYPH = { SUN: '☀', MOON: '☾', STAR: '★', WAVE: '≈', KEY: '⚿', EYE: '◉' };

export const ITEMS = {
  scoop:    { name: 'Brass scoop',   glyph: '🥄', use: 'Dig buried hotspots out of the sand' },
  token:    { name: 'Copper token',  glyph: '◍',  use: 'Worth 25 glass marks on the ledger' },
  seedcoin: { name: 'Glass seed',    glyph: '◆',  use: 'Worth 40 glass marks; it hums near sand' },
  oil:      { name: 'Oil can',       glyph: '🫗', use: 'Free a rusted crank' },
  journal:  { name: 'Pell journal',  glyph: '▤',  use: 'Read the warden’s rules again' },
  ironkey:  { name: 'Iron key',      glyph: '⚿',  use: 'Turns in the door’s first plate' },
  dialring: { name: 'Dial ring',     glyph: '◎',  use: 'The missing ring of the cabinet dial' },
  crank:    { name: 'Door crank',    glyph: '⟳',  use: 'Winds the final lock, if oiled' },
  halfA:    { name: 'Half-key A',    glyph: '⌐',  use: 'One half of the warden’s key' },
  halfB:    { name: 'Half-key B',    glyph: '¬',  use: 'The other half, hidden low' },
  wholekey: { name: 'Warden key',    glyph: '⚷',  use: 'Both halves, joined. It wants the door.' },
};
export const INVENTORY_SLOTS = 8;

// Hotspots: level low buries at sand>=1, high needs sand>=1 or the stool.
export const HOTSPOTS = [
  { id: 'rug',       label: 'Woven rug',        x: 120,  y: 540, w: 190, h: 52, level: 'low' },
  { id: 'plant',     label: 'Glass fern',       x: 64,   y: 452, w: 84,  h: 120, level: 'low' },
  { id: 'grate',     label: 'Floor grate',      x: 356,  y: 556, w: 110, h: 40, level: 'low' },
  { id: 'barrel',    label: 'Oil barrel',       x: 486,  y: 470, w: 86,  h: 110, level: 'low' },
  { id: 'toolbox',   label: 'Toolbox',          x: 600,  y: 516, w: 110, h: 62, level: 'low' },
  { id: 'desk',      label: 'Ledger desk',      x: 196,  y: 420, w: 210, h: 104, level: 'mid' },
  { id: 'books',     label: 'Bookcase',         x: 448,  y: 252, w: 150, h: 232, level: 'mid' },
  { id: 'poster',    label: 'Gauge poster',     x: 640,  y: 190, w: 190, h: 150, level: 'mid' },
  { id: 'safe',      label: 'Keypad safe · LOCK 1', x: 856, y: 392, w: 150, h: 150, level: 'mid' },
  { id: 'cabinet',   label: 'Dial cabinet · LOCK 2', x: 856, y: 176, w: 150, h: 150, level: 'high' },
  { id: 'door',      label: 'Hour door · LOCK 3', x: 1052, y: 216, w: 158, h: 388, level: 'mid' },
  { id: 'stool',     label: 'Stool',            x: 742,  y: 520, w: 76,  h: 60, level: 'low' },
  { id: 'lamp',      label: 'Hanging lamp',     x: 560,  y: 104, w: 70,  h: 96, level: 'high' },
  { id: 'window',    label: 'Arched window',    x: 92,   y: 150, w: 196, h: 230, level: 'mid' },
  { id: 'shelf',     label: 'High shelf',       x: 330,  y: 168, w: 150, h: 54, level: 'high' },
  { id: 'map',       label: 'Dune map',         x: 1046, y: 120, w: 164, h: 76, level: 'high' },
  { id: 'kettle',    label: 'Kettle',           x: 742,  y: 452, w: 70,  h: 56, level: 'mid' },
  { id: 'chutes',    label: 'Sand chutes',      x: 330,  y: 96,  w: 620, h: 58, level: 'high' },
];

export const ACHIEVEMENTS = [
  'Looted low before Lock 1', 'Dug a buried clue back', 'Keypad first try',
  'Dial first try', 'Beat Mara Vane (6:12)', 'No hints', 'No wrong codes',
  'Escaped with sand to spare', 'Found both glass seeds',
];

export const ENDINGS = [
  'Dry boots — out before the second chute',
  'Knee-deep — out with sand in every pocket',
  'The room keeps you — Pell adds a line to the ledger',
];
