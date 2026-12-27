# Architecture

Blue Strait is split so the rules run without a browser and the renderer never writes game state.

| Layer | Files | Role |
|---|---|---|
| Simulation (pure) | `src/game/config.js`, `aircraft.js`, `ai.js`, `combat.js`, `ally.js`, `training.js`, `challenge.js`, `missions.js`, `terrain.js`, `model.js`, `progress.js`, `liveries.js`, `wingman.js`, `story.js`, `daily.js` | Seeded, deterministic. `stepGame(state, input, dt)` returns `{ state, events }`. No three.js or DOM. All tunables live in `CFG`. |
| Loop | `src/game/useGame.js`, `publish.js` | React hook: reads mouse, keyboard, touch stick and gamepad (`readPad`); steps the model (long frames sliced into 0.05 s steps) unless paused; renders; publishes a throttled snapshot (66 ms) to React. Auto-pauses on blur / hidden tab. |
| Rendering | `src/game/world.js`, `airframe.js` | three.js scene: sky, displaced terrain (640² grid over 9.2 km) sharing `terrainHeight(x, z)` with the sea depth texture, per-theatre land and sea shading (one shader driven by `THEATRE_STYLE`: shore, grass or patchwork fields, woods, rock, snow, sea colours), instanced landmarks, instanced clouds, procedural aircraft (props or nozzles), ships and carriers, tracers, missiles and bombs, HDR + bloom + ACES. Aircraft use PBR materials lit by a PMREM environment map of the sky; land gets bump-mapped detail normals, drifting cloud shadows and height fog with sun in-scatter (`fogged`); the sea reflects the sky (`skyCol`) and shows whitecaps. Shot-down aircraft become wrecks (`startWreck`/`stepWrecks`) that fall, spin and burn until they hit the ground or sea; `world.takeCrashes()` feeds crash sounds and `world.snapshot()` returns a PNG for the pause menu photo. Lighting comes from a time of day (`TIMES`: day, dawn, dusk, night; `time` on a campaign or mission, `state.timeOfDay`) that sets the sun or moon direction and colour, haze, sky, ambient, the three.js lights, exposure and a re-captured environment map; night adds stars and, over the polar ice, an aurora. The title orbits the selected aircraft. The sea is a radial grid that follows the camera with a vertex swell (calm in shallows, flat far away); ships leave wakes; explosions add a shockwave ring; tracers burn longer at night. Clouds are drawn puff-major (Very low 2, Low 4, Medium/High 7, Ultra 12 puffs each) and flying through one whites out the view. Landmarks add runway markings, trees by theatre (hidden on Low), window lights at dusk and night, and sweeping searchlights over Hanoi and London. Aircraft carry hinged ailerons that follow roll rate. Damaged aircraft trail smoke that thickens and darkens with damage (`dmgSmoke`: from 25% enemy damage or 75% player hull). The final pass adds a radial speed blur at boost, a sun lens flare (halo and ghosts) when the sun is on screen, and era colour grading (WW2 warm film, Korea/Cold War cool steel, future neon). `setTitleShift(shift, lift, zoom)` moves the title showcase into the part of the screen the menu leaves open (`useGame` picks the values per tab and orientation). `airframe.js` builds every aircraft from its plan-view outline: aerofoil wings, a lofted body, canopy, stores, flaps, nozzles or props, and a paint shader with panel lines, camouflage and a lighter belly. Graphics quality (`setQuality`: min, low, medium, high, ultra or automatic; `strait-quality`, `strait-quality-auto`) sets the resolution cap, cloud density and shadow maps (High 1024, Ultra 2048) that follow the camera and fall on aircraft, ships, carriers and buildings (`shadowy`). Aircraft carry simplified national markings (`MARKING_OF`) on both wing surfaces; every aircraft casts a soft contact shadow on the ground or sea below 260 units; the player trails wingtip vortices in hard turns and at boost; clouds are clusters of seven sun-lit puffs. Render resolution goes up to 2× device pixels and adapts (0.6–1× of that) to hold about 60 fps. High and Ultra add sun shafts (`rays` in `quality.js`), taken from the second bloom level. Built-in three.js materials fade into the same haze as the land and sea through a patched fog chunk in `world.js`; additive glows are left out. Town and city walls draw their windows in the material shader, lit by time of day (`uLit`). |
| Performance | `src/game/quality.js` | The graphics levels, the first guess for a device and the governor (pure). The loop feeds it real frame times; it lowers the resolution first and, on Automatic, the level. Low and Very low compile the shaders with `LITE`. The land is drawn as tiles, without those out of view or under the sea. |
| Symbology | `src/game/overlay.js` | 2D canvas: pitch ladder, heading tape, target boxes, pickup markers, lock diamond, lead ring, radar, warnings, cockpit frame. Styled by `state.tune.era`: WW2 amber ring sight with needle dials (no ladder), future cyan with glow; portrait phones move the radar to the bottom left. |
| Audio | `src/game/audio.js` | Engine voice per era (`setEngine`), era-specific guns, bombs, crashes, alarms, plus the music below. |
| Audio (music) | `src/game/audio.js` | WebAudio synthesis driven by simulation events; inert without `AudioContext`. |
| i18n | `src/i18n.js`, `src/content/{vi,ja,ui}.js` | `t(english, vars)` for interface strings (newer ones live in `content/ui.js` as `[vi, ja]` pairs); `tc(section, key)` for content (briefs by mission id, film scenes by `mission#index` keys from `filmFor`, disclaimers, blurbs, finales, twists, ranks, medals). `strait-lang` in storage; anything missing falls back to English. Narration uses `speechSynthesis` in `StoryFilm.jsx`. |
| Workshop | `src/game/workshop.js`, `src/ui/Workshop.jsx` | Credits from XP buy upgrade levels; `startRun(..., upgrades)` applies them in `tuneFor`. `strait-workshop` in storage. |
| Kill-cam | `src/game/useGame.js` | Records ~8 s of frames (player, enemies, live bullets, kill/hit events); `replay()` renders the window around the last kill at 0.6× with the HUD hidden. |
| PWA | `public/manifest.webmanifest`, `public/sw.js` | Installable; the build writes the file list and a content hash into `sw.js` (`vite.config.mjs`), so each release caches all its files at once and drops only its own old caches; network-first for the page; registered in production only (`src/main.jsx`). |
| UI | `src/App.jsx`, `src/ui/*`, `src/styles.css` | Full-screen menu (`GameOverlays.jsx`: Campaigns, Hangar, Profile, Settings, with take-off always in the bottom bar), HUD (`GameHud.jsx`, also the Flight School card and touch buttons), pause menu, results (`Debrief.jsx`), one line-icon set (`Icon.jsx`). Persistence keys: `strait-unlocks` (highest unlocked mission per campaign id, migrated from the old single number `strait-campaign`), `strait-picks` (aircraft chosen per historical campaign), `strait-stars`, `strait-pilot` (`{ xp, medals }`), `strait-livery`, `strait-story`, `strait-daily`, `strait-contracts` (`{ day, progress, done, bonus }`, `contracts.js`), `strait-logbook` (aircraft ids, `logbook.js`), plus the run-start title card (`MissionIntro.jsx`) and counting results (`CountUp.jsx`), `strait-difficulty`, `strait-ally`, `strait-trained` (Flight School finished), `strait-best`, `strait-aircraft`, `strait-sound`, `strait-reduced-motion`, `strait-quality`, `strait-fps`, `strait-narration`. |

