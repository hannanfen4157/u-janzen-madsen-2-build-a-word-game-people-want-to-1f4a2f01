[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/hannanfen4157/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/hannanfen4157/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Brew Words — Anagram Alchemy

A small, complete word game about a cauldron of letters. A round starts with
7 tiles spelling a hidden base word — LISTEN, MASTER, PLANETS, and friends.
Brew words from those letters: type them or click the tiles, then press Enter.

**The twist: every word you brew eats its letters.** The tiles you spend vanish
and fresh ones bubble up from the letter bag, so each brew changes what you
can make next. Long words pay more, rare letters (J, Q, X, Z) pay extra, and
a word that spends all 7 tiles is a PERFECT BREW that pays double. Brew too
greedily and the pot fills with dregs — press R to stir it for 25 points.
Ninety seconds a round; the best brew and the brewer's rank are on the end
screen.

Everything is original: the rules, the word book written out by hand, the art
drawn in code. No assets are downloaded — the game is static files under
`game/` and plays offline.

## How to play

- **Type letters / click tiles** — build your brew
- **Enter** — brew the word · **Backspace** — take a letter back
- **R** — stir the pot, fresh tiles for 25 points · **Esc** — clear the brew
- **P** — pause · **Space / click** — start, or brew again

Watch the streak: every brew in a row without a miss adds up to 25 bonus
points. The cauldron never goes dead — if no word can be brewed from it, a
rare tile is swapped for a fresh draw.

## How to run

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network.
