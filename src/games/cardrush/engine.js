// CardRush 5x5 game logic. Pure functions: no DOM, no storage, no imports.
// VIRTUAL POINTS ONLY.
export const SIZE = 5;
export const MIN_CLUSTER = 4;
export const STAKES = [10, 20, 50, 100];

// Original symbol set. weight = how often it appears; pay = cluster value factor.
export const SYMBOLS = {
  club:    { glyph: '♣', color: '#3fb8a5', weight: 20, pay: 0.20 },
  spade:   { glyph: '♠', color: '#8e86d6', weight: 20, pay: 0.20 },
  heart:   { glyph: '♥', color: '#e5536b', weight: 16, pay: 0.32 },
  diamond: { glyph: '♦', color: '#f08a3c', weight: 16, pay: 0.32 },
  knight:  { glyph: '♞', color: '#e8b84a', weight: 9,  pay: 0.65 },
  queen:   { glyph: '♛', color: '#f4efe1', weight: 5,  pay: 1.2 },
  scatter: { glyph: '✦', color: '#5cc8ff', weight: 3,  pay: 0 },
  mult:    { glyph: '×',  color: '#ff6fb5', weight: 1.4, pay: 0 },
};
export const SCATTER_PAY = { 3: 2, 4: 10, 5: 25 }; // x stake, 5 or more uses 25
const MULT_VALUES = [2, 2, 2, 3, 3, 5];
const IDS = Object.keys(SYMBOLS);
const TOTAL_WEIGHT = IDS.reduce((n, id) => n + SYMBOLS[id].weight, 0);

export function createRng(seed = Date.now()) { // mulberry32; seedable for tests
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function randomCell(rng = Math.random) {
  let r = rng() * TOTAL_WEIGHT;
  for (const id of IDS) { r -= SYMBOLS[id].weight; if (r < 0) return id === 'mult' ? { s: id, v: MULT_VALUES[Math.floor(rng() * MULT_VALUES.length)] } : { s: id }; }
  return { s: 'club' };
}
export const spinGrid = (rng) => Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => randomCell(rng))); // grid[row][col]

export function evaluate(grid, stake) {
  const seen = grid.map((r) => r.map(() => false));
  const clusters = []; const scatterCells = []; const mults = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const id = grid[r][c].s;
    if (id === 'scatter') scatterCells.push([r, c]);
    else if (id === 'mult') mults.push({ cell: [r, c], v: grid[r][c].v });
    else if (!seen[r][c]) { // flood-fill orthogonally connected matching symbols
      const cells = [], stack = [[r, c]]; seen[r][c] = true;
      while (stack.length) {
        const [y, x] = stack.pop(); cells.push([y, x]);
        for (const [dy, dx] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const ny = y + dy, nx = x + dx;
          if (ny >= 0 && nx >= 0 && ny < SIZE && nx < SIZE && !seen[ny][nx] && grid[ny][nx].s === id) { seen[ny][nx] = true; stack.push([ny, nx]); }
        }
      }
      if (cells.length >= MIN_CLUSTER) clusters.push({ symbol: id, cells, payout: Math.round(stake * SYMBOLS[id].pay * (cells.length - 2)) });
    }
  }
  const base = clusters.reduce((n, c) => n + c.payout, 0);
  const multiplier = clusters.length ? mults.reduce((n, m) => n + m.v, 0) || 1 : 1; // orbs only boost a matching win
  const sc = scatterCells.length;
  const scatterPay = sc >= 3 ? stake * SCATTER_PAY[Math.min(sc, 5)] : 0;
  return { clusters, base, multiplier, scatter: { count: sc, cells: scatterCells, payout: scatterPay }, mults, total: base * multiplier + scatterPay };
}
