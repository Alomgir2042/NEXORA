// কার্ডরাশ ৫×৫ game logic: tumbling clusters, a x1/x2/x3/x5 multiplier ladder, scatter free spins.
// Pure functions: no DOM, no storage. VIRTUAL POINTS ONLY.
export const SIZE = 5;
export const MIN_CLUSTER = 4;
export const STAKES = [10, 20, 50, 100];
export const LADDER = [1, 2, 3, 5];       // multiplier per consecutive tumble
export const FREE_LADDER = [2, 3, 5, 8];  // bigger ladder during free spins
export const FREE_SPINS = { 3: 8, 4: 12, 5: 15 }; // awarded by 3/4/5+ scatters
export const RETRIGGER = 5;
const PAY_SCALE = 1.95;

// pay = value factor per cluster; weight = how often the symbol appears.
export const SYMBOLS = {
  club:    { weight: 17, pay: 0.10 * PAY_SCALE },
  spade:   { weight: 17, pay: 0.10 * PAY_SCALE },
  heart:   { weight: 17, pay: 0.14 * PAY_SCALE },
  diamond: { weight: 17, pay: 0.14 * PAY_SCALE },
  jack:    { weight: 9,  pay: 0.25 * PAY_SCALE },
  queen:   { weight: 7,  pay: 0.40 * PAY_SCALE },
  king:    { weight: 5,  pay: 0.60 * PAY_SCALE },
  ace:     { weight: 3,  pay: 1.00 * PAY_SCALE },
  scatter: { weight: 3,  pay: 0 },
};
const IDS = Object.keys(SYMBOLS);
const TOTAL = IDS.reduce((n, id) => n + SYMBOLS[id].weight, 0);

export function createRng(seed = Date.now()) { // mulberry32 (seedable for tests)
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function randomCell(rng = Math.random) {
  let r = rng() * TOTAL;
  for (const id of IDS) { r -= SYMBOLS[id].weight; if (r < 0) return { s: id }; }
  return { s: 'club' };
}
export const spinGrid = (rng) => Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => randomCell(rng))); // grid[row][col]

export function evaluate(grid, stake) {
  const seen = grid.map((r) => r.map(() => false));
  const clusters = []; const scatterCells = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const id = grid[r][c].s;
    if (id === 'scatter') { scatterCells.push([r, c]); continue; }
    if (seen[r][c]) continue;
    const cells = [], stack = [[r, c]]; seen[r][c] = true;
    while (stack.length) { // flood-fill side-by-side matching symbols
      const [y, x] = stack.pop(); cells.push([y, x]);
      for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ny = y + dy, nx = x + dx;
        if (ny >= 0 && nx >= 0 && ny < SIZE && nx < SIZE && !seen[ny][nx] && grid[ny][nx].s === id) { seen[ny][nx] = true; stack.push([ny, nx]); }
      }
    }
    if (cells.length >= MIN_CLUSTER) clusters.push({ symbol: id, cells, payout: Math.round(stake * SYMBOLS[id].pay * (cells.length - 2)) });
  }
  return { clusters, base: clusters.reduce((n, c) => n + c.payout, 0), scatter: { count: scatterCells.length, cells: scatterCells } };
}

// Remove winning cells; survivors fall down; new symbols fill from the top.
export function cascade(grid, clusters, rng) {
  const gone = new Set(clusters.flatMap((c) => c.cells.map(([r, k]) => r * SIZE + k)));
  const next = grid.map((row) => row.slice());
  for (let c = 0; c < SIZE; c++) {
    const keep = []; for (let r = 0; r < SIZE; r++) if (!gone.has(r * SIZE + c)) keep.push(grid[r][c]);
    for (let r = SIZE - 1; r >= 0; r--) next[r][c] = keep.length ? keep.pop() : randomCell(rng);
  }
  return next;
}

// One full round (spin + every tumble). The outcome is fixed here; the UI only animates it.
export function playRound(rng = Math.random, stake, free = false) {
  const ladder = free ? FREE_LADDER : LADDER;
  let grid = spinGrid(rng); const first = grid;
  const sc = evaluate(grid, stake).scatter;
  const steps = []; let total = 0;
  while (steps.length < 40) {
    const ev = evaluate(grid, stake); if (!ev.clusters.length) break;
    const mult = ladder[Math.min(steps.length, ladder.length - 1)];
    const win = ev.base * mult, next = cascade(grid, ev.clusters, rng);
    steps.push({ grid, clusters: ev.clusters, mult, win, next }); total += win; grid = next;
  }
  const freeAward = sc.count >= 3 ? (free ? RETRIGGER : FREE_SPINS[Math.min(sc.count, 5)]) : 0;
  return { first, steps, final: grid, scatter: sc, freeAward, total };
}
// A paid round plus all the free spins it triggers (used by tests/simulation).
export function playSession(rng, stake) {
  let r = playRound(rng, stake, false), total = r.total, left = r.freeAward, n = 0;
  while (left > 0 && n++ < 200) { left--; r = playRound(rng, stake, true); total += r.total; left += r.freeAward; }
  return total;
}
