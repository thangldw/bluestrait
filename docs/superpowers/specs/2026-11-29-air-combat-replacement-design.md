# Air combat replacement — design

Date: 2026-11-29
Status: approved by the owner on 2026-11-30; implemented and released
Replaces: the three-lane runner specified in `2026-08-19-neon-glider-ux-redesign.md`

## Intent

Replace the current three-lane Neon Glider with a 3D arcade air-combat game: the player flies a modern
fighter over an island strait and shoots down waves of AI fighters.

Why: the owner wanted graphics and gameplay at least on par with a reference flying game, and judged the
lane runner too limited. Seven throwaway prototypes were tried on 2026-11-29 (neon city, anime city,
painted forest, storm canyon, vertical shooter, cockpit dogfight, chase-view dogfight). The owner rejected
the first six for look, monotony or difficulty and accepted the last one ("seems easier now"). This document
turns that accepted prototype into the real game.

The prototype is a single HTML file on three.js r128 with no tests. It is the behavioural reference, not
code to merge.

## Goals

- Free 3D flight with mouse steering; the nose follows the cursor.
- Chase camera by default; `V` toggles a cockpit view.
- Four selectable aircraft modelled on the F-35, J-35, Su-57 and KF-21, each with its own agility, gun rate
  and armour.
- Waves of AI fighters that pursue, break off and evade, with at most one attacking at a time in early waves.
- Guns that fire on their own when a target is under the cross, a gentle aim pull, and lock-on missiles.
- A readable picture: dark hostile airframes with a red rim, cyan player rim, magenta enemy tracers, and
  symbology with a dark edge so it reads against bright sky.
- A modern interface: glass panels, hangar cards with aircraft silhouettes and stat bars, wave progress.
- Playable with mouse and keyboard on desktop.

## Non-goals (this release)

- Multiplayer or any server. The owner chose "versus AI only".
- Touch and phone layouts. The owner said these are not needed for the first release.
- Bosses, pickups, a shop, multiple maps, ground targets. Listed under "Later".
- Realistic flight physics: no stall, no energy management, no fuel.
- Photographic realism.

## Anti-goals

- The game must not be hard to pick up. The owner called the first cockpit build "too hard to play"; the
  assists listed under Gameplay are requirements, not polish.
- No colour scheme where shots, enemies or symbology are hard to see. The owner called an earlier scheme
  "very hard to look at".
- No flat, featureless world. "Flying through forest is boring" was about a uniform obstacle field; the map
  needs landmarks and relief.

## Constraints (verified in the repository on 2026-11-29)

- Stack: React 19, three 0.187, Vite 8, plain JavaScript modules. Tests run with `node --test tests/*.test.mjs`,
  and `npm test` builds first.
- The production page ships a strict Content-Security-Policy as a meta tag (`vite.config.mjs`):
  `script-src 'self'`, `style-src 'self'`, `font-src 'self'`, `connect-src 'self'`. So no CDN scripts, no
  Google Fonts, no inline `<style>` or `style=""` in markup. React setting `element.style` at runtime is
  already used (`GameHud.jsx`) and is allowed.
- Fonts are self-hosted through `@fontsource` (Barlow Condensed, Noto Sans). The prototype's Sora font is not
  available; use the existing two.
- Deploy is `gh-pages -d dist/client` to `thangldw.github.io/neon-glider`; `scripts/prepare-sites-build.mjs`
  and `worker/index.js` build a second hosting target and have their own test.
- The current game separates a pure model (`stepGame(state, dt)` returning `{ state, events }`), a renderer
  (`createNeonWorld(canvas)`), a React hook that runs the loop and throttles what reaches React
  (`publish.js`), and React HUD and overlays.
- Owner's working rules: smallest coherent change, reuse existing structure, no new dependencies without
  approval, comments only for non-obvious logic.

## Approaches

1. **Port the prototype into the existing model / renderer / hook split (chosen).** Rewrite `model.js` as a
   pure air-combat simulation, replace `neonWorld.js` with a new renderer, keep the hook, storage, publish
   throttle, build and deploy. Costs the most rewriting of game code, but keeps the simulation testable
   without a browser and keeps every piece of project plumbing that already works.
2. **Ship the prototype file as the game.** Fastest, but it loads three.js from a CDN and uses inline styles
   and Google Fonts, all of which the CSP forbids; it has no tests and mixes simulation with drawing. It
   would have to be taken apart anyway.
3. **Move to a game engine or a scene authored in an external tool.** Could lift visual quality, but adds
   dependencies and a new asset pipeline for a game whose rules fit in a few hundred lines. Rejected for now.

The owner left the "how" to the builder; approach 1 is the builder's call.

## Decided by the owner

- Replace the current game entirely; do not keep the lane runner as a mode.
- Versus AI only.
- The name may change if needed.
- Aircraft references: F-35, J-35, Su-57, KF-21.
- Accepted feel: the easier chase-view build.
- Display name: **Blue Strait**, chosen over five alternatives. One web search on 2026-11-30 found no game
  of that name; that is not a trademark check.
- Downloaded free-licence aircraft models are approved for a follow-up; each file's licence is checked and
  recorded in `NOTICE` before it is added.
- Phone support is not required for the first release.

## Builder's calls (correct any of these)

- **Repository name and URL stay `neon-glider`.** Renaming the repository changes the live URL and is an
  account-level change; it is not part of this work.
- Chase view is the default; the cockpit is the alternative.
- The first release uses procedural meshes built from each type's plan view, as in the prototype, so it does
  not wait on finding models; the renderer loads aircraft through one function so models can replace them.
- Storage keys change prefix so old best-score data is ignored rather than misread.

## Design

### Modules

