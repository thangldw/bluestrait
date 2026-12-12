# Blue Strait

A browser air-combat game built with React, Three.js and Vite: ten campaigns from 1940 to 2099, Ace Duels, daily challenges and short story films about the real battles behind each historical mission. Runs offline as a PWA, in English, Vietnamese and Japanese.

**Play:** https://thangldw.github.io/bluestrait/

## Campaigns

Ten campaigns of five missions each, plus ten Ace Duels, chosen with the tabs on the title screen. In every campaign except the fictional strait, each mission is harder than the one before: enemy aircraft get more hull (+12% per mission), a little more speed, and open fire sooner.

| Campaign | Where | You fly | Against |
|---|---|---|---|
| **Blue Strait** (fiction) | An invented island strait | F-35, J-35, Su-57, KF-21 | Jets, aces, flak ships, a flagship boss |
| **Midway** (June 1942) | The open Pacific around Midway atoll: ring reef, Sand and Eastern Islands, Yorktown to the north-east | F4F Wildcat, SBD Dauntless | A6M Zeros, D3A Val dive bombers, four carriers |
| **Pearl Harbor** (7 Dec 1941) | Oahu: Pearl Harbor with Ford Island and Battleship Row, Wheeler, Hickam, Haleiwa | P-40 Warhawk | Zeros, Vals, B5N Kate torpedo bombers |
| **Kure** (19 Mar 1945) | The Seto Inland Sea: wooded islands, Kure harbour and its warships | N1K2-J Shiden-Kai | F6F Hellcats, SB2C Helldivers |
| **Bodenplatte** (1 Jan 1945) | Belgium in winter: snowy farmland, woods, a river, the airfields at Asch and Eindhoven | P-51 Mustang | Fw 190s strafing at treetop height, Bf 109s, Me 262 jets |
| **MiG Alley** (Korea 1950-51) | The Yalu: snowy mountains, the river and its bridges, Sinuiju, the Yellow Sea | F-86 Sabre | MiG-15s |
| **Hanoi Sky** (Dec 1972) | The Red River delta: paddy fields, the river past Hanoi, the Yên Viên rail yard, karst hills, the gulf | MiG-21 | B-52s with F-4 Phantom escort |
| **Aurora Front** (fiction, 2081) | A polar ice sheet split by open-water leads, a relay station | Valkyrie X-9, Kitsune | Wasp drone swarms, Hive carriers |
| **Neon Skyline** (fiction, 2099) | New Kaigan, a sea city of neon-lit towers | Valkyrie X-9, Kitsune | Wasp drones, Hive carriers |
| **Battle of Britain** (summer 1940) | The Channel: Kent fields and hedgerows, chalk cliffs, Chain Home masts, a fighter airfield, the Thames and London, France on the horizon | Spitfire, Hurricane | Bf 109s, Ju 87 Stukas, Do 17s, He 111s |

Aurora Front and Neon Skyline open with "This story is fiction." Where records disagree (Korean War kill claims, B-52 losses over Hanoi), the films give both sides' figures.

## Features

**Missions and flying**
- Historical missions play out what happened: shadowing a carrier force at Midway, stopping dive bombers before they reach the atoll, staying low with the torpedo squadrons, dive-bombing carriers in the Dauntless, defending convoys, radar, airfields and London in the Battle of Britain. Let too many bombers through and the mission is lost.
- Aircraft fly by era: 1940s pistons at about 70% of modern jet speed with guns only, Korean War jets at 85% with guns only, 1972 jets at 95% with two heat-seekers, 2080s fighters at 112% with four missiles. Bombers hold course with rear gunners while escorts dogfight.
- Missions fly at the hour they happened (dawn, dusk, night), with era cockpits: an amber reflector sight for WW2, a green HUD for jets, a cyan hologram for the future.
- Survival mode, a Daily Sortie with a daily twist that is the same for every player, and Ace Duels against ten named aces.
- Crystal pickups (repair, missiles or overdrive), Pip the wingman on the radio, kill-cam replay of your last kill, and photo mode.

**Progression**
- Campaign unlocks and 1–3 stars per mission; XP toward seven pilot ranks and ten medals.
- Three daily contracts (+150 XP each, +300 XP for all three), a Daily Sortie streak, and a pilot's logbook of all 31 aircraft.
- Workshop: credits from XP buy Engine, Armour and Guns upgrades per aircraft (ignored in Daily Sorties).
- Liveries that unlock with rank.

**Story films**
- A short interactive film before each historical mission, with timestamps, a chart of the theatre, captions and narration through the browser's speech synthesis. `Space`/tap to advance, `←` to go back, `Esc` to skip; films can be turned off and replayed from the mission brief.

**Presentation and platform**
- PBR aircraft with national markings, per-theatre terrain and sea, clouds you can fly through, wrecks that fall and burn, and Low/Medium/High/Ultra quality (shadow maps on High and Ultra) with adaptive resolution aiming for 60 fps.
- Synthesised engine sounds, guns, bombs and alarms (no audio files), title music and optional vibration.
- Mouse/keyboard, touch and gamepad; Reduced motion setting; an optional FPS counter.
- Installable and playable offline (service worker). English, Tiếng Việt and 日本語 throughout, picked from the browser and changeable on the title.

All progress and settings are saved in `localStorage` only. There is no account, backend or leaderboard.

## Controls

