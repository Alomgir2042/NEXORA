import assert from 'node:assert/strict';
import { ROWS, COLS, LADDER, FREE_LADDER, PAY, GOLDEN_COLS, spinGrid, evaluate, cascade, playRound, playSession, createRng } from '../src/games/cardrush/engine.js';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok', name); };

// ---- engine ----
const M = { c: 'club', s: 'spade', h: 'heart', d: 'diamond', '*': 'scatter', j: 'jack', q: 'queen', k: 'king', a: 'ace', w: 'joker' };
const G = (rows) => rows.map((r) => r.split(' ').map((x) => ({ s: M[x] })));
t('grid is 4 rows x 5 reels', () => { const g = spinGrid(createRng(1)); assert.equal(g.length, ROWS); g.forEach((r) => assert.equal(r.length, COLS)); });
t('same seed gives same grid', () => assert.deepEqual(spinGrid(createRng(7)), spinGrid(createRng(7))));
t('golden cards only on reels 2-4, never on scatter', () => {
  const rng = createRng(3); let seen = 0;
  for (let i = 0; i < 500; i++) spinGrid(rng).forEach((row) => row.forEach((cell, c) => { if (cell.g) { seen++; assert.ok(GOLDEN_COLS.includes(c)); assert.notEqual(cell.s, 'scatter'); } }));
  assert.ok(seen > 0);
});
t('no win without 3 reels in a row from reel 1', () => { const r = evaluate(G(['c s c s c', 'c s c s c', 'c s c s c', 'c s c s c']), 100); assert.equal(r.wins.length, 0); });
t('ways multiply: 2x2x2 clubs on 3 reels = 8 ways', () => {
  const r = evaluate(G(['c c c s h', 'c c c h d', 's h d s h', 'h d s h d']), 100);
  const w = r.wins.find((x) => x.symbol === 'club'); assert.ok(w); assert.equal(w.reels, 3); assert.equal(w.ways, 8);
  assert.equal(w.payout, Math.round(100 * PAY.club[0] * 8));
});
t('win must start at reel 1', () => { const r = evaluate(G(['s c c c h', 'h c c c d', 's h d s h', 'h d s h d']), 100); assert.equal(r.wins.filter((x) => x.symbol === 'club').length, 0); });
t('joker substitutes for any regular symbol', () => {
  const r = evaluate(G(['c w c s h', 's h d s h', 'h d s h d', 'd s h d s']), 100);
  const w = r.wins.find((x) => x.symbol === 'club'); assert.ok(w); assert.equal(w.reels, 3);
});
t('scatters are counted anywhere and never form wins', () => {
  const r = evaluate(G(['* s c s c', 's c s c s', 'c * c s c', 's c s c *']), 50);
  assert.equal(r.scatter.count, 3); assert.equal(r.wins.filter((x) => x.symbol === 'scatter').length, 0);
});
t('tumble: winners vanish, survivors fall, grid refills', () => {
  const g = G(['s j a s h', 'h q j h d', 'd k q d s', 'c c c s h']);
  const ev = evaluate(g, 10); const { next, converted } = cascade(g, ev.wins, () => 0.99);
  assert.equal(converted.length, 0); assert.equal(next.length, ROWS); next.forEach((r) => assert.equal(r.length, COLS));
  assert.equal(next[3][0].s, 'diamond'); assert.equal(next[2][0].s, 'heart'); assert.equal(next[1][0].s, 'spade');
});
t('golden card in a win becomes a joker in place', () => {
  const g = G(['s j a s h', 'h q j h d', 'd k q d s', 'c c c s h']); g[3][1].g = true;
  const ev = evaluate(g, 10); const { next, converted } = cascade(g, ev.wins, () => 0.99);
  assert.deepEqual(converted, [[3, 1]]); assert.equal(next[3][1].s, 'joker');
});
t('combo ladder x1 x2 x3 x5 (free spins x2 x4 x6 x10), totals add up', () => {
  let long = 0;
  for (let i = 1; i <= 3000; i++) for (const free of [false, true]) {
    const r = playRound(createRng(i), 100, free), L = free ? FREE_LADDER : LADDER;
    assert.equal(r.total, r.steps.reduce((x, s) => x + s.win, 0));
    r.steps.forEach((s, k) => assert.equal(s.mult, L[Math.min(k, 3)]));
    if (r.steps.length >= 4) long++;
  }
  assert.ok(long > 0);
});
t('3 scatters award 10 free spins', () => {
  let found = false;
  for (let i = 1; i <= 20000 && !found; i++) { const r = playRound(createRng(i), 100, false); if (r.scatter.count === 3) { assert.equal(r.freeAward, 10); found = true; } }
  assert.ok(found);
});
t('payouts are whole numbers; long-run return is sane (60k sessions incl. free spins)', () => {
  const rng = createRng(42); let bet = 0, won = 0;
  for (let i = 0; i < 60000; i++) { const w = playSession(rng, 100); assert.ok(Number.isInteger(w) && w >= 0); bet += 100; won += w; }
  const rtp = won / bet; console.log(`     simulated return ${(rtp * 100).toFixed(1)}%`); assert.ok(rtp > 0.8 && rtp < 1.1, 'return is off');
});

// ---- wallet (virtual points) ----
const { wallet } = await import('../src/services/wallet.js');
const { store } = await import('../src/core/store.js');
t('wallet debit/credit/refill', () => {
  assert.equal(wallet.balance(), 10000);
  assert.equal(wallet.debit(20000), false); assert.equal(wallet.debit(-5), false); assert.equal(wallet.debit(1.5), false);
  assert.ok(wallet.debit(9995)); assert.equal(wallet.balance(), 5);
  assert.ok(wallet.refill()); assert.equal(wallet.balance(), 10000); assert.equal(wallet.refill(), false);
  assert.ok(wallet.credit(50)); assert.equal(wallet.balance(), 10050); store.reset();
});
t('per-game data is isolated', () => { store.game('a').x = 1; assert.equal(store.game('b').x, undefined); store.reset(); });

await import('./ui.mjs');
console.log(`\nAll ${n} tests passed`);
