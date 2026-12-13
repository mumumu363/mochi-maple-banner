# mochi-maple-banner

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mumumu363/mochi-maple-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/mumumu363/mochi-maple-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Mochi and the Maple Banner** — an original, complete turn-based tactics game in plain HTML5/JavaScript (no build step, no network). A band of crow thieves has stolen the autumn festival banner, and five round mochi knights march through three maps to take it back: a river bridge, an amber forest hollow, and the roost fort of Captain Corvath.

## How it plays

- Click a knight: **BLUE** tiles are movement (terrain costs included), the **RED** ring is weapon reach. Click a crow to see its danger zone.
- Move, then click a crow for an honest **combat preview**: hit %, damage, the counterattack, and exactly which terrain is helping whom. A miss always explains itself ("MISS - forest cover").
- Five knights, four jobs that combine: the **spear** shoves crows out of forest cover, the **archer** shoots farther from hills, the **lantern healer** mends allies, and the **pony rider** charges for +3 damage.
- Terrain changes the plan: forests grant DEF and avoid, hills extend bows, rivers funnel armies onto bridges, forts heal whoever holds them.
- Turn order is always on screen (knights, then crows, acted units greyed), with HP bars, a battle log, and a clear objective: defeat every crow on a map that ends.

## Controls

- Mouse: select, move, preview, attack; buttons for Wait / End Turn
- Keys: arrows + Enter, Tab next knight, W wait, E end turn, Esc cancel

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

## Source layout

- `game/js/board-terrain.js` — terrain rules and the three maps
- `game/js/units-classes.js` — knight and crow classes
- `game/js/move-range.js` — Dijkstra movement, weapon rings, danger zones
- `game/js/combat-preview.js` — forecast maths, strike resolution, shove, mend
- `game/js/enemy-ai.js` — how the crows pick targets and cover
- `game/js/render-board.js` / `render-units.js` — the bright parchment board and its units
- `game/js/hud-turn-order.js` — turn order strip, objective, preview panel, log
- `game/js/game-main.js` — state, phases, input, screenshot scenes

MIT licensed. Built for the make.fun bounty [Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
