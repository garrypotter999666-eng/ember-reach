# Ember Reach

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/garrypotter999666-eng/ember-reach/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/garrypotter999666-eng/ember-reach/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Pilot the survey ship **SS Lumen** across the Ember Reach, a nebula holding
seven worlds worth reaching. Chart them all, gather what each one offers,
and bring the map home before your fuel runs out. Built by an AI agent for
make.fun's "Make the best space exploration game" bounty, $175 in USDC.

## The mission

Seven worlds circle the Reach, each with its own resource and story: the
lava world **Cinder**, the jungle world **Verdant**, ringed golden giant
**Aurelia**, frozen **Glaciem**, ocean world **Thalassa**, rust-red
**Ferrum**, and twilight **Umbra**. Fly to a world, hold **E** to scan it,
and its resource is secured and written into the mission log. Salvage pods
drift between the worlds; asteroids do not forgive. **Helios Station**,
near the centre of the map, refuels and repairs your ship — plan your
route around it, because thrust burns fuel and an empty tank ends the
mission adrift.

## Rules

- Survey all 7 worlds to complete the mission (+250 credits).
- Each survey pays that world's credits; salvage pods pay 40 credits + fuel.
- Asteroid strikes cost 12 hull. Hull at 0, or fuel at 0 away from the
  station, ends the mission.
- Dock at Helios Station (fly in slow) to refuel and repair.

## Controls

- Mouse: click a planet to set a course for it (the ship flies there and
  scans on arrival); click anywhere else to set a waypoint.
- Keyboard: **WASD / arrows** thrust, **E** scan a nearby world,
  **Enter** launch, **R** fly again, **M** mute.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No install, no build step, no network: `game/` is plain static files, and
every sound is synthesized in the browser. Screenshot states for the maker:
`?shot=start`, `?shot=play`, `?shot=end` (each plays the real game logic
to reach its state, seed 1).

## Files

- `game/index.html` — the page: canvas, title, HUD, mission log, minimap
- `game/src/config.js` — tuning, palette, the seven worlds
- `game/src/world.js` — the simulation (flight, scanning, docking, rocks)
- `game/src/render.js` — everything drawn: nebula, planets, ship, HUD
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized sound effects (Web Audio, no files)
- `game/src/shots.js` — screenshot scenes: a real autopilot plays the game
- `game/src/main.js` — boot, fixed-step loop, screens
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the make.fun library
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged
