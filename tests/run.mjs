import assert from 'node:assert/strict';
import { SIZE, LADDER, FREE_SPINS, SYMBOLS, spinGrid, evaluate, cascade, playRound, playSession, createRng } from '../src/games/cardrush/engine.js';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok', name); };

// ---- engine ----
const M = { c: 'club', s: 'spade', h: 'heart', d: 'diamond', '*': 'scatter', j: 'jack', q: 'queen', k: 'king', a: 'ace' };
const G = (rows) => rows.map((r) => r.split(' ').map((x) => ({ s: M[x] })));
const NOWIN = ['c s c s c', 's c s c s', 'c s c s c', 's c s c s', 'c s c s c'];
t('grid is 5x5', () => { const g = spinGrid(createRng(1)); assert.equal(g.length, SIZE); g.forEach((r) => assert.equal(r.length, SIZE)); });
t('same seed gives same grid', () => assert.deepEqual(spinGrid(createRng(7)), spinGrid(createRng(7))));
t('no win without a 4-cluster; diagonals do not connect', () => { const r = evaluate(G(NOWIN), 100); assert.equal(r.clusters.length, 0); assert.equal(r.base, 0); });
t('4-cluster pays', () => {
  const r = evaluate(G(['c c s h d', 'c c h d s', 's h d s h', 'h d s h d', 'd s h d s']), 100);
  assert.equal(r.clusters.length, 1); assert.equal(r.clusters[0].cells.length, 4); assert.equal(r.base, Math.round(100 * SYMBOLS.club.pay * 2));
});
t('scatters are counted anywhere and never form clusters', () => {
  const r = evaluate(G(['* s c s c', 's c s c s', 'c * c s c', 's c s c s', 'c s c s *']), 50);
  assert.equal(r.scatter.count, 3); assert.equal(r.clusters.length, 0); assert.equal(FREE_SPINS[3], 8);
});
t('tumble: survivors fall, grid refills', () => {
  const g = G(['c c s h d', 'c c h d s', 'a s d s h', 'k h s h d', 'q d h d s']);
  const ev = evaluate(g, 10); const next = cascade(g, ev.clusters, () => 0.99);
  assert.equal(next.length, SIZE); next.forEach((r) => assert.equal(r.length, SIZE));
  assert.equal(next[4][0].s, 'queen'); assert.equal(next[3][0].s, 'king'); assert.equal(next[2][0].s, 'ace'); // column 0 kept its order, sank down
});
t('multiplier ladder x1 x2 x3 x5 and totals add up (3000 seeded rounds)', () => {
  let long = 0;
  for (let i = 1; i <= 3000; i++) {
    const r = playRound(createRng(i), 100, false);
    assert.equal(r.total, r.steps.reduce((x, s) => x + s.win, 0));
    r.steps.forEach((s, k) => assert.equal(s.mult, LADDER[Math.min(k, 3)]));
    if (r.steps.length >= 4) long++;
  }
  assert.ok(long > 0, 'expected some 4+ tumble rounds');
});
t('payouts are whole numbers; long-run return is sane (60k sessions incl. free spins)', () => {
  const rng = createRng(42); let bet = 0, won = 0;
  for (let i = 0; i < 60000; i++) { const w = playSession(rng, 100); assert.ok(Number.isInteger(w) && w >= 0); bet += 100; won += w; }
  const rtp = won / bet; console.log(`     simulated return ${(rtp * 100).toFixed(1)}%`); assert.ok(rtp > 0.8 && rtp < 1.05, 'return is off');
});

// ---- wallet (virtual points) ----
const { wallet } = await import('../src/services/wallet.js');
const { store } = await import('../src/core/store.js');
t('wallet debit/credit/refill', () => {
  assert.equal(wallet.balance(), 1000);
  assert.equal(wallet.debit(2000), false); assert.equal(wallet.debit(-5), false); assert.equal(wallet.debit(1.5), false);
  assert.ok(wallet.debit(995)); assert.equal(wallet.balance(), 5);
  assert.ok(wallet.refill()); assert.equal(wallet.balance(), 1000); assert.equal(wallet.refill(), false);
  assert.ok(wallet.credit(50)); assert.equal(wallet.balance(), 1050); store.reset();
});
t('per-game data is isolated', () => { store.game('a').x = 1; assert.equal(store.game('b').x, undefined); store.reset(); });

await import('./ui.mjs');
console.log(`\nAll ${n} tests passed`);
