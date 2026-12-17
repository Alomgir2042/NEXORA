# NEXORA Development Log

## Phase 1: Foundation + CardRush 5×5 (complete)
Environment: Node 22, no browser available, so no build step. Plain ES modules, zero runtime dependencies (jsdom is a dev-only test dependency).

### Files created
- `index.html`, `css/styles.css`: app shell, responsive layout, theme.
- `src/main.js`: hash router, nav state, wallet display, error containment per page/game.
- `src/core/store.js`: single persisted state (profile, wallet, settings, per-game data, scores). Swap point for future accounts/backend.
- `src/core/ui.js`: DOM helpers.
- `src/services/wallet.js`: VIRTUAL points ledger (debit/credit/refill). No payments of any kind.
- `src/services/audio.js`: synthesized sound effects (WebAudio).
- `src/games/registry.js`: the only place games are listed. Lazy-loads each game.
- `src/games/cardrush/engine.js`: pure game logic (grid, clusters, scatters, multipliers).
- `src/games/cardrush/index.js`, `cardrush.css`: game UI, reel animation, history.
- `src/pages/{home,games,leaderboard,profile,settings}.js`: the five nav pages.
- `scripts/serve.mjs`: dependency-free static server.
- `tests/run.mjs`, `tests/ui.mjs`: engine, wallet and UI tests.

### Features completed
Navigation (Home, Games, Leaderboard, Profile, Settings); game lobby; CardRush with 5×5 grid, 8 original symbols, staggered spinning reels, scatters (3/4/5+ pay ×2/×10/×25), ×2/×3/×5 multiplier orbs, 4+ connected cluster wins, virtual points with 4 stakes, free refill when nearly out, win animations, sound effects, last-10 round history, best wins on the leaderboard, display name, sound/volume/reduce-motion settings, data reset.

### Testing
`npm test`: 10 checks pass, incl. 100,000 simulated spins (≈89% return, ≈55% hit rate; integer, non-negative payouts), wallet rules, per-game data isolation, all routes render, a full spin round through the UI, and a bad game URL being contained.
Not tested: real browser rendering/audio (no browser in this environment). Please check visuals and sound on your device.

### Deliberately not built (future phases)
Accounts/sign-in, shared leaderboards, admin tools, more games.
