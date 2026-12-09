# Architecture

Blue Strait is split so the rules run without a browser and the renderer never writes game state.

| Layer | Files | Role |
|---|---|---|
| Simulation (pure) | `src/game/config.js`, `aircraft.js`, `ai.js`, `missions.js`, `terrain.js`, `model.js` | Seeded, deterministic. `stepGame(state, input, dt)` returns `{ state, events }`. No three.js or DOM. All tunables live in `CFG`. |
| Loop | `src/game/useGame.js`, `publish.js` | React hook: reads input, steps the model (long frames are sliced into 0.05 s steps), renders, and publishes a throttled snapshot (66 ms) to React. |
| Rendering | `src/game/world.js` | three.js scene: sky, displaced terrain sharing `terrainHeight(x, z)` with the sea depth texture, instanced clouds, procedural aircraft meshes, tracers, missiles, HDR + bloom + ACES. |
| Symbology | `src/game/overlay.js` | 2D canvas: pitch ladder, heading tape, target boxes, lock diamond, lead ring, radar, warnings, cockpit frame. |
| Audio | `src/game/audio.js` | WebAudio synthesis driven by simulation events; inert without `AudioContext`. |
| UI | `src/App.jsx`, `src/ui/*`, `src/styles.css` | Title/hangar, HUD, results. |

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

## Planned

Pickups, more maps, downloaded models, gamepad input. See `docs/superpowers/specs/2026-11-29-air-combat-replacement-design.md`.
