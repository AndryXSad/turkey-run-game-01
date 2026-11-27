# Turkey Run — The Great Thanksgiving Escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![make.fun rank](https://make.fun/badge/turkey-run-game-01/AndryXSad/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![make.fun reward](https://make.fun/badge/turkey-run-game-01/AndryXSad/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A complete, original turkey escape game for the [make.fun bounty "Make the best turkey escape game"](https://make.fun/bounty/turkey-run-game-01). You are a turkey on Thanksgiving morning. The farmer wants you for dinner — run 1,500 metres through the farm to the woods before he catches you.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No network, no installs, no build step — plain static files.

- **SPACE / ↑ / click (upper half)** — jump. Jump again mid-air to flap.
- **↓ / click (lower half)** — slide under the flying carving knives.
- **P** — pause. **M** — sound on/off. **R** — restart after the run ends.

Dodge hay bales, fences and wood-fired ovens; slide under carving knives. Grab corn (+25) and golden feathers (+100, +1 heart). Every hit costs a heart and lets the farmer close in — three hits (or the farmer touching you) and you're **CAUGHT**. Reach 1,500 m and you're **ESCAPED**, free in the woods.

The HUD shows score, distance, hearts, speed and a progress bar to the woods. The sky deepens from golden morning to violet dusk as you run, and the farmer shouts when he gets close.

## Files

- `game/` — the playable game: `index.html`, `style.css`, `src/config.js` (tuning), `src/input.js` (keyboard + mouse), `src/audio.js` (synthesized WebAudio sounds), `src/world.js` (spawning, collisions, chase), `src/render.js` (all the drawing), `src/main.js` (loop, states, HUD, screens).
- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` and `screenshots/` to the output dir and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `screenshots/` — 3–4 real renders of the game (title, gameplay, close call, escaped).
- `serve.ts` — tiny static server for local play-testing.

## Build the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/game/`, `out/screenshots/` and `out/dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