## Constraints

- The build injects a strict CSP (`vite.config.mjs`): no CDN scripts, no Google Fonts, no inline `<style>` or `style=""` in markup. Fonts are self-hosted via `@fontsource`, latin, latin-ext and Vietnamese subsets only (Japanese text uses the system font).
- `main.jsx` loads `App.jsx` (and with it three.js) lazily, only when WebGL works, so the help page for browsers without WebGL stays small. The build puts three.js and React in their own chunks (`three-*.js`, `react-*.js`) so a game-only change doesn't invalidate them.
- Vite uses `base: "./"`, so the build does not depend on the repository name.

## Tests

`npm test` builds, then runs `node --test tests/*.test.mjs`: simulation rules (`game-model`, `campaigns`, `combat`), challenge links (`challenge`), story films (`story`), progression (`progress`, `contracts`, `daily`, `wingman-livery`), translations (`i18n`), renderer smoke (`world`), CSP and source contracts, markup, robustness. `npm run smoke` is the separate local browser check (see the README).

## Adding an aircraft

Add an entry to `AIRCRAFT` in `src/game/aircraft.js` (stats `agility`, `guns`, `hull`, plan-view outlines). The hangar card, silhouette and mesh are generated from it. To use a downloaded model instead, replace `buildAircraftGroup` in `airframe.js` and record the licence in `NOTICE`.

