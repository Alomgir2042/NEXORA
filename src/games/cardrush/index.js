// CardRush 5x5: UI module. Only talks to the app through the `ctx` it is given.
import { SIZE, STAKES, SYMBOLS, spinGrid, evaluate, randomCell } from './engine.js';
import { el, fmt } from '../../core/ui.js';

if (!document.getElementById('cardrush-css')) {
  const l = document.createElement('link'); l.id = 'cardrush-css'; l.rel = 'stylesheet';
  l.href = new URL('./cardrush.css', import.meta.url).href; document.head.append(l);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function mount(root, ctx) {
  const { wallet, audio, store, data } = ctx;
  data.history ??= []; data.rounds ??= 0; data.stake = STAKES.includes(data.stake) ? data.stake : STAKES[0];
  const reduce = () => store.get().settings.reduceMotion;
  let busy = false, alive = true, grid = spinGrid();

  const cells = Array.from({ length: SIZE }, () => Array(SIZE));
  const cols = Array.from({ length: SIZE }, (_, c) => el('div', { class: 'reel' },
    Array.from({ length: SIZE }, (_, r) => (cells[r][c] = el('div', { class: 'cell' })))));
  const paint = (r, c, cell) => {
    const s = SYMBOLS[cell.s], n = cells[r][c];
    n.className = 'cell'; n.style.setProperty('--sym', s.color);
    n.textContent = cell.s === 'mult' ? `×${cell.v}` : s.glyph; n.dataset.sym = cell.s;
  };
  const paintAll = () => grid.forEach((row, r) => row.forEach((cell, c) => paint(r, c, cell)));
  paintAll();

  const banner = el('div', { class: 'banner', 'aria-live': 'polite' }, 'Pick a stake and spin.');
  const balance = el('strong', {}); const lastWin = el('strong', {}, '0');
  const stakeBtns = STAKES.map((s) => el('button', { class: 'chip', type: 'button', onclick: () => setStake(s) }, String(s)));
  const spinBtn = el('button', { class: 'btn primary spin', type: 'button', onclick: spin }, 'Spin');
  const refillBtn = el('button', { class: 'btn', type: 'button', hidden: true, onclick() { wallet.refill(); sync(); banner.textContent = 'Points refilled. Good luck.'; } }, 'Refill free points');
  const histBox = el('ol', { class: 'history' });
  const pay = el('ul', { class: 'paytable' }, Object.entries(SYMBOLS).filter(([k]) => !['scatter', 'mult'].includes(k)).map(([k, s]) =>
    el('li', {}, el('span', { style: `color:${s.color}` }, s.glyph), ` ×${(s.pay * 2).toFixed(2)} stake at 4 cells, more with each extra match`)));

  function setStake(s) { if (busy) return; data.stake = s; store.update(() => {}); sync(); }
  function sync() {
    balance.textContent = fmt(wallet.balance());
    stakeBtns.forEach((b) => { const v = +b.textContent; b.classList.toggle('on', v === data.stake); b.setAttribute('aria-pressed', v === data.stake); b.disabled = busy; });
    const poor = !wallet.canAfford(data.stake);
    spinBtn.disabled = busy || poor; refillBtn.hidden = wallet.balance() >= 10;
    if (poor && wallet.balance() >= 10 && !busy) banner.textContent = 'Not enough points for this stake. Choose a lower one.';
  }
  function renderHistory() {
    histBox.replaceChildren(...(data.history.length ? data.history.map((h) => el('li', { class: h.total > h.stake ? 'up' : h.total ? 'even' : 'down' },
      el('span', {}, `Stake ${h.stake}`), el('span', {}, h.total ? `+${fmt(h.total)}` : 'no win'),
      el('small', {}, [h.clusters ? `${h.clusters} match` : '', h.scatter >= 3 ? `${h.scatter} scatter` : '', h.mult > 1 ? `×${h.mult}` : ''].filter(Boolean).join(', '))))
      : [el('li', { class: 'empty' }, 'No rounds yet.')]));
  }

  async function spin() {
    if (busy || !wallet.debit(data.stake, 'CardRush stake')) return;
    busy = true; sync(); banner.textContent = 'Spinning…'; lastWin.textContent = '0'; root.querySelector('.board').classList.remove('dimmed'); audio.play('spin');
    const stake = data.stake; grid = spinGrid(); // outcome is decided before the animation
    const fast = reduce();
    cols.forEach((c) => c.classList.add('spinning'));
    const tick = setInterval(() => { for (let c = 0; c < SIZE; c++) if (cols[c].classList.contains('spinning')) for (let r = 0; r < SIZE; r++) paint(r, c, randomCell()), cells[r][c].classList.add('blur'); }, 70);
    for (let c = 0; c < SIZE && alive; c++) {
      await wait(fast ? 60 : 450 + c * 230);
      cols[c].classList.remove('spinning');
      for (let r = 0; r < SIZE; r++) { paint(r, c, grid[r][c]); cells[r][c].classList.add('land'); }
      audio.play('stop');
    }
    clearInterval(tick); if (!alive) return;
    const res = evaluate(grid, stake);
    if (res.total > 0) wallet.credit(res.total, 'CardRush win');
    data.rounds++; data.history.unshift({ at: Date.now(), stake, total: res.total, clusters: res.clusters.length, scatter: res.scatter.count, mult: res.multiplier });
    data.history.length = Math.min(data.history.length, 10);
    store.update((s) => { if (res.total >= stake * 5) { s.scores.push({ game: ctx.gameId, points: res.total, at: Date.now() }); s.scores.sort((a, b) => b.points - a.points); s.scores.length = Math.min(s.scores.length, 50); } });
    await show(res, stake); busy = false; sync(); renderHistory();
  }

  async function show(res, stake) {
    const mark = (list, cls) => list.forEach(([r, c]) => cells[r][c].classList.add(cls));
    res.clusters.forEach((cl) => mark(cl.cells, 'win')); mark(res.scatter.cells, res.scatter.count >= 3 ? 'scatter' : 'dim');
    if (res.clusters.length) mark(res.mults.map((m) => m.cell), 'mult');
    root.querySelector('.board').classList.toggle('dimmed', res.total > 0);
    if (!res.total) { banner.textContent = 'No match. Try again.'; audio.play('lose'); return; }
    const parts = [];
    if (res.clusters.length) parts.push(`${res.clusters.length} match${res.clusters.length > 1 ? 'es' : ''}`);
    if (res.multiplier > 1) parts.push(`×${res.multiplier} multiplier`);
    if (res.scatter.payout) parts.push(`${res.scatter.count} scatters`);
    banner.textContent = `Win +${fmt(res.total)} (${parts.join(', ')})`; lastWin.textContent = fmt(res.total);
    banner.classList.remove('pop'); void banner.offsetWidth; banner.classList.add('pop');
    audio.play(res.scatter.payout ? 'scatter' : res.total >= stake * 5 ? 'big' : 'win');
    if (!reduce()) await wait(900);
  }
  const keyHandler = (e) => { if (e.code === 'Space' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') { e.preventDefault(); spin(); } };
  document.addEventListener('keydown', keyHandler);
  const unsub = store.subscribe(() => sync());

  root.append(el('div', { class: 'cr' },
    el('div', { class: 'cr-head' }, el('h1', {}, 'CardRush 5×5'), el('a', { class: 'btn', href: '#/games' }, 'All games')),
    el('div', { class: 'cr-main' },
      el('div', { class: 'board' }, ...cols),
      el('aside', { class: 'panel' },
        el('div', { class: 'meters' }, el('div', {}, el('span', {}, 'Points'), balance), el('div', {}, el('span', {}, 'Last win'), lastWin)),
        el('div', { class: 'stake-row', role: 'group', 'aria-label': 'Stake' }, el('span', {}, 'Stake'), ...stakeBtns),
        spinBtn, refillBtn, banner,
        el('details', {}, el('summary', {}, 'How to win'), el('p', {}, '4 or more matching symbols touching side to side win. ✦ Scatters pay anywhere: 3, 4 or 5+ pay ×2, ×10, ×25 of your stake. ×N orbs add together and multiply a matching win.'), pay))),
    el('h2', {}, 'Previous rounds'), histBox, el('p', { class: 'muted' }, 'Virtual points only. Press Space to spin.')));
  sync(); renderHistory();
  return () => { alive = false; document.removeEventListener('keydown', keyHandler); unsub(); };
}
