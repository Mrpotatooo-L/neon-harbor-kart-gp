[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Mrpotatooo-L/neon-harbor-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Mrpotatooo-L/neon-harbor-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[Make the best kart racer game on make.fun](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

# Neon Harbor Kart GP

An original top-down kart racer that runs offline in a desktop browser from static files. Built for the make.fun bounty "Make the best kart racer game".

## Play

Open `game/index.html` in Chrome (or serve this folder with `node serve.ts` and open http://localhost:8080).

- **Drive:** WASD or arrow keys
- **Drift:** hold SHIFT while steering, release for a boost
- **Use item:** SPACE or mouse click
- **Restart:** R after finishing

## Features

- 8-kart starting grid: you plus 7 AI rivals (MOMO, KAI, PIP, ZED, LULU, ORIN, BEA) with rubber-band racing lines
- One hand-designed closed circuit around a neon harbor: sweeping corners, a tight technical section, red-white kerbs, boost pads
- 3 laps with lap counter, live position (P1–P8), standings board, minimap and speedometer
- Item boxes with five items: BOOST, BANANA (drop), SHIELD, STAR (invincible + fast), SHELL (hits the kart ahead) — better items when you are behind
- Drift-boost mechanic, off-road slowdown, kart-to-kart bumps, spin-outs, particles, screen shake
- Countdown start, final-lap callout, finish screen with full results and times
- Procedural sound effects via WebAudio; no external assets, no network requests

## Structure

- `game/index.html` — the whole game (canvas, single file)
- `main.ts` — entry program: copies `game/` and `screenshots/` to the output and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — 1-start (grid + countdown), 2-play (mid-race), 3-end (results)
- `shots.json` — screenshot staging queries (`?shot=start|play|end`)

Run the entry locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22.18+).

## License

MIT (see LICENSE).