## Campaigns, theatres and missions

`missions.js` has `CAMPAIGNS` (id, theatre, aircraft roster, enemy `fighter` and `bomber` aircraft ids) and the flat `MISSIONS` list; indexes 0–4 are the original strait missions, so saved stars still line up. `missionsOf(campaign)` and `campaignOf(index)` map between them; `missionsOf` sorts by `order` where a mission added later belongs earlier in the story, and `tierOf(index)` (position in the campaign) scales enemy hull, speed and first-shot delay for every campaign but the strait. New missions are appended to `MISSIONS` so saved stars keep their indexes.

`startRun(state, aircraftId, mission)` with `mission >= 0` plays `MISSIONS[mission]` and calls `setTheatre(campaign.theatre)` in `terrain.js`, which switches `terrainHeight` for the simulation and the renderer together (`THEATRES`: `strait`, `pacific`, `channel`, `oahu`, `seto`, `lowlands`, `yalu`, `delta`, `arctic`, `megacity`). The renderer rebuilds heights, the depth texture and that theatre's landmarks when it sees `state.theatre` change; the title calls `preview(theatre, fighter)` so the background matches the chosen tab.

Each wave lists `air`, `aces`, `ships`, `boss`, `carriers` and `bombers` (total ≤ `CFG.maxEnemies`); new units take free enemy slots, so units from an earlier wave stay. Ships and carriers are `ground: true` slots stepped by `stepShip` (flak inside `CFG.flakRange`); with `mission.fleet` they spawn in formation, otherwise on open water. `decor: true` carriers cannot be damaged and do not count as hostiles. Bombers (`stepBomber`) start about 1,150 units out on the enemy side, fly at the target, dive late if they are dive bombers, fire a rear gun at a player behind them, and count as `leak` events when they reach `CFG.leakRadius`.

`mission.goal`: none → win when the last wave is cleared; `target` → same, but more than `allowed` leaks ends the run with `reason = "target"`; `timer` → win once `state.goalT` reaches `seconds`, counted while within `near` of the fleet centre or `below` an altitude, with the last wave repeating meanwhile. `mission = -1` is Survival. Ace Duels are the `duels` campaign: each mission sets its own `theatre`, `time`, `speed`, `fighter`, `lockAircraft` and a `duel: { name, hull }` that makes its single ace a named, much tougher opponent.

Aircraft `era` sets speed through `CFG.eraSpeeds` (`ww2`, `korea`, `cold`, `future`; modern jets 1); `missiles` overrides the default count (`ww2` and `korea` default to none), and radar lock exists only with missiles. A campaign's `speed` scales its enemies, `boss` picks the boss aircraft, and a mission's `fighter`, `bomber` and `bomberAlt` override the campaign. 1940s aircraft with `bombs` carry them instead of missiles; a bomb is a missile slot with velocity and gravity that damages a ship within `CFG.bombRadius` on reaching the water. Guns do `CFG.carrierGunFactor` damage to carriers.

Winning stores `state.stars = starsFor(hull, maxHull)` (≥70 % → 3, ≥35 % → 2, else 1). `abortRun(state)` resets to the title flyover (pause menu "Quit").

