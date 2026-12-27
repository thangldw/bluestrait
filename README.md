# Blue Strait

An air-combat game that runs in the browser. Fly ten campaigns from 1940 to 2099, duel named aces, take the Daily Sortie,
and watch short films about the real battles behind the historical missions.

**Play: <https://thangldw.github.io/bluestrait/>**

It is free, needs no account, works offline after the first visit and is available in English, Vietnamese and Japanese.
Progress stays in your browser; you can export it to a file and import it on another device.

## What is in the game

- **Dogfights:** enemy missiles you dodge with a well-timed barrel roll or lure away with flares, and Focus, which slows the world for
  a moment once kills and dodges have filled it.
- **Pip:** a wingman who covers you or hunts on your order. Turn Pip off in the Hangar.
- **Flight School:** seven short lessons, one control each.
- **Three difficulties:** Recruit, Pilot and Ace.
- **Challenge links:** send a friend a link to your score; no account or server involved.
- **Campaigns:** five missions each, harder as you go. Speed, sights and weapons follow the era: guns only in the Second World War
  and Korea, heat-seeking missiles from 1972.
- **Other modes:** Survival, a Daily Sortie that is the same for every player, and ten Ace Duels.
- **Progress:** stars, ranks, medals, daily contracts, an aircraft logbook, Workshop upgrades and paint schemes.
- **Settings:** automatic graphics that adapt to the device, or five fixed levels; a 30 FPS power saver, narration, sound and reduced motion.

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
| **Battle of Britain** (summer 1940) | The Channel, Kent, Chain Home radar and London | Spitfire, Hurricane | Bf 109s, Ju 87 Stukas, Do 17s, He 111s |

## Controls

| Action | Keyboard / mouse | Touch | Gamepad |
|---|---|---|---|
| Steer | Cursor, `WASD` or arrows | Left thumb drag | Left stick |
| Guns | Auto on target, or click / `Space` | Big button | A / RT |
| Missile or bomb | Right-click, `E` or `F` | Missile button | B / RB |
| Barrel roll | `Q`, or double-tap `A` / `D` | Roll button | X |
| Flares | `C` | Flare button | D-pad down / R3 |
| Focus | `X` | Focus button, when full | D-pad up / L3 |
| Pip's orders | `G` | COVER / HUNT button | D-pad left |
| Afterburner | `Shift` | Double-arrow button | LB / LT |
| Change view | `V` | View button | Y |
| Pause / sound | `Esc` or `P` / `M` | Pause button / Settings | Start |

## Run it locally

You need Node.js 22.12 or newer.

```sh
npm ci
npm run dev      # development server
npm test         # builds, then runs every test in tests/
npm run preview  # serves the build in dist/client
```

`npm run smoke` plays the built game in Chrome, on desktop and mobile sizes. It needs Playwright, which is not a dependency, and
`npm run preview -- --port 4173` running in another terminal. `PLAYWRIGHT_MODULE`, `CHROME` and `SMOKE_URL` override the
Playwright path, the Chrome path and the address. `SMOKE_GPU=1` renders on the graphics card and also plays a
whole run and its replay.

## Where things are

```text
src/game/   Rules, aircraft, missions, sound and the Three.js renderer (world.js)
src/ui/     Menus, HUD, story films and dialogs in React
src/content/, src/i18n.js   Vietnamese and Japanese text
public/     Icons, web app manifest, offline worker, support dialog colours
tests/      Node tests
docs/       ARCHITECTURE.md (layers, saved data, adding aircraft and missions) and STORY_SOURCES.md
```

The support dialog itself comes from the [portfolio site](https://github.com/thangldw/thangldw.github.io), which shares this address.

## Release

```sh
npm run deploy
```

This runs the tests, builds, and publishes `dist/client` to the `gh-pages` branch, which GitHub Pages serves. Keep that branch.

## License

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for scope.