| Action | Mouse / keyboard | Touch | Gamepad |
|---|---|---|---|
| Steer | Cursor, or `WASD` / arrows | Drag with the left thumb | Left stick |
| Guns | Fire on their own when a target is under the cross; or click / `Space` | Same, or hold GUNS | A / RT |
| Missile (jets, once locked) / bomb (Dauntless) | Right-click / `E` / `F` | MSL / BOMB | B / RB |
| Afterburner | `Shift` | Hold BURNER | LB / LT |
| Chase / cockpit view | `V` | View button | Y |
| Pause | `Esc` / `P` | Leaving the app | Start (on the title screen, Start takes off) |
| Sound | `M` | Title settings | – |

Reduced motion is on the title screen.

## Development

Requires Node.js 22.12+ or 24 and the committed lockfile.

```bash
npm ci
npm run dev      # Vite dev server
npm test         # builds first, then node --test tests/*.test.mjs
npm run build    # vite build to dist/client + Sites hosting bundle in dist/
npm run preview  # serves dist/client
```

`npm run smoke` is a local UI smoke test (Playwright and Chrome, not part of `npm test`). It needs a build and a preview server on port 4173 (`npm run preview -- --port 4173` in another terminal); set `PLAYWRIGHT_MODULE` / `CHROME` if they are not on the default path and `SMOKE_URL` to test another address.

The simulation (`src/game/`) is pure and deterministic and runs without a browser; the renderer (`world.js`) never writes game state. The build injects a strict Content Security Policy, so fonts are self-hosted through `@fontsource`. Layers, storage keys and how to add aircraft or missions are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Release

```bash
npm run deploy
```

This runs the test and build gate, then publishes `dist/client` to the `gh-pages` branch, which GitHub Pages serves. Keep `gh-pages`; it is the deployment branch. After publishing, check that the live page loads the new `assets/index-*.js`. A dependency-only change can build to an identical artifact, in which case no new `gh-pages` commit is made.

The build also produces a second hosting target (`worker/index.js` and `.openai/hosting.json` copied into `dist/` by `scripts/prepare-sites-build.mjs`).

## Story sources

The dates, times and figures in the story films come from:

- US Navy, Office of Naval Intelligence, [*Battle of Midway, June 3-6, 1942: Combat Narrative*](https://www.history.navy.mil/research/library/online-reading-room/title-list-alphabetically/b/battle-of-midway-3-6-june-1942-combat-narrative.html): the patrol-plane sightings, the 05:55 alarm and 06:30 first bomb, VMF-221's losses, and the order to abandon Yorktown at 14:55.
- Naval History and Heritage Command, [H-Gram 006: Battle of Midway](https://history.navy.mil/about-us/leadership/director/directors-corner/h-grams/h-gram-006.html): the 152 aircraft en route, 6 of 41 torpedo planes surviving, the 33 + 17 dive bombers, the carriers scuttled overnight, the sinking of Yorktown and Hammann, and the losses on each side.
- Britannica, [Battle of Midway timeline for 4 June 1942](https://www.britannica.com/study/?p=2712): the 07:00, 09:20, 10:20, 12:00 and 17:00 times.
- RAF Benevolent Fund, [Battle of Britain timeline](https://www.rafbf.org/battle-britain/about-battle-britain/battle-timeline): the Channel convoy phase from 10 July, the radar attacks of 12 August, Adlertag, 15 August (more than 2,000 Luftwaffe sorties; 75 German and 34 British aircraft lost), 18 August (68 and 69), 7 September, 15 September (56 German aircraft shot down), Sea Lion postponed on 17 September and the last daylight raid on 31 October.
- US Air Force, [Japanese surprise attack on Hawaii](https://www.af.mil/News/Article-Display/Article/128806/japanese-surprise-attack-on-hawaii) and US Army, [Two planes, eight guns, and lots of Zeros](https://www.army.mil/article/14151/two-planes-eight-guns-and-lots-of-zeros): 07:55, the 188 aircraft (155 on the ground), Japan's 29 of 350 lost, Welch and Taylor at Haleiwa, 25 sorties and ten credited victories.
- Wikipedia, [Attack on Kure (March 1945)](https://en.wikipedia.org/wiki/Attack_on_Kure_(March_1945)): Task Force 58's 15 carriers, the 06:18 launch, the 343rd's 40 fighters against 20 Hellcats, Franklin hit at 07:08, the ships at Kure, the losses on each side.
- History of War, [Operation Bodenplatte, 1 January 1945](https://www.historyofwar.org/articles/operation_bodenplatte.html): the airfields attacked, Asch (35 claims, one P-47 lost), 213 German pilots killed, missing or captured.
- Smithsonian National Air and Space Museum, [F-86s and MiGs over Korea](https://www.airandspace.si.edu/stories/editorial/f-86s-and-migs-over-korea): the MiG-15's arrival, the Sabres at Kimpo on 15 December 1950, Hinton's claim near Sinuiju on 17 December, and the disputed victory totals.
- National Museum of the US Air Force, [B-52s and Linebacker II](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/195837/b-52s-and-linebacker-ii/): 18-29 December 1972, 11 B-52s lost before the Christmas pause and 15 in all, fighters reporting bomber altitude to the missile sites; the Vietnamese account of Phạm Tuân's B-52 on 27 December follows [Quân đội nhân dân](https://en.qdnd.vn/military/war-files/story-of-b-52-hunters-part-5-vietnamese-air-force-makes-glorious-victory-547865).
- Imperial War Museums, [9 important dates in the Battle of Britain](https://www.iwm.org.uk/history/9-important-dates-in-the-battle-of-britain): 1,485 German sorties against 727 on 13 August, all ten hangars at Kenley destroyed and the Stuka withdrawn after 18 August, the London docks bombed on 7 September, and up to 17 squadrons in the air on 15 September.

## License

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for scope.
