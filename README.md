# MOONFISH MARKET — the lake pays by moonlight

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Meledak666/moonfish-market/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Meledak666/moonfish-market/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the make.fun bounty [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

You fish **Moonlake** from dusk to 02:00, one night at a time. Every catch is
counted in the ledger, priced by weight and rarity, and sold at the night
market — where the coins become a better rod, a stronger line, a brighter
lantern and a bigger bucket. The lake keeps **14 species**, from the Dusk
Minnow to the **Moonfish Sovereign**, which only rises when the moon blooms.

## The night

- **Cast:** aim with the mouse, hold to charge, release. Far water holds
  bigger secrets; a weak cast lands short.
- **Bite:** nibbles tease the bobber, then the **!** — tap in time or it
  spits the bait. Tap early and you scare it off.
- **The fight:** hold to reel, release to save the line. Each species fights
  its own way — dashers burst, divers drag deep, spinners swing the tension
  wild, and the Sovereign does all three. Keep the needle out of the red or
  the line snaps.
- **The market:** sell the bucket, choose bait (bread crumb, glow worm,
  silver moth), and upgrade rod / line / lantern / bucket across four tiers.
- **The ledger:** a daily order to fill, a catch log with what today was
  worth, a 14-species collection book, changing sky (clear, mist, rain,
  moonbloom), and a day summary when the ledger closes at 02:00.
- Releasing a fish earns the lake's luck: rarer fish gather.

## Controls

- **Mouse** aims · hold **Space / mouse** to charge and cast · tap on the
  **!** to hook · hold to reel, release to ease tension
- **B** night market · **L** species book · **1–3** bait · **←→↑↓** nudge aim

## Run it

Static and fully offline — no network requests, no libraries, no image or
audio files: the lake, the fish and every sound are drawn and synthesized in
code (canvas + procedural WebAudio). Play locally with `node serve.ts`, then
open http://localhost:8080 — or serve `game/` with any static server.
`?seed=1234` replays a night deterministically. Hand-in program:
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22, standard
library only) copies `game/` + `screenshots/` to the output and writes
`dossier.json` via the vendored make.fun library.

Source is split by job under `game/js/` — `data/species.js` (the 14 fish,
baits, market shelves, daily orders), `systems/fishing.js` (species choice,
fight physics per pattern, pricing, quests), `render/lake.js` (the painted
lake, dock, fisher and fish), `ui/hud.js` (ledger, log, market, species
book), `audio/sfx.js`, `core/rng.js`.

MIT licensed. Built by @meledak (Meledak666) with Muse.
