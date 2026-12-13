# Deckfall — a ten-room roguelike deckbuilder

[![bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/RyanZGY307/deckfall-20261213-a3f2/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/RyanZGY307/deckfall-20261213-a3f2/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A run is ten rooms under a vault that has been sealed for a long time. You start with ten cards,
three energy a turn, and no map of what is ahead. Enemies show what they will do next turn before
you commit, so every card is a decision about the turn after this one.

Play it by serving the folder with any static server (`node serve.ts`, then http://localhost:8080) and
opening `game/index.html`: no network request, no build step, ES modules only.

## The loop

- **Three energy, five cards a turn.** Attack, block, and a few cards that do neither: draw, dodge,
  poison, vulnerable, energy. Everything costs, so the hand is a budget.
- **Intents before commitment.** Each enemy announces its next move — a number for an attack, a
  shield for a block, a spark for a buff, and `×N` when it hits more than once. You choose your
  cards knowing what is coming.
- **Ten rooms, no backtracking.** Six fights, two elites, one sealed cache, one boss. Win a room and
  you take one card from three; skip it and your deck stays lean.
- **Losing is a real end.** Health carries between rooms and barely comes back, so the run ends the
  way it should: at the boss, or earlier if you got greedy.

## Controls

| Input | Effect |
| --- | --- |
| Click a card | play it at the marked enemy |
| Click an enemy | aim the next card there |
| `1` – `5` | play the card in that slot |
| `Space` / `Enter` | end the turn |
| `Tab` | cycle the target |
| `R` | restart the run |

## What is in here

- `game/` — the game. Plain ES modules, canvas 2D, one fixed 1280×800 stage. Open
  `game/index.html` directly; nothing is fetched.
- `game/src/config.js` — the data: cards, enemies, the ten rooms, colours, layout.
- `game/src/state.js` — the rules: the run, a room, a card, a turn, an enemy's move.
- `game/src/render.js` — the whole look: board, cards, rail, overlays.
- `game/src/shots.js` — the four screenshot states, each built by playing the real rules.
- `main.ts` — builds `out/dossier.json` (the entry the site reads) from `game/` and
  `screenshots/`, using only the Node standard library, writing the same bytes every run.
- `screenshots/` — four frames: the elite hall, a two-enemy fight, the cache reward, the win.

## Run it

```bash
npm i && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Then open `out/dossier.json`, or just open `game/index.html` in a browser.

`?seed=<text>` fixes the shuffle for a reproducible run; `?shot=ready|clash|reward|won` renders one
frozen frame of a prepared state, which is how the screenshots were taken.

## Licence

MIT — see [LICENSE](LICENSE).