## Missiles, defence and difficulty

`combat.js` holds what the enemy fires and how the player survives it. `DIFFICULTIES` scales simultaneous attackers, damage, missile rate and score (`state.rules`). Enemies with missiles (`hasGuided`), and a flagship below half hull, launch into `state.threats`; a roll (`rollT`) makes the player untouchable and beats a missile inside `CFG.dodgeRange` (a `dodge` event with score), flares turn one away (`decoy`), and both fill Focus. Focus is a time scale the loop reads from `timeScale(state)`: the simulation itself still steps with an ordinary `dt`.

`startRun(state, aircraftId, mission, mod, upgrades, { difficulty, ally, training })`: `ally` adds Pip (`ally.js`, orders `cover` and `attack`, cannot be shot down, absent from duels); kills by Pip carry `byAlly`, score half and do not count as the player's kills. `training` starts Flight School (`training.js`, `LESSONS`), which banks no XP, medals or best score. The Daily Sortie always uses Pilot with no ally or upgrades.

`challenge.js` turns a result into `#vs=<mission>.<score>.<difficulty>` and validates it on load; nothing is sent to a server, so scores in links are a friendly dare, not proof.

## Pickups

`dropPickup` runs on a kill during play: aces, ships, the flagship and every `CFG.pickupEvery`-th kill drop one into `state.pickups` (pool of `CFG.maxPickups`). The kind is chosen by need: hull < 60 % → `repair`, fewer than 2 missiles → `missiles`, else `overdrive` (gun damage × `CFG.overdriveDamage` for `CFG.overdriveTime`). Pickups sink slowly, expire after `CFG.pickupLife` and are taken within `CFG.pickupRadius`, emitting a `pickup` event.

## Progression

`progress.js` folds simulation events into per-run stats (`foldEvents`, which also returns streak callouts), tests `MEDALS` against them (`earnedMedals`), and maps XP to `RANKS` (`rankFor`). `App.jsx` awards medals as soon as they are earned and banks `xpForScore(score)` once per finished run. Kill events carry `byMissile` and the awarded `score`, which the loop also uses for floating score popups.

## Wingman and liveries

`wingman.js` maps an event batch to one radio line (`won`/`over` first, then wave, ace, clear, pickup, low hull, streak); the loop rate-limits lines to one per 3.5 s except the final one, and `GameHud` shows it with the `Pip` SVG (`src/ui/Pip.jsx`). `liveries.js` lists paint schemes with the rank that unlocks them; `world.setLivery(livery)` recolours the player meshes (sRGB colours; `null` restores each aircraft's own grey).

## Story films

`story.js` holds one chapter per historical mission, keyed by mission id and campaign (scenes with `time`, `place`, `title`, `body`, `view` of `map`/`sky`/`sea` and an optional chart `mark`); `filmFor(mission)` adds the campaign's disclaimer (`STORY_DISCLAIMERS`) to its first film and returns nothing for the fictional strait. `src/ui/StoryFilm.jsx` draws the Channel chart for the Battle of Britain and the Pacific chart for the other campaigns and renders the film as a modal over the live title flyover in that theatre; `main.film-on` sepia-grades the 3D canvas and hides the HUD. `App.begin()` shows the film before a campaign mission when films are on, then starts the run. Sources for the history are in [STORY_SOURCES.md](STORY_SOURCES.md).

## Daily Sortie

`daily.js` picks the day's modifier from the Tokyo date (`modifierFor`), seeds the run (`seedFor`) so every player meets the same opening, and folds a finished run into `{ day, best, streak, last }` (`recordDaily`). `startRun(state, aircraftId, -1, mod)` stores `state.mod`; the model applies it in `spawnWave` (aces, flak ships, swarm), `dropPickup` (rain) and gun/enemy damage (glass). Campaign missions ignore modifiers.

## Planned

More campaigns (for example the Coral Sea or Malta), downloaded aircraft models, a level-of-detail terrain near the camera.
