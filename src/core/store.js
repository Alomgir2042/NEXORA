// Central persisted state. Everything lives under one namespaced key so a future
// account/backend layer can replace this file without touching games.
const KEY = 'nexora.v1';
const defaults = () => ({
  profile: { name: 'খেলোয়াড়', joined: Date.now() },
  wallet: { balance: 10000, ledger: [] },
  settings: { sound: true, volume: 0.6, reduceMotion: false },
  games: {},   // per-game private data: games[gameId] = {...}
  scores: [],  // [{game, points, at}]
});
const mem = {}; // fallback when localStorage is unavailable
const storage = () => { try { return globalThis.localStorage || null; } catch { return null; } };
let state = load();
const subs = new Set();

function load() {
  try {
    const raw = storage() ? storage().getItem(KEY) : mem[KEY];
    return raw ? { ...defaults(), ...JSON.parse(raw) } : defaults();
  } catch { return defaults(); }
}
function save() {
  const raw = JSON.stringify(state);
  try { storage() ? storage().setItem(KEY, raw) : (mem[KEY] = raw); } catch { mem[KEY] = raw; }
}
export const store = {
  get: () => state,
  update(fn) { fn(state); save(); subs.forEach((s) => s(state)); },
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  game(id) { return (state.games[id] ??= {}); },
  reset() { state = defaults(); save(); subs.forEach((s) => s(state)); },
};
