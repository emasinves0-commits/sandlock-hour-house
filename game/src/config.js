// SANDLOCK configuration: every tunable number of the hour-house in one place,
// so the room, the clock and the rival all read from the same ledger.
export const ROOM = {
  width: 1280,
  height: 720,
  floorY: 612,          // where the sand surface starts before any lock is opened
  sandRisePerLock: 74,  // pixels the floor climbs each time a chute tips
  chuteSeconds: 2.4,    // how long a sand pour takes to settle
  slowChuteAt: 150,     // seconds left when the ceiling chute starts its slow pour
};

export const CLOCK = {
  totalSeconds: 8 * 60,       // Warden Pell gives you eight minutes
  rivalSeconds: 6 * 60 + 12,  // Mara Vane escaped in 6:12; beat her ghost
  hintStallSeconds: 45,       // a hint is offered only after the room stalls
};

export const LOCKS = [
  {
    id: 'safe',
    plate: 'LOCK 1 · KEYPAD SAFE',
    blurb: 'The gauge poster above it is not decoration.',
  },
  {
    id: 'dial',
    plate: 'LOCK 2 · SYMBOL DIAL CABINET',
    blurb: 'Too high to reach — until the sand lifts you.',
  },
  {
    id: 'door',
    plate: 'LOCK 3 · CRANK DOOR',
    blurb: 'Two half-keys, one oil can, and the weathervane order.',
  },
];

export const SYMBOLS = ['sun', 'wave', 'key', 'moon', 'star', 'shell'];
export const SYMBOL_GLYPHS = { sun: '☀', wave: '≈', key: '⚷', moon: '☾', star: '★', shell: '◍' };

export const ITEMS = {
  brassHalf:   { name: 'Brass half-key',  glyph: '🗝', note: 'Warm from the safe. Teeth on one side only.' },
  ironHalf:    { name: 'Iron half-key',   glyph: '🔑', note: 'Cold from the cabinet. It wants its other half.' },
  joinedKey:   { name: 'Joined key',      glyph: '🗝', note: 'Brass and iron, clicked into one true key.' },
  oilCan:      { name: 'Oil can',         glyph: '🛢', note: 'For a crank that has not turned in years.' },
  crankHandle: { name: 'Crank handle',    glyph: '⚙', note: 'Heavy. The door socket is shaped exactly like this.' },
  lens:        { name: 'Gauge lens',      glyph: '🔍', note: 'Makes small numbers honest.' },
  note:        { name: 'Pell\u2019s note', glyph: '✉', note: '\u201cThe sand is the ladder. Mind what it buries.\u201d' },
  shell:       { name: 'Clock shell',     glyph: '🐚', note: 'It ticks when held to the ear. A keepsake.' },
};

export const INVENTORY_SLOTS = 8;

export const ACHIEVEMENTS = [
  ['first-pour', 'First Pour', 'Open the keypad safe and tip the first chute.'],
  ['plain-sight', 'Plain Sight', 'Read the gauge poster before touching the keypad.'],
  ['lifted', 'Lifted', 'Stand on risen sand to reach the dial cabinet.'],
  ['dial-true', 'Dial True', 'Set the three symbols in the mural order.'],
  ['joined', 'Joined', 'Click the two half-keys into one.'],
  ['oiled', 'Well Oiled', 'Oil the crank before you turn it.'],
  ['vane-order', 'Vane Order', 'Turn the crank in the weathervane sequence.'],
  ['beat-mara', 'Beat Mara', 'Escape faster than Mara Vane\u2019s 6:12.'],
  ['keepsake', 'Keepsake', 'Take the clock shell out with you.'],
];

export const ENDINGS = {
  swift: 'SWIFT ENDING — You step into daylight with sand still pouring behind you. Mara Vane, watching from the dune, applauds once, annoyed.',
  buried: 'BURIED ENDING — The last chute tips as the door gives. You crawl out under a dune of your own making, key still in hand.',
  warden: 'WARDEN ENDING — The clock runs out, but Pell finds every lock open and the room solved. \u201cClose enough,\u201d he says, and turns the key himself.',
};

export const PALETTE = {
  wallTop: '#2b2118',
  wallBottom: '#4a3826',
  timber: '#6b4a2a',
  timberDark: '#4c3319',
  brass: '#c9973f',
  brassLight: '#e8c476',
  sand: '#d9b878',
  sandDark: '#b8934f',
  ink: '#f3e7cf',
  dim: '#b8a888',
  danger: '#e0654a',
  good: '#8fce6e',
};
