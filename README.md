# NEXORA
One app, many games, virtual points only.

## Run locally
    npm install      # only needed for tests (jsdom)
    npm start        # http://localhost:8080
(No Node? `python3 -m http.server 8080` in this folder also works.) Do not open index.html via file://, modules need a server.
    npm test

## Add a new game
1. Create `src/games/<id>/` with `index.js` exporting `mount(container, ctx)` that returns an optional cleanup function. `ctx` = `{ wallet, audio, store, gameId, data }`. Keep logic in a pure `engine.js`, styles in the game's own CSS.
2. Add one entry to `src/games/registry.js` (`id, title, tagline, glyphs, accent, load: () => import('./<id>/index.js')`).
3. It appears in the lobby and at `#/play/<id>`. Persist game data in `ctx.data` (isolated per game). Never import from another game.
Use `wallet.debit/credit` for points. Virtual points only.
