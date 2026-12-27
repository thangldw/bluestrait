# Blue Strait

![Blue Strait: arcade air combat in your browser](public/share.jpg)

An arcade air-combat game that runs in the browser. Fly ten campaigns from 1940 to 2099, duel named aces and take on a new
Daily Sortie every day.

**[Play now](https://thangldw.github.io/bluestrait/)**: free, no account, on a computer or a phone, and offline after the first visit.
In English, Vietnamese and Japanese.

| | |
|---|---|
| ![Main menu with the campaign list](docs/images/menu.jpg) | ![An F-35 over the islands of the strait](docs/images/strait.jpg) |
| ![Neon Skyline at dusk in 2099](docs/images/neon.jpg) | ![Aurora Front: northern lights over the ice](docs/images/aurora.jpg) |

## Features

- **Dogfights:** roll away from missiles or lure them off with flares. Kills and dodges fill Focus, which slows the world for a moment.
- **Aircraft of the period:** speed, sights and weapons follow the era. Guns only until Korea, heat-seeking missiles from 1972.
- **Pip, your wingman:** covers you or hunts, on your order.
- **More ways to play:** Flight School, Survival, ten Ace Duels and a Daily Sortie that is the same for everyone. Send a friend a link to
  challenge them to beat your score.
- **Something to earn:** stars, ranks, medals, daily contracts, an aircraft logbook, upgrades and paint schemes.
- **True stories:** short films about the real battles behind the seven historical campaigns ([sources](docs/STORY_SOURCES.md)).
- **Runs on modest hardware:** graphics adapt to the device, with a 30 FPS power saver.

Progress is saved in your browser. Export it from Settings to move it to another device.

## Campaigns

| Campaign | When | You fly | Against |
|---|---|---|---|
| Blue Strait | Fiction | F-35, J-35, Su-57, KF-21 | Jets, aces, flak ships and a flagship |
| Midway | June 1942 | F4F Wildcat, SBD Dauntless | Zeros, Val dive bombers, four carriers |
| Battle of Britain | Summer 1940 | Spitfire, Hurricane | Bf 109s, Stukas, Do 17s, He 111s |
| Pearl Harbor | 7 December 1941 | P-40 Warhawk | Zeros, Vals, Kate torpedo bombers |
| Kure | 19 March 1945 | N1K2-J Shiden-Kai | Hellcats, Helldivers |
| Bodenplatte | 1 January 1945 | P-51 Mustang | Fw 190s, Bf 109s, Me 262 jets |
| MiG Alley | Korea, 1950–51 | F-86 Sabre | MiG-15s |
| Hanoi Sky | December 1972 | MiG-21 | B-52s with Phantom escort |
| Aurora Front | Fiction, 2081 | Valkyrie X-9, Kitsune | Wasp drones, Hive carriers |
| Neon Skyline | Fiction, 2099 | Valkyrie X-9, Kitsune | Wasp drones, Hive carriers |

## Controls

| Action | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|
| Steer | Cursor, `WASD` or arrows | Drag with the left thumb | Left stick |
| Guns | Automatic on target, or click / `Space` | Big button | A / RT |
| Missile or bomb | Right-click, `E` or `F` | Missile button | B / RB |
| Barrel roll | `Q`, or double-tap `A` / `D` | Roll button | X |
| Flares | `C` | Flare button | D-pad down / R3 |
| Focus | `X` | Focus button, when full | D-pad up / L3 |
| Orders for Pip | `G` | COVER / HUNT button | D-pad left |
| Afterburner | `Shift` | Double-arrow button | LB / LT |
| Change view | `V` | Eye button | Y |
| Pause | `Esc` or `P` | Pause button | Start |
| Sound on or off | `M` | In Settings | – |

## Development

Built with React, three.js and Vite. You need Node.js 22.12 or newer.

```sh
npm ci
npm run dev      # development server
npm test         # build, then run every test
npm run preview  # serve the build
npm run deploy   # test, build and publish to GitHub Pages
```

`npm run deploy` publishes to the `gh-pages` branch, which serves the game, so keep that branch.

`npm run smoke` plays the built game in Chrome. Install Playwright separately and start `npm run preview -- --port 4173` first.

| Variable | Use |
|---|---|
| `PLAYWRIGHT_MODULE` | Path to Playwright, if it is not installed here |
| `CHROME` | Path to Chrome |
| `SMOKE_URL` | Address to test, for example the live site |
| `SMOKE_GPU=1` | Use the graphics card, and also play a whole run and its replay |

```text
src/game/      rules, aircraft, missions, sound and the 3D renderer
src/ui/        menus, HUD, story films and dialogs
src/content/   Vietnamese and Japanese text
public/        icons, manifest, offline worker, support button styles
tests/         Node tests
docs/          architecture, story sources and screenshots
```

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the parts fit together and how to add aircraft and missions. The coffee
button and its dialog come from the [portfolio site](https://github.com/thangldw/thangldw.github.io).

## License

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE).
