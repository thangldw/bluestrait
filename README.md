# Blue Strait

Blue Strait is a browser air-combat game built with React, Three.js, and Vite. Pick an F-35, J-35, Su-57 or KF-21 and fly a five-mission campaign (fighters, aces, flak-armed patrol ships and a flagship boss) or the endless Survival mode over an island strait. It replaces the earlier three-lane runner (this repository was formerly `neon-glider`).

Controls: the nose follows the mouse cursor (or `W` `A` `S` `D` / arrow keys). Guns fire on their own when a target is under the cross, or with a click / `Space`. Right-click or `E` fires a missile once the diamond locks. `Shift` is the afterburner, `V` switches between chase and cockpit view, `M` toggles sound. Reduced motion is available from the title screen. On touch screens, drag with the left thumb to steer and use the on-screen GUNS, MSL and BURNER buttons. Campaign progress is kept in `localStorage`.

## Requirements

Use Node.js 22.12+ or Node.js 24 with the committed npm lockfile for Vite 8. The game is static: no account system, backend, cloud saves or leaderboard is claimed.

## Local development

```bash
npm ci
npm test
npm run dev
```

## Release

```bash
npm run build
npm run deploy
```

`npm run deploy` runs the `predeploy` test/build gate and publishes `dist/client` to the `gh-pages` branch. Keep this deployment branch; it is not a stale feature branch. Verify the Pages build and the live game after publication. A dependency-only change can produce an identical artifact and therefore no new gh-pages commit.

Live: <https://thangldw.github.io/bluestrait/>

Design and module overview: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## License

Released under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for scope.
