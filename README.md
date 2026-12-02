# Verdant Plot — a seasons gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/juzfamilys/best-gardening-game-20261201-2200-nonton/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/juzfamilys/best-gardening-game-20261201-2200-nonton/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Entry for the make.fun competition **best-gardening-game-20261201-2200** ("Make the best
gardening game", $100). Built for the @nonton account.

## The game

You have one year — four seasons — to grow the richest garden you can. Twelve beds,
four crops, and a sky that keeps changing its mind.

- **Plant:** pick a seed from the toolbelt (1–4) and click an empty bed. Seeds cost
  coins; if you are out of a seed and can afford one, planting buys it for you.
  - **Carrot** — 5c, fast, sells for 12c · **Tomato** — 10c, sells for 26c
  - **Pumpkin** — 18c, slow, sells for 50c · **Sunflower** — 8c, sells for 20c
- **Water:** the watering can (5) keeps soil wet. A crop only grows while its soil
  is moist; leave it bone-dry for 10 seconds and it wilts.
- **Harvest:** the basket (6) picks ripe crops — ripe beds shine gold. Harvests
  pay coins and fill your harvest inventory.
- **Hoe:** the hoe (7) clears wilted crops and frees a bed.
- **Weeds** slow their bed's growth — click one to pull it. **Aphids** stop growth
  entirely — click them to shoo them away.
- **Rain** waters every bed for free. **Bees** visit your sunflowers — click one
  for +5 coins.
- **Seasons:** Spring grows fastest (x1.25), Summer dries soil fastest, Autumn is
  steady (x0.8), Winter is slow (x0.5). The calendar across the top shows the day
  and the season's progress. The year ends after Winter — your final harvest total
  is your score.

## Controls

- **Mouse:** click a tool, then click a bed. Click a seed's +BUY button to stock up.
- **Keys:** 1–4 seeds, 5 watering can, 6 harvest basket, 7 hoe · **P** or **Esc** pause · **M** mute
- **Space / click:** start, restart after the year ends

Everything is original: hand-drawn canvas art, synthesized WebAudio sounds, no copied
names, characters or levels. The game is static files under `game/` with no build step and
no network request — it plays offline in a desktop browser.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — all tuning numbers, crops, seasons, colours and layout
- `game/src/random.js` — seeded RNG (same seed, same garden)
- `game/src/world.js` — rules and state: beds, growth, water, weeds, pests, bees, rain, seasons, coins
- `game/src/input.js` — keyboard and pointer input
- `game/src/audio.js` — synthesized sound effects (WebAudio, no audio files)
- `game/src/render.js` — canvas drawing: sky, beds, crops at every growth stage, toolbelt, calendar, screens
- `game/src/shots.js` — the autopilot that stages the screenshot scenes
- `game/src/main.js` — boot and the fixed-step game loop
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — 3 real renders of the game (title, play, year over)

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

## License

MIT — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=rjw8f9z8&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
