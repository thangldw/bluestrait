# Blue Strait Air Combat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the three-lane runner with Blue Strait, a 3D arcade air-combat game against waves of AI fighters.

**Architecture:** A pure, seeded simulation (`model.js`, `ai.js`) is stepped by a React hook and drawn by a three.js renderer (`world.js`) plus a 2D symbology canvas (`overlay.js`). React only renders menus and HUD chips, fed by a throttled snapshot. Build, CSP, storage and hosting code are kept.

**Tech Stack:** React 19, three 0.187, Vite 8, `node --test`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-air-combat-replacement-design.md`. The accepted prototype is the behavioural reference for anything the spec leaves to the builder.

## Global Constraints

- No new dependencies. Fonts: Barlow Condensed and Noto Sans from `@fontsource`.
- CSP stays as is: no CDN, no inline `<style>`, no `style=""` in markup. React `style={{…}}` is allowed.
- Simulation code imports neither three.js nor the DOM.
- Every tunable number lives in `src/game/config.js` with the spec's values.
- Display name "Blue Strait"; repository name and URL unchanged. English UI text.
- Storage keys use the `strait-` prefix.
- Desktop mouse and keyboard only; no touch layout.
- Reduced motion removes camera shake and most camera roll.

## Review Focus

- A very long frame (tab in background): `stepGame` with a large `dt` must not tunnel shots through targets or throw; the hook clamps `dt` to 0.05 s.
- Pointer outside the window or no pointer yet: steering input must stay within [-1, 1].
- Missile whose target dies in flight: it flies on and expires, never retargets the player, never throws.
- Firing a missile with no lock or no missiles: nothing launches; a `noLock` event is emitted.
- Starting a new run from the results screen: all pools, wave and score reset; the chosen aircraft's stats apply.

---

### Task 1: Simulation

**Files:** Create `src/game/config.js`, `src/game/aircraft.js`, `src/game/ai.js`; replace `src/game/model.js`; replace `tests/game-model.test.mjs`.

**Interfaces (produces):**
- `config.js`: `export const CFG` (flight, guns, missiles, enemies, waves, scoring; spec values).
- `aircraft.js`: `export const AIRCRAFT` — four entries `{ id, name, role, stats: { agility, guns, hull }, body, wing, stab, fin, finX, cant, nozzles, hump, color }`; `mirrorOutline(points)`, `fullOutline(points)`, `silhouettePath(aircraft)` returning an SVG path string.
- `ai.js`: `steerToward(f, d, rate, dt)` mutating unit vector `f`, returning lateral turn in [-1, 1]; `updateEnemy(state, enemy, dt, rng)` setting `enemy.mode` to `"attack" | "flank" | "break" | "evade"` and its desired direction.
- `model.js`: `createGameState(seed, aircraftId = 0)`; `startRun(state, aircraftId)`; `stepGame(state, input, dt)` → `{ state, events }` (state is mutated and returned); `input = { ix, iy, fire, boost, missile }`; `hostileCount(state)`. Phases: `"title" | "playing" | "over"`. Events are objects with a `type`: `gun, hit, kill, hurt, lockTick, locked, missile, noLock, missileEnd, wave, clear, over`, carrying `x, y, z` where a position matters.

- [ ] Write failing tests: flight stays inside altitude 70–520 under full-down input; guns auto-fire only with a target inside 0.14 rad and 520 units; lock completes after 0.5 s and not before; a missile fired at a lock reaches and damages its target; missile with no lock emits `noLock`; a missile whose target dies expires without throwing; hull repairs at 8/s after 4 s; wave n has `min(10, n + 1)` enemies and `floor((n - 1) / 2)` aces; a kill scores 100 (250 ace, +25 by guns) times the streak multiplier; at most one enemy is in `attack`; equal seeds give equal states after 600 steps; a 1 s `dt` step does not throw; `startRun` after `over` resets score, wave and pools and applies aircraft stats.
- [ ] Run `node --test tests/game-model.test.mjs`; expect failures for missing exports.
- [ ] Implement the four modules.
- [ ] Run the test file; expect all passing.

### Task 2: Renderer and symbology

**Files:** Create `src/game/world.js`, `src/game/overlay.js`; delete `src/game/neonWorld.js`; replace `tests/neon-world.test.mjs` with `tests/world.test.mjs`.

**Interfaces:**
- Consumes: state shape from Task 1, `AIRCRAFT`, `CFG`.
- Produces: `world.js` — `terrainHeight(x, z)` (pure; sea level 0, peaks below 60 so the 70 floor clears them), `buildAircraftGroup(aircraft, { hostile })` returning a `THREE.Group` named `aircraft-<id>`, `createWorld(canvas)` → `{ resize(w, h, dpr), render(state, events, view, dt), project(x, y, z), setReducedMotion(flag), dispose() }` with `view = { chase }`; `project` returns `{ x, y, on, cx, cy }` in CSS pixels.
- `overlay.js` — `drawOverlay(ctx, { width, height, dpr }, state, view, project, pointer)`.

- [ ] Write failing tests: `terrainHeight` is deterministic, never above 60, and returns 0 or less over open sea for at least half of 400 sampled points; `buildAircraftGroup` gives a named group with at least 6 children for each of the four aircraft, and hostile groups differ in hull colour from friendly ones.
- [ ] Run; expect failures.
- [ ] Implement `world.js` (sky, sea, displaced terrain mesh sharing the height function with the shader, cumulus billboards, aircraft meshes, tracers, missiles, sparks, flashes, HDR target, bloom, tone map, hit flash, vignette) and `overlay.js` (pitch ladder, heading tape, speed and height boxes, target boxes, lock diamond, lead ring, off-screen arrows, warnings, damage arc, radar scope, cockpit frame when `view.chase` is false).
- [ ] Run; expect passing.

### Task 3: Audio

**Files:** Replace `src/game/audio.js`.

**Interfaces (produces):** `createFlightAudio()` → `{ unlock(), setEnabled(flag), setIntensity(0..1), play(type, detail), dispose() }`; `play` accepts every event type from Task 1 and ignores unknown ones.

- [ ] Add to `tests/robustness.test.mjs`: `createFlightAudio()` in node (no `AudioContext`) returns an object whose methods do not throw.
- [ ] Run; expect failure. Implement. Run; expect passing.

### Task 4: Loop hook and input

**Files:** Create `src/game/useGame.js`; delete `src/game/useNeonGame.js`; modify `src/game/publish.js`, `src/input.js`; update `tests/robustness.test.mjs`.

**Interfaces (produces):**
- `publish.js`: `snapshot(state)` → `{ phase, score, wave, waveSize, hostile, kills, hull, hullMax, missiles, aircraftId }`; `shouldPublish(prev, next, events, now, lastAt)` publishes at once on phase, wave, kills, missiles or hostile change, otherwise every 66 ms.
- `input.js`: keep `shouldIgnoreKey`; add `steerFromPointer(px, py, width, height)` → `{ ix, iy }` clamped to [-1, 1] with radius `0.42 × min(width, height)`.
- `useGame.js`: `useGame({ canvasRef, overlayRef, reducedMotion, soundEnabled })` → `{ hud, toast, start(aircraftId), view, toggleView }`.

- [ ] Write failing tests for `snapshot`, `shouldPublish` and `steerFromPointer` (including a pointer far outside the window).
- [ ] Run; expect failures. Implement. Run; expect passing.

### Task 5: Interface

**Files:** Replace `src/App.jsx`, `src/ui/GameHud.jsx`, `src/ui/GameOverlays.jsx`, `src/styles.css`; modify `index.html` (title, description, theme colour); replace `tests/ui-markup.test.mjs` and `tests/neon-source-contract.test.mjs` (renamed `tests/source-contract.test.mjs`).

- [ ] Write failing tests: HUD has `aria-label="Score"`, `aria-label="Wave"`, a hull `role="progressbar"` and missile count; overlays contain `BLUE STRAIT`, the four aircraft names via `AIRCRAFT`, `Take off`, `Reduced motion`, `Sound`; `App.jsx` has one `className="game-canvas"` canvas and one `className="overlay-canvas"` canvas and handles the `v` key; `styles.css` defines `--accent`, `.reduced-motion` and `prefers-reduced-motion`; no source file mentions `neon` lanes, `gate` or `boost-button`.
- [ ] Run; expect failures. Implement. Run; expect passing.

### Task 6: Clean-up and whole-project check

**Files:** Delete leftover lane-game files and tests; update `README.md`, `package.json` (`name` stays, description if present), `NOTICE` if needed.

- [ ] Run `npm test` (builds first); expect every test passing, including CSP and hosting-worker tests.
- [ ] Run the built page in headless Chromium: no console errors on load, a run can be started, an enemy can be shot down by a scripted player, and `V` switches the view. Record what was and was not checked.
