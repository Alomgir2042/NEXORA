// কার্ডরাশ game logic: 5 reels x 4 rows, 1024 ways (left to right), tumbling wins,
// golden cards that turn into jokers, a combo multiplier ladder, scatter free spins.
// Pure functions: no DOM, no storage. VIRTUAL POINTS ONLY.
export const ROWS = 4, COLS = 5, MIN_REELS = 3;
export const STAKES = [100, 200, 500, 1000];
export const LADDER = [1, 2, 3, 5];        // combo multiplier per consecutive tumble
export const FREE_LADDER = [2, 4, 6, 10];  // doubled during free spins
export const FREE_SPINS_BASE = 10, FREE_SPINS_EXTRA = 2, RETRIGGER = 5;
export const GOLDEN_COLS = [1, 2, 3];      // golden cards appear on reels 2, 3, 4 only
export const GOLDEN_CHANCE = 0.07;
const SCALE = 0.29;

// weight = how often a symbol appears. 'joker' never spawns by itself: it comes from golden cards.
export const SYMBOLS = {
  club: { weight: 16 }, spade: { weight: 16 }, heart: { weight: 16 }, diamond: { weight: 16 },
  jack: { weight: 10 }, queen: { weight: 8 }, king: { weight: 6 }, ace: { weight: 4 },
  scatter: { weight: 1.6 },
};
// Pay per way, as a multiple of the stake, for 3 / 4 / 5 reels in a row.
const RAW = {
  club: [0.05, 0.15, 0.5], spade: [0.05, 0.15, 0.5], heart: [0.08, 0.25, 0.8], diamond: [0.08, 0.25, 0.8],
  jack: [0.12, 0.4, 1.2], queen: [0.18, 0.6, 2], king: [0.25, 0.9, 3], ace: [0.4, 1.5, 5],
};
export const PAY = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, v.map((x) => +(x * SCALE).toFixed(4))]));
const IDS = Object.keys(SYMBOLS), REGULAR = Object.keys(PAY);
const TOTAL = IDS.reduce((n, id) => n + SYMBOLS[id].weight, 0);

export function createRng(seed = Date.now()) { // mulberry32 (seedable for tests)
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function randomCell(rng = Math.random, col = -1) {
  let r = rng() * TOTAL, id = 'club';
  for (const k of IDS) { r -= SYMBOLS[k].weight; if (r < 0) { id = k; break; } }
  const golden = id !== 'scatter' && GOLDEN_COLS.includes(col) && rng() < GOLDEN_CHANCE;
  return golden ? { s: id, g: true } : { s: id };
}
export const spinGrid = (rng) => Array.from({ length: ROWS }, () => Array.from({ length: COLS }, (_, c) => randomCell(rng, c))); // grid[row][col]

// Ways to win: a symbol (or joker) on consecutive reels starting from reel 1; 3+ reels pay.
export function evaluate(grid, stake) {
  const wins = [];
  for (const sym of REGULAR) {
    let ways = 1, len = 0; const cells = [];
    for (let c = 0; c < COLS; c++) {
      const hit = []; for (let r = 0; r < ROWS; r++) if (grid[r][c].s === sym || grid[r][c].s === 'joker') hit.push([r, c]);
      if (!hit.length) break; ways *= hit.length; len++; cells.push(...hit);
    }
    if (len >= MIN_REELS && cells.some(([r, c]) => grid[r][c].s === sym)) {
      const raw = stake * PAY[sym][Math.min(len, 5) - 3] * ways;
      wins.push({ symbol: sym, reels: len, ways, cells, payout: Math.max(1, Math.round(raw)) });
    }
  }
  const sc = []; grid.forEach((row, r) => row.forEach((cell, c) => { if (cell.s === 'scatter') sc.push([r, c]); }));
  return { wins, base: wins.reduce((n, w) => n + w.payout, 0), scatter: { count: sc.length, cells: sc } };
}

// Winning cards vanish, except golden ones which become jokers. Then cards fall and new ones fill from the top.
export function cascade(grid, wins, rng) {
  const hit = new Set(wins.flatMap((w) => w.cells.map(([r, c]) => r * COLS + c)));
  const converted = [], cols = [];
  for (let c = 0; c < COLS; c++) {
    const keep = [];
    for (let r = 0; r < ROWS; r++) {
      const cell = grid[r][c];
      if (!hit.has(r * COLS + c)) keep.push(cell);
      else if (cell.g && cell.s !== 'joker') { keep.push({ s: 'joker' }); converted.push([r, c]); }
    }
    const col = Array(ROWS);
    for (let r = ROWS - 1; r >= 0; r--) col[r] = keep.length ? keep.pop() : randomCell(rng, c);
    cols.push(col);
  }
  return { next: Array.from({ length: ROWS }, (_, r) => cols.map((col) => col[r])), converted };
}

// One full round (spin + every tumble). The outcome is fixed here; the UI only animates it.
export function playRound(rng = Math.random, stake, free = false) {
  const ladder = free ? FREE_LADDER : LADDER;
  let grid = spinGrid(rng); const first = grid;
  const scatter = evaluate(grid, stake).scatter;
  const steps = []; let total = 0;
  while (steps.length < 40) {
    const ev = evaluate(grid, stake); if (!ev.wins.length) break;
    const mult = ladder[Math.min(steps.length, ladder.length - 1)], win = ev.base * mult;
    const { next, converted } = cascade(grid, ev.wins, rng);
    steps.push({ grid, wins: ev.wins, converted, win, mult, next }); total += win; grid = next;
  }
  const freeAward = scatter.count >= 3 ? (free ? RETRIGGER : FREE_SPINS_BASE + FREE_SPINS_EXTRA * (Math.min(scatter.count, 5) - 3)) : 0;
  return { first, steps, final: grid, scatter, freeAward, total };
}
export function playSession(rng, stake) { // paid round + all free spins it triggers (tests/simulation)
  let r = playRound(rng, stake, false), total = r.total, left = r.freeAward, n = 0;
  while (left > 0 && n++ < 300) { left--; r = playRound(rng, stake, true); total += r.total; left += r.freeAward; }
  return total;
}
