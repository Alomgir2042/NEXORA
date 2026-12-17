import assert from 'node:assert/strict';
import { SIZE, spinGrid, evaluate, createRng, SYMBOLS } from '../src/games/cardrush/engine.js';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok', name); };

// ---- engine ----
const G = (rows) => rows.map((r) => r.split(' ').map((s) => s === 'x' ? { s: 'mult', v: 3 } : { s: { c: 'club', s: 'spade', h: 'heart', d: 'diamond', '*': 'scatter', q: 'queen' }[s] }));
t('grid is 5x5', () => { const g = spinGrid(createRng(1)); assert.equal(g.length, SIZE); g.forEach((r) => assert.equal(r.length, SIZE)); });
t('same seed gives same grid', () => assert.deepEqual(spinGrid(createRng(7)), spinGrid(createRng(7))));
t('no win without a 4-cluster', () => {
  const r = evaluate(G(['c s c s c', 's c s c s', 'c s c s c', 's c s c s', 'c s c s c']), 100);
  assert.equal(r.total, 0); assert.equal(r.clusters.length, 0);
});
t('4-cluster pays', () => {
  const r = evaluate(G(['c c s h d', 'c c h d s', 's h d s h', 'h d s h d', 'd s h d s']), 100);
  assert.equal(r.clusters.length, 1); assert.equal(r.clusters[0].cells.length, 4); assert.equal(r.total, Math.round(100 * SYMBOLS.club.pay * 2));
});
t('diagonal cells do not connect', () => {
  const r = evaluate(G(['c s c s c', 's c s c s', 'c s c s c', 's c s c s', 'c s c s c']), 10); assert.equal(r.clusters.length, 0);
});
t('multiplier boosts a win only', () => {
  const win = evaluate(G(['c c x h d', 'c c h d s', 's h d s h', 'h d s h d', 'd s h d s']), 100);
  assert.equal(win.multiplier, 3); assert.equal(win.total, win.base * 3);
  const none = evaluate(G(['x s c s c', 's c s c s', 'c s c s c', 's c s c s', 'c s c s c']), 100);
  assert.equal(none.multiplier, 1); assert.equal(none.total, 0);
});
t('scatters pay anywhere (3 = x2 stake)', () => {
  const r = evaluate(G(['* s c s c', 's c s c s', 'c * c s c', 's c s c s', 'c s c s *']), 50);
  assert.equal(r.scatter.count, 3); assert.equal(r.scatter.payout, 100);
});
t('payouts are whole numbers and never negative (100k spins)', () => {
  const rng = createRng(42); let bet = 0, won = 0, hits = 0;
  for (let i = 0; i < 100000; i++) { const r = evaluate(spinGrid(rng), 100); assert.ok(Number.isInteger(r.total) && r.total >= 0); bet += 100; won += r.total; if (r.total) hits++; }
  const rtp = won / bet; console.log(`     simulated return ${(rtp * 100).toFixed(1)}%, hit rate ${(hits / 1000).toFixed(1)}%`);
  assert.ok(rtp > 0.6 && rtp < 1.3, 'return is wildly off');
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
