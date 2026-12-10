# Blue Strait

Browser air-combat game built with React, Three.js and Vite. Play: <https://thangldw.github.io/bluestrait/>

Three campaigns of five missions each, chosen with the tabs on the title screen:

| Campaign | Where | You fly | Against |
|---|---|---|---|
| **Blue Strait** (fiction) | An invented island strait | F-35, J-35, Su-57, KF-21 | Jets, aces, flak ships, a flagship boss |
| **Midway** (June 1942) | The open Pacific around Midway atoll: ring reef, Sand and Eastern Islands, Yorktown to the north-east | F4F Wildcat, SBD Dauntless | A6M Zeros, D3A Val dive bombers, four carriers |
| **Battle of Britain** (summer 1940) | The Channel: Kent fields and hedgerows, chalk cliffs, Chain Home masts, a fighter airfield, the Thames and London, France on the horizon | Spitfire, Hurricane | Bf 109s, Ju 87 Stukas, Do 17s, He 111s |

- **Missions that follow the history**: each historical mission plays out what its film describes. *The Sighting* means shadowing the carrier force for 40 s; *Midway Under Attack* means stopping the Vals before they reach the atoll; *The Torpedo Squadrons* means staying low for 45 s with Zeros on you; *Six Minutes* and *Hiryū* mean dive-bombing carriers in the Dauntless (a yellow ring shows where a bomb would land; two hits sink a carrier, guns barely scratch one); the Battle of Britain missions defend the convoy, the radar, the airfields and then London from bomber streams with fighter escort. If more bombers reach the target than the mission allows, the mission is lost.
- **1940s flying**: piston aircraft fly at about 70 % of jet speed, have spinning propellers, no radar lock and no missiles. Bombers hold course for their target and have rear gunners; escorts dogfight.
- **Campaign progress**: winning a mission unlocks the next one in that campaign. Each win is rated 1–3 stars by how much hull you have left, and only your best rating per mission is kept.
- **Story films**: before each historical mission there is a short interactive film of what really happened that day, with timestamps, a chart of the Pacific or the Channel, serif captions and film grain over a sepia view of that theatre. Press Space or tap to go on, ← to go back, Esc to skip. The last scene leads straight into the mission. You can turn the films off on the title screen, and **Watch the story** under a mission's brief replays its film. The history is real; the flying is simplified.
- **Daily Sortie**: one Survival run a day with a twist that changes daily and is the same for every player: Aces High, Glass Cannon, Crystal Rain, Flak Alley or Swarm. The title shows today's twist, your best score today and your day streak 🔥 (days in a row with at least one Daily Sortie).
- **Survival**: waves keep coming and get harder each time. Your best score is saved.
- **Pickups**: aces, ships, the flagship and every third kill drop a crystal. Fly through it to get whatever you need most at that moment: repair, two more missiles, or overdrive (gun damage doubled for 8 s).
- **Pilot record**: every run adds XP (score ÷ 10) toward seven ranks, Cadet to Legend. Ten medals (Rampage, Crown Breaker, Untouched, Fox Three, …) unlock the moment you earn one and show on the title screen.
- **Pip, your wingman**: a round little bird pilot who chats over the radio on wave starts, ace kills, streaks, low hull, pickups and the end of a mission.
- **Liveries**: Sakura, Mint soda, Sunny side, Lagoon, Midnight and Aurora paint schemes, which unlock as your rank goes up. Pick one under the hangar.
- **Feedback in flight**: floating score numbers, streak callouts (DOUBLE KILL → LEGENDARY), and a short slow-motion beat when the flagship falls or a mission ends.
- **Pause**: press `Esc` / `P`, or the gamepad's Start. A run also pauses on its own when you switch tabs or windows.

Progress, stars, rank, medals, livery, Daily Sortie streak, best score and settings are saved in the browser (`localStorage`) only. There is no account, backend or leaderboard.

## Controls

| Action | Mouse / keyboard | Touch | Gamepad |
|---|---|---|---|
| Steer | Cursor, or `WASD` / arrows | Drag with the left thumb | Left stick |
| Guns | Fire on their own when a target is under the cross; or click / `Space` | Same, or hold GUNS | A / RT |
| Missile (jets, once locked) / bomb (Dauntless) | Right-click / `E` | MSL / BOMB | B / RB |
| Afterburner | `Shift` | Hold BURNER | LB / LT |
| Chase / cockpit view | `V` | View button | Y |
| Pause | `Esc` / `P` | Leaving the app | Start (on the title screen, Start takes off) |
| Sound | `M` | Title settings | – |

Reduced motion is on the title screen.

## Development

Requires Node.js 22.12+ or 24 and the committed lockfile.

```bash
npm ci
npm test       # builds first, then runs node --test tests/*.test.mjs
npm run dev
```

## Release

```bash
npm run deploy
```

This runs the test/build gate, then publishes `dist/client` to the `gh-pages` branch, which GitHub Pages serves. Keep `gh-pages`; it is the deployment branch. Once it is published, check that the live page loads the new `assets/index-*.js`. A change that only touches dependencies can build to an identical artifact, in which case no new `gh-pages` commit is made.

How the code is organised: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Story sources

The dates, times and figures in the story films come from:

- US Navy, Office of Naval Intelligence, [*Battle of Midway, June 3-6, 1942: Combat Narrative*](https://www.history.navy.mil/research/library/online-reading-room/title-list-alphabetically/b/battle-of-midway-3-6-june-1942-combat-narrative.html): the patrol-plane sightings, the 05:55 alarm and 06:30 first bomb, VMF-221's losses, and the order to abandon Yorktown at 14:55.
- Naval History and Heritage Command, [H-Gram 006: Battle of Midway](https://history.navy.mil/about-us/leadership/director/directors-corner/h-grams/h-gram-006.html): the 152 aircraft en route, 6 of 41 torpedo planes surviving, the 33 + 17 dive bombers, the carriers scuttled overnight, the sinking of Yorktown and Hammann, and the losses on each side.
- Britannica, [Battle of Midway timeline for 4 June 1942](https://www.britannica.com/study/?p=2712): the 07:00, 09:20, 10:20, 12:00 and 17:00 times.
- RAF Benevolent Fund, [Battle of Britain timeline](https://www.rafbf.org/battle-britain/about-battle-britain/battle-timeline): the Channel convoy phase from 10 July, the radar attacks of 12 August, Adlertag, 15 August (more than 2,000 Luftwaffe sorties; 75 German and 34 British aircraft lost), 18 August (68 and 69), 7 September, 15 September (56 German aircraft shot down), Sea Lion postponed on 17 September and the last daylight raid on 31 October.
- Imperial War Museums, [9 important dates in the Battle of Britain](https://www.iwm.org.uk/history/9-important-dates-in-the-battle-of-britain): 1,485 German sorties against 727 on 13 August, all ten hangars at Kenley destroyed and the Stuka withdrawn after 18 August, the London docks bombed on 7 September, and up to 17 squadrons in the air on 15 September.

## License

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for scope.