| File | Role |
|---|---|
| `src/game/model.js` | Pure simulation: `createGameState(seed, aircraftId)`, `stepGame(state, input, dt)` returning `{ state, events }`. No three.js, no DOM. |
| `src/game/aircraft.js` | Data for the four types: plan-view outlines, stats, display names. Shared by renderer and hangar UI. |
| `src/game/ai.js` | Enemy steering: attack, flank, break, evade. Pure functions over plain vectors. |
| `src/game/world.js` | Renderer (replaces `neonWorld.js`): sky, sea and terrain, clouds, aircraft meshes, tracers, missiles, sparks, post-processing. `createWorld(canvas)` with `resize`, `render(state, view)`, `dispose`. |
| `src/game/overlay.js` | 2D canvas symbology: pitch ladder, heading tape, target boxes, lock diamond, lead ring, off-screen arrows, radar scope, cockpit frame. |
| `src/game/audio.js` | Extended: guns, lock tone, missile, hits, explosion, and layered music driven by an intensity value. |
| `src/game/useGame.js` | Loop hook (renamed from `useNeonGame.js`); gathers input, steps the model, renders, publishes to React. |
| `src/ui/*` | Hangar and title, HUD chips, results. |

The model owns positions as plain numbers and arrays so tests need no three.js. The renderer reads state and
never writes it.

### Gameplay (numbers are the accepted prototype's; all live in one config object)

- **Flight**: forward speed 88 + 8 × agility, afterburner 145 + 12 × agility on `Shift`. Yaw rate
  1.5 × agility rad/s, pitch rate 1.25 × agility rad/s, pitch limited to ±1.15 rad. Cursor offset from screen
  centre sets turn rate, with a 6% dead zone.
- **Bounds**: altitude 70 to 520; near either limit the nose is eased back rather than stopped. Beyond radius
  1500 the aircraft is steered back toward the centre.
- **Guns**: 13 shots/s × gun-rate stat, speed 620, range 520, damage 8. They fire when the trigger is held or
  when a target is within 0.14 rad of the nose and in range. Shots lead the target when it is inside that
  cone.
- **Aim pull**: when the current target is within 0.32 rad in both axes, a turn toward it of up to 0.65 of
  full deflection is added to the player's input.
- **Missiles**: 4 carried, one reloads every 5 s. Lock needs the target within 0.26 rad and 900 units for
  0.5 s. Speed 260, turn 2.6 rad/s, damage 80.
- **Player**: hull from the aircraft (85 to 130). No damage for 4 s starts repair at 8/s. Ramming costs 28.
- **Enemies**: regular 36 hull, speed 78, turn 0.7 rad/s; ace 75 hull, speed 96, turn 0.95 rad/s. Shots do
  2.5, speed 400, fired in bursts of five when aim error is under 0.09 rad inside 400 units.
- **AI**: one attacker at a time; the rest fly to flanking points around the player. An attacker inside 75
  units breaks away for 1.5 to 2.5 s. An enemy with the player on its tail starts weaving.
- **Waves**: wave n has min(10, n + 1) enemies, with floor((n − 1) / 2) aces. Clearing a wave repairs 30 hull,
  refills missiles and starts the next after 2.6 s.
- **Scoring**: 100 per kill, 250 per ace, +25 for a gun kill, multiplied by 1 + 0.25 per kill in the current
  streak; a streak ends after 6 s without a kill or on taking damage.
- **Aircraft stats** (agility / gun rate / hull): F-35 1.0 / 1.0 / 100, J-35 1.05 / 1.25 / 85,
  Su-57 1.28 / 1.0 / 95, KF-21 0.95 / 0.95 / 130.

### World and rendering

- Daylight sky with a sun and thin high cloud; cumulus billboards to fly around and through.
- Sea with depth tint, sky reflection, sun path and surf at the shore.
- **Islands get real height.** The prototype paints them flat on the sea plane, which looks wrong at low
  altitude. The real build uses a displaced terrain mesh from the same height function, with beaches, forest
  and shaded hills, so the same function serves drawing and (later) collision.
- Aircraft: lit meshes with canopy, canted fins and engine glow; hostile airframes dark with a red rim.
- Tracers with a glowing head, missile trails, spark bursts and flashes.
- Post-processing: HDR target, bloom, tone mapping, hit flash, vignette that tightens as hull drops.
- Reduced-motion setting removes camera shake and most camera roll.

### Interface

- Title sheet with the hangar: four cards with silhouette, role line and three stat bars; the last choice is
  remembered.
- In play: score, wave with progress and hostile count, kills; aircraft name with hull bar; missile pips.
- Symbology and warnings on the overlay canvas: "PULL UP", "BANDIT ON YOUR SIX", and an arc showing where
  incoming fire came from.
- Results sheet with score, kills and wave reached.
- All text in English for now, matching the current game.

### Testing

- Model tests (node, no browser): flight bounds, gun auto-fire cone, lock timing, missile homing reaching a
  target, damage and repair, wave composition, scoring and streaks, AI mode transitions, determinism for a
  given seed.
- Existing CSP, source-contract and hosting-worker tests stay and must pass; the lane-game model and world
  tests are replaced.
- A renderer smoke test in the style of the current `neon-world.test.mjs`.
- Manual check in a real browser for feel, frame rate and readability; this cannot be automated.

### Removal

`model.js`, `neonWorld.js`, the lane HUD and overlays, their tests, and lane-specific styles are replaced.
`storage.js`, `publish.js`, `input.js` helpers, build scripts, the worker and the CSP plugin stay.

## Later (not in this release)

Boss aircraft, pickups and upgrades between waves, ground and sea targets, more maps and weather, downloaded
aircraft models, a rail-shooter easy mode, gamepad support.

## Left to the builder

File-level structure inside `world.js`, shader details, exact palette values, test names, and the order of
implementation steps (to be set in the plan).
