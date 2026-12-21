# SANDLOCK — every lock you open tips a sand chute into the room, burying low clues and lifting you to high ones: 3 locks, 18 hotspots, 8 tools, 13,824 seeded rooms proven escapable, 3 endings

[![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/emasinves0-commits/sandlock-hour-house/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/emasinves0-commits/sandlock-hour-house/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

Warden Pell locks you, the glassblower's apprentice, in the Hour House of
Sefra Dunes. His rule is painted on the wall in plain sight: **loot low,
then climb** — because every lock you open tips another sand chute into the
one room. The sand buries the low clues (rug, grate, barrel, toolbox) and
lifts you to the high ones (dial cabinet, high shelf). Solve in the wrong
order and you dig your own mistakes back out with the brass scoop, three
digs to a grate, while Pell's slow chute and the 8:00 ledger clock run.
Mara Vane escaped in 6:12. Her name is scratched by the door.

## The three locks

1. **Keypad safe** — four chute gauges in plain sight, read in the poster’s
   red-mark order. Opens onto the iron key and the missing dial ring.
2. **Symbol dial cabinet** — high, reachable only once sand mark 1 lifts
   you (or drag the stool). Bookcase gives two symbols, poster the third.
   Holds the door crank and half-key A.
3. **Hour door** — join half-key B (low, under the grate), oil the crank
   (barrel, by then buried), and turn it the way the weathervane points.

## Numbers

- 18 hotspots, 11 items in an 8-slot inventory, 9 achievements, 3 endings
- 13,824 seeded rooms (12 layouts × 48 gauge codes × 24 dial orders),
  every one walked by the solver in `game/src/world.js` under the sand
  rules — no seed can soft-lock, because anything buried can be dug back
- Score ledger: time, glass marks, digs, wrong codes, hints; hint unlocks
  only after the room stalls for 45 seconds

## Play

Serve `game/` with any static HTTP server and open `index.html` — no
network, no build step. Click hotspots to search, A/D or arrows to walk,
1–8 to select inventory, H for a stall-only hint, R for a new seeded room.
`?seed=N` deals a specific room; `?shot=1..4` renders the screenshot states.

## Structure

- `game/src/config.js` — world, items, hotspots, content volume
- `game/src/world.js` — seeded room generation + escapability solver
- `game/src/puzzles.js` — objectives, hints, scoring, achievements
- `game/src/render.js` — the one room, HUD, inventory, lock panels
- `game/src/audio.js` — WebAudio clicks, sand hiss, lock clunks
- `game/src/main.js` — state, input, the sand economy
- `main.ts` — hands `game/` + `screenshots/` to `/output` with the dossier

MIT licensed. Original idea, art, sounds and names.
