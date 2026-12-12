# Relicfall — Deck of the Drowned Bell

A complete roguelike deckbuilder in plain static files. You are the last
bell-keeper, descending a flooded reliquary tower: choose a road on the
branching room map, fight enemies whose intents are telegraphed above their
heads, and build your deck from card rewards, shops, rests and relics —
until the Drowned Bell itself ends the run, one way or the other.

## Play

Serve `game/` with any static HTTP server and open `index.html` in desktop
Chrome. No network requests, no build step, no libraries: all art is CSS and
emoji, all sound is WebAudio synthesized in code.

- **Mouse:** click cards to play them, click an enemy to target it, click
  gold rooms on the map to travel.
- **Keyboard:** `1`–`9` play cards, `Space`/`E` ends the turn, `D` views
  your deck, `Enter` confirms.

## What's inside

- 26 original cards (attack / skill / power, three rarities, upgrades),
  starter deck of 10, 1-of-3 card rewards after every battle.
- Energy, hand, draw/discard/exhaust piles with counts; Block, Strength,
  Vulnerable, Weak and Poison statuses; powers that persist all combat.
- 7 enemy types with readable intent cycles, elites, and a two-phase boss.
- Branching map: battles, elites, rests (heal or upgrade), a shop (buy
  cards/relics, remove cards), events, relic rooms, boss chamber.
- 8 passive relics, seeded runs, victory/defeat screens with run stats.

## Layout

- `game/index.html`, `game/style.css` — page and flooded-tower theme.
- `game/src/cards.js` — card pool, starter deck, relics.
- `game/src/enemies.js` — enemy roster, encounters, intents.
- `game/src/map.js` — branching room map generation.
- `game/src/combat.js` — turn/energy/pile/status engine.
- `game/src/render.js` — every screen as DOM.
- `game/src/input.js`, `game/src/audio.js`, `game/src/state.js` — controls,
  synthesized bell sounds, seeded run state.
- `game/src/main.js` — screen flow wiring it together.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

MIT licensed. Original names, art and sounds throughout — every bell is our own.
