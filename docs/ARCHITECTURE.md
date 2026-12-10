# Architecture

Blue Strait is split so the rules run without a browser and the renderer never writes game state.

| Layer | Files | Role |
|---|---|---|
| Simulation (pure) | `src/game/config.js`, `aircraft.js`, `ai.js`, `missions.js`, `terrain.js`, `model.js`, `progress.js`, `liveries.js`, `wingman.js`, `story.js`, `daily.js` | Seeded, deterministic. `stepGame(state, input, dt)` returns `{ state, events }`. No three.js or DOM. All tunables live in `CFG`. |
| Loop | `src/game/useGame.js`, `publish.js` | React hook: reads mouse, keyboard, touch stick and gamepad (`readPad`); steps the model (long frames sliced into 0.05 s steps) unless paused; renders; publishes a throttled snapshot (66 ms) to React. Auto-pauses on blur / hidden tab. |
| Rendering | `src/game/world.js` | three.js scene: sky, displaced terrain sharing `terrainHeight(x, z)` with the sea depth texture, instanced clouds, procedural aircraft meshes, tracers, missiles, HDR + bloom + ACES. |
| Symbology | `src/game/overlay.js` | 2D canvas: pitch ladder, heading tape, target boxes, pickup markers, lock diamond, lead ring, radar, warnings, cockpit frame. |
| Audio | `src/game/audio.js` | WebAudio synthesis driven by simulation events; inert without `AudioContext`. |
| UI | `src/App.jsx`, `src/ui/*`, `src/styles.css` | Title (missions with stars, hangar), HUD (touch buttons, flagship bar, overdrive), pause menu, results. Persistence keys: `strait-campaign`, `strait-stars`, `strait-pilot` (`{ xp, medals }`), `strait-livery`, `strait-story`, `strait-quiz`, `strait-daily`, `strait-best`, `strait-aircraft`, `strait-sound`, `strait-reduced-motion`. |

## Constraints

- The build injects a strict CSP (`vite.config.mjs`): no CDN scripts, no Google Fonts, no inline `<style>` or `style=""` in markup. Fonts are self-hosted via `@fontsource`.
- Vite uses `base: "./"`, so the build does not depend on the repository name.
- `scripts/prepare-sites-build.mjs` and `worker/index.js` produce the second hosting target (`.openai/hosting.json`).

## Tests

`npm test` builds, then runs `node --test tests/*.test.mjs`: simulation rules (`game-model`), renderer smoke (`world`), CSP and source contracts, markup, robustness, hosting worker.

## Adding an aircraft

Add an entry to `AIRCRAFT` in `src/game/aircraft.js` (stats `agility`, `guns`, `hull`, plan-view outlines). The hangar card, silhouette and mesh are generated from it. To use a downloaded model instead, replace `buildAircraftGroup` in `world.js` and record the licence in `NOTICE`.

## Missions

`startRun(state, aircraftId, mission)` with `mission >= 0` plays `MISSIONS[mission]`: each wave lists `air`, `aces`, `ships` and `boss` counts (total ≤ `CFG.maxEnemies`). Ships are enemy slots with `ground: true`, placed on water via `terrainHeight`, stepped by `stepShip` (slow course, flak bursts inside `CFG.flakRange`). Clearing the last wave sets `phase = "won"`. `mission = -1` is Survival.

Winning stores `state.stars = starsFor(hull, maxHull)` (≥70 % → 3, ≥35 % → 2, else 1). `abortRun(state)` resets to the title flyover (pause menu "Quit").

## Pickups

`dropPickup` runs on a kill during play: aces, ships, the flagship and every `CFG.pickupEvery`-th kill drop one into `state.pickups` (pool of `CFG.maxPickups`). The kind is chosen by need: hull < 60 % → `repair`, fewer than 2 missiles → `missiles`, else `overdrive` (gun damage × `CFG.overdriveDamage` for `CFG.overdriveTime`). Pickups sink slowly, expire after `CFG.pickupLife` and are taken within `CFG.pickupRadius`, emitting a `pickup` event.

## Progression

`progress.js` folds simulation events into per-run stats (`foldEvents`, which also returns streak callouts), tests `MEDALS` against them (`earnedMedals`), and maps XP to `RANKS` (`rankFor`). `App.jsx` awards medals as soon as they are earned and banks `xpForScore(score)` once per finished run. Kill events carry `byMissile` and the awarded `score`, which the loop also uses for floating score popups.

## Wingman and liveries

`wingman.js` maps an event batch to one radio line (`won`/`over` first, then wave, ace, clear, pickup, low hull, streak); the loop rate-limits lines to one per 3.5 s except the final one, and `GameHud` shows it with the `Pip` SVG (`src/ui/Pip.jsx`). `liveries.js` lists paint schemes with the rank that unlocks them; `world.setLivery(livery)` recolours the player meshes (sRGB colours; `null` restores each aircraft's own grey).

## Story films

`story.js` holds one chapter per campaign mission (scenes with `time`, `place`, `title`, `body`, `view` of `map`/`sky`/`sea` and an optional chart `mark`); `filmFor(mission)` adds the opening disclaimer to the first film. Each chapter also has a two-question `quiz` (`quizFor`); `StoryFilm` shows it after the last scene and reports `{ correct, total }` to `App.endFilm`, which keeps the best score per chapter in `strait-quiz`, grants `QUIZ_XP` only for improvements, and awards the `historian` medal when every chapter is perfect. `src/ui/StoryFilm.jsx` renders the film as a modal over the live title flyover; `main.film-on` sepia-grades the 3D canvas and hides the HUD. `App.begin()` shows the film before a campaign mission when films are on, then starts the run. Sources for the history are listed in the README.

## Daily Sortie

`daily.js` picks the day's modifier from the Tokyo date (`modifierFor`), seeds the run (`seedFor`) so every player meets the same opening, and folds a finished run into `{ day, best, streak, last }` (`recordDaily`). `startRun(state, aircraftId, -1, mod)` stores `state.mod`; the model applies it in `spawnWave` (aces, flak ships, swarm), `dropPickup` (rain) and gun/enemy damage (glass). Campaign missions ignore modifiers.

## Planned

More maps, downloaded aircraft models. Original design: `docs/superpowers/specs/2026-11-29-air-combat-replacement-design.md`.
