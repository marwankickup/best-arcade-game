# Star Salvage

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/marwankickup/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/marwankickup/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An entry for the [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000): **Star Salvage**, an original top-down arena shooter that plays offline in a desktop browser from static files.

## The game

You pilot a salvage ship in a drifting asteroid field. Scrap drones close in from the edges — blast them with your cannon and grab the glowing cores they drop. Every core taken quickly chains your **combo multiplier** (up to ×8), so the real score comes from flying into danger to collect, not from hiding. Waves keep coming, faster and meaner: chasers hunt you head-on, weavers zig-zag in, and armoured tanks take three hits and burst into three cores. You have three ships; a hit costs one and breaks your combo.

- **Move:** WASD or arrow keys
- **Aim:** mouse — **Fire:** click or hold Space
- **Pause:** P or Esc — **Mute:** M — **Instant restart:** R
- Score at the top, ships in the top-left corner, wave number top-right, and a game-over screen with your final score and best.

All art is drawn in code and all sounds are synthesised with WebAudio — no image or audio files, no network requests.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page and its canvas
- `game/src/main.js` — boot and the one loop
- `game/src/world.js` — the ship, drones, bullets, cores, waves and scoring
- `game/src/render.js` — everything painted on the canvas
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — the seeded random source
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
