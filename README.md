# Blue Strait

Browser air-combat game built with React, Three.js and Vite. Play: <https://thangldw.github.io/bluestrait/>

Ten campaigns of five missions each, plus ten Ace Duels, chosen with the tabs on the title screen. In every campaign but the fictional strait, each mission is harder than the one before: enemy aircraft get more hull (+12 % per mission), a little more speed and open fire sooner.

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

- **Missions that follow the history**: each historical mission plays out what its film describes. *The Sighting* means shadowing the carrier force for 40 s; *Midway Under Attack* means stopping the Vals before they reach the atoll; *The Torpedo Squadrons* means staying low for 45 s with Zeros on you; *Six Minutes* and *Hiryū* mean dive-bombing carriers in the Dauntless (a yellow ring shows where a bomb would land; two hits sink a carrier, guns barely scratch one); the Battle of Britain missions defend the convoy, the radar, the airfields and then London from bomber streams with fighter escort. If more bombers reach the target than the mission allows, the mission is lost.
- **Flying by era**: 1940s piston aircraft fly at about 70 % of modern jet speed with spinning propellers and guns only; Korean War jets at 85 %, guns only; 1972 jets at 95 % with two heat-seekers; the 2080s fighters at 112 % with four missiles. Bombers hold course for their target (torpedo bombers and strafing Fw 190s come in low) and have rear gunners; escorts dogfight.
- **Fiction is labelled**: Aurora Front and Neon Skyline open with "This story is fiction." Where records disagree (Korean War kill claims, B-52 losses over Hanoi), the films give both sides' figures.
- **Campaign progress**: winning a mission unlocks the next one in that campaign. Each win is rated 1–3 stars by how much hull you have left, and only your best rating per mission is kept.
- **Story films**: before each historical mission there is a short interactive film of what really happened that day, with timestamps, a chart of the Pacific or the Channel, serif captions and film grain over a sepia view of that theatre. Press Space or tap to go on, ← to go back, Esc to skip. The last scene leads straight into the mission. You can turn the films off on the title screen, and **Watch the story** under a mission's brief replays its film. The history is real; the flying is simplified.
- **Today's contracts**: three small goals a day (for example "Shoot down 15 aircraft", "Stop 6 bombers", "Win a mission with 3 stars"), the same for every player, filled in across any runs. Each is worth +150 XP, and finishing all three opens Pip's gift (+300 XP).
- **Sound**: every aircraft has an engine voice: pistons chug with the propeller, jets roar and whine, the 2080s fighters sing. Machine guns, bomb whistles, splashes, crash thuds and air-raid alarms are all synthesised.
- **Shot-down aircraft fall**: a wreck spins and burns all the way down, then splashes into the sea or explodes on the ground; debris flies out of each kill.
- **Photo mode**: pause and choose 📸 Save photo for a PNG of the 3D view without the HUD.
- **Offline and installable**: a service worker caches the game, so it runs without a connection and can be added to a phone's home screen.
- **Languages**: English, Tiếng Việt and 日本語 for everything: interface, mission briefs, the story films, ranks, medals and the Daily Sortie twists (picked from the browser, changeable on the title).
- **Narration**: the films are read aloud by the browser's speech synthesis, in the chosen language when the device has a voice for it (toggle on the title).
- **Workshop**: every run's XP also pays credits 🔩; spend them on five levels each of Engine (+4% speed), Armour (+8% hull) and Guns (+8% damage), for every aircraft. Daily Sorties ignore upgrades so they stay fair.
- **Ace Duels**: a tenth tab with one-on-one fights against ten invented, named aces, one per era and theatre, each tougher than the last.
- **Kill-cam**: after a run, 🎬 Replay last kill plays the last few seconds before your final kill again in slow motion.
- **Time of day**: missions fly at the hour they happened: dawn over Kure, dusk for Black Saturday and Hiryū, night over Hanoi in December 1972, and moonlit fiction skies with stars and, over the polar ice, an aurora.
- **Little touches**: a mission title card slides in as you take off, results count up and the stars pop in one by one, damaged aircraft trail flames, and the title screen orbits the aircraft you picked.
- **World detail**: a rolling sea swell, ship wakes, shockwave rings, trees on the hills, runway markings, city lights and searchlights at night, and clouds you can fly through (fuller on Ultra).
- **Graphics quality**: Low, Medium, High or Ultra on the title (phones start on Medium). High and Ultra add real shadow maps on aircraft, ships and buildings.
- **Title menu** in three tabs (Campaigns, Hangar, Profile); in the Hangar on wide screens the panel steps aside so the rotating aircraft fills the view. Missions show as a route whose legs turn gold as you clear them.
- **Era cockpits**: WW2 flies with an amber reflector ring sight and needle gauges, jets keep the green HUD, the future era gets a cyan hologram. The picture is graded per era too (warm film, cool steel, neon), with a speed blur at full burner and a lens flare toward the sun.
- **Feel**: menu click sounds, quiet title music, vibration on hits (phones, off with Reduced motion), bigger touch buttons and a portrait layout with the radar on the left. An optional FPS counter is in Settings.
- **Look**: PBR aircraft with national markings and spinning propellers, contact shadows, wingtip vortices, lit cumulus clouds, height fog, a sky-reflecting sea, and an adaptive render resolution that aims for 60 fps.
- **Pilot's logbook**: an album of all 31 aircraft. Each type you fly or shoot down is added as a card with its colours and role; the rest stay dark shapes marked "???". Open it from the contracts card on the title.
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
- US Air Force, [Japanese surprise attack on Hawaii](https://www.af.mil/News/Article-Display/Article/128806/japanese-surprise-attack-on-hawaii) and US Army, [Two planes, eight guns, and lots of Zeros](https://www.army.mil/article/14151/two-planes-eight-guns-and-lots-of-zeros): 07:55, the 188 aircraft (155 on the ground), Japan's 29 of 350 lost, Welch and Taylor at Haleiwa, 25 sorties and ten credited victories.
- Wikipedia, [Attack on Kure (March 1945)](https://en.wikipedia.org/wiki/Attack_on_Kure_(March_1945)): Task Force 58's 15 carriers, the 06:18 launch, the 343rd's 40 fighters against 20 Hellcats, Franklin hit at 07:08, the ships at Kure, the losses on each side.
- History of War, [Operation Bodenplatte, 1 January 1945](https://www.historyofwar.org/articles/operation_bodenplatte.html): the airfields attacked, Asch (35 claims, one P-47 lost), 213 German pilots killed, missing or captured.
- Smithsonian National Air and Space Museum, [F-86s and MiGs over Korea](https://www.airandspace.si.edu/stories/editorial/f-86s-and-migs-over-korea): the MiG-15's arrival, the Sabres at Kimpo on 15 December 1950, Hinton's claim near Sinuiju on 17 December, and the disputed victory totals.
- National Museum of the US Air Force, [B-52s and Linebacker II](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/195837/b-52s-and-linebacker-ii/): 18-29 December 1972, 11 B-52s lost before the Christmas pause and 15 in all, fighters reporting bomber altitude to the missile sites; the Vietnamese account of Phạm Tuân's B-52 on 27 December follows [Quân đội nhân dân](https://en.qdnd.vn/military/war-files/story-of-b-52-hunters-part-5-vietnamese-air-force-makes-glorious-victory-547865).
- Imperial War Museums, [9 important dates in the Battle of Britain](https://www.iwm.org.uk/history/9-important-dates-in-the-battle-of-britain): 1,485 German sorties against 727 on 13 August, all ten hangars at Kenley destroyed and the Stuka withdrawn after 18 August, the London docks bombed on 7 September, and up to 17 squadrons in the air on 15 September.

## License

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for scope.
