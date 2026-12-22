# SANDLOCK — every lock you open tips a sand chute into the room, burying low clues and lifting you to high ones: 3 locks, 18 hotspots, 8 inventory slots, 13,824 seeded rooms proven escapable, 3 endings

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/emasinves0-commits/sandlock-hour-house/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/emasinves0-commits/sandlock-hour-house/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

Warden Pell locks you in the hour-house for eight minutes. The room is one
frame, and its floor is sand: every lock you open tips a chute into the room.
The rising sand buries the low clues — the rug, the loose floorboard — and
lifts you to the high ones. The sand is both the clock and the ladder.

## The three locks

1. **Keypad safe** — the gauge poster above it is not decoration: three
   pressure readings, read top to bottom, are the code, hidden in plain
   sight. Inside: a brass half-key. Opening it tips the first chute.
2. **Symbol dial cabinet** — mounted too high to reach until the risen sand
   lifts you. The mural strip shows the three-symbol order, left to right.
   Inside: an iron half-key and a crank handle. The second chute tips.
3. **Crank door** — join the two half-keys into one true key, oil the crank,
   fit the handle, and turn in the weathervane carving's compass order
   (keys **N · E · S · W**). The third chute tips as daylight comes in.

## Playing

- Click the 18 hotspots: poster, safe, desk, rug, floorboard, mural,
  cabinet, shelf, carving, door, three chutes, window, hour clock, portrait,
  crate, lamp.
- Click an inventory item, then click where it belongs. Click one half-key,
  then the other, to join them.
- Hints are stall-only: the room points at the next honest step only after
  45 quiet seconds.
- Beat Mara Vane's ghost: she escaped in 6:12 of your 8:00. Nine
  achievements and three endings (swift, buried, warden) grade the run.
- Press **R** for a new seeded room. Each seed fixes the code, dial order
  and vane order, with every clue placed in the room; a solver verifies the
  chain, and the HUD shows how many of 2,000 seeded rooms prove escapable.

## Running

Static files, no build step, no network: open `game/index.html` in a desktop
browser, or serve the folder with any static server. Sound is synthesized
with WebAudio; there are no audio or image assets.

Hand-in program: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` out and writes `dossier.json` with the vendored kit library.
