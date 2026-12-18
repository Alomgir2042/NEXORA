// কার্ডরাশ ৫×৫: UI module. Only talks to the app through the `ctx` it is given.
import { SIZE, STAKES, SYMBOLS, spinGrid, evaluate, randomCell } from './engine.js';
import { el, fmt } from '../../core/ui.js';
import { faceSVG, jokerSVG, multSVG } from '../../core/cardart.js';

if (!document.getElementById('cardrush-css')) {
  const l = document.createElement('link'); l.id = 'cardrush-css'; l.rel = 'stylesheet';
  l.href = new URL('./cardrush.css', import.meta.url).href; document.head.append(l);
}
// Which real card face each game symbol uses.
const CARD = { queen: ['A', 'spade'], knight: ['K', 'heart'], heart: ['Q', 'diamond'], diamond: ['J', 'club'], spade: ['10', 'spade'], club: ['9', 'heart'] };
const NAME = { queen: 'টেক্কা (A♠)', knight: 'সাহেব (K♥)', heart: 'বিবি (Q♦)', diamond: 'গোলাম (J♣)', spade: '১০ (♠)', club: '৯ (♥)' };
const cache = {};
const art = (cell) => (cache[cell.s + (cell.v || '')] ??= cell.s === 'scatter' ? jokerSVG() : cell.s === 'mult' ? multSVG(cell.v) : faceSVG(...CARD[cell.s]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function mount(root, ctx) {
  const { wallet, audio, store, data } = ctx;
  data.history ??= []; data.rounds ??= 0; data.stake = STAKES.includes(data.stake) ? data.stake : STAKES[0];
  const reduce = () => store.get().settings.reduceMotion;
  let busy = false, alive = true, grid = spinGrid();

  const cells = Array.from({ length: SIZE }, () => Array(SIZE));
  const cols = Array.from({ length: SIZE }, (_, c) => el('div', { class: 'reel' },
    Array.from({ length: SIZE }, (_, r) => (cells[r][c] = el('div', { class: 'cell' })))));
  const paint = (r, c, cell) => { const n = cells[r][c]; n.className = 'cell'; n.dataset.sym = cell.s; n.innerHTML = art(cell); };
  grid.forEach((row, r) => row.forEach((cell, c) => paint(r, c, cell)));

  const banner = el('div', { class: 'banner', 'aria-live': 'polite' }, 'বাজি বেছে নিয়ে স্পিন করুন।');
  const balance = el('strong', {}); const lastWin = el('strong', {}, fmt(0));
  const stakeBtns = STAKES.map((s) => el('button', { class: 'chip', type: 'button', onclick: () => setStake(s) }, fmt(s)));
  const spinBtn = el('button', { class: 'btn primary spin', type: 'button', onclick: spin }, 'স্পিন');
  const refillBtn = el('button', { class: 'btn', type: 'button', hidden: true, onclick() { wallet.refill(); sync(); banner.textContent = 'পয়েন্ট ভরে দেওয়া হয়েছে। শুভকামনা!'; } }, 'বিনামূল্যে পয়েন্ট নিন');
  const histBox = el('ol', { class: 'history' });
  const pay = el('ul', { class: 'paytable' }, Object.keys(CARD).reverse().map((k) => {
    const li = el('li', {}); const m = el('span', { class: 'mini' }); m.innerHTML = faceSVG(...CARD[k]);
    li.append(m, el('span', {}, `${NAME[k]}: ৪টিতে ${fmt(+(SYMBOLS[k].pay * 2).toFixed(2))} গুণ বাজি`)); return li;
  }));

  function setStake(s) { if (busy) return; data.stake = s; store.update(() => {}); sync(); }
  function sync() {
    balance.textContent = fmt(wallet.balance());
    stakeBtns.forEach((b, i) => { const on = STAKES[i] === data.stake; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.disabled = busy; });
    const poor = !wallet.canAfford(data.stake);
    spinBtn.disabled = busy || poor; refillBtn.hidden = wallet.balance() >= 10;
    if (poor && wallet.balance() >= 10 && !busy) banner.textContent = 'এই বাজির জন্য পয়েন্ট যথেষ্ট নয়। কম বাজি বেছে নিন।';
  }
  function renderHistory() {
    histBox.replaceChildren(...(data.history.length ? data.history.map((h) => el('li', { class: h.total > h.stake ? 'up' : h.total ? 'even' : 'down' },
      el('span', {}, `বাজি ${fmt(h.stake)}`), el('span', {}, h.total ? `+${fmt(h.total)}` : 'জয় নেই'),
      el('small', {}, [h.clusters ? `${fmt(h.clusters)}টি মিল` : '', h.scatter >= 3 ? `${fmt(h.scatter)}টি জোকার` : '', h.mult > 1 ? `×${fmt(h.mult)}` : ''].filter(Boolean).join(', '))))
      : [el('li', { class: 'empty' }, 'এখনও কোনো রাউন্ড খেলা হয়নি।')]));
  }

  async function spin() {
    if (busy || !wallet.debit(data.stake, 'CardRush stake')) return;
    busy = true; sync(); banner.textContent = 'ঘুরছে…'; lastWin.textContent = fmt(0); root.querySelector('.board').classList.remove('dimmed'); audio.play('spin');
    const stake = data.stake; grid = spinGrid(); // outcome is decided before the animation
    const fast = reduce();
    cols.forEach((c) => c.classList.add('spinning'));
    const tick = setInterval(() => { for (let c = 0; c < SIZE; c++) if (cols[c].classList.contains('spinning')) for (let r = 0; r < SIZE; r++) paint(r, c, randomCell()); }, 80);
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
    if (!res.total) { banner.textContent = 'এবার মিল হয়নি। আবার চেষ্টা করুন।'; audio.play('lose'); return; }
    const parts = [];
    if (res.clusters.length) parts.push(`${fmt(res.clusters.length)}টি মিল`);
    if (res.multiplier > 1) parts.push(`×${fmt(res.multiplier)} মাল্টিপ্লায়ার`);
    if (res.scatter.payout) parts.push(`${fmt(res.scatter.count)}টি জোকার`);
    banner.textContent = `জিতেছেন +${fmt(res.total)} (${parts.join(', ')})`; lastWin.textContent = fmt(res.total);
    banner.classList.remove('pop'); void banner.offsetWidth; banner.classList.add('pop');
    audio.play(res.scatter.payout ? 'scatter' : res.total >= stake * 5 ? 'big' : 'win');
    if (!reduce()) await wait(900);
  }
  const keyHandler = (e) => { if (e.code === 'Space' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') { e.preventDefault(); spin(); } };
  document.addEventListener('keydown', keyHandler);
  const unsub = store.subscribe(() => sync());

  root.append(el('div', { class: 'cr' },
    el('div', { class: 'cr-head' }, el('h1', {}, 'কার্ডরাশ ৫×৫'), el('a', { class: 'btn', href: '#/games' }, 'সব গেম')),
    el('div', { class: 'cr-main' },
      el('div', { class: 'board' }, ...cols),
      el('aside', { class: 'panel' },
        el('div', { class: 'meters' }, el('div', {}, el('span', {}, 'পয়েন্ট'), balance), el('div', {}, el('span', {}, 'শেষ জয়'), lastWin)),
        el('div', { class: 'stake-row', role: 'group', 'aria-label': 'বাজি' }, el('span', {}, 'বাজি'), ...stakeBtns),
        spinBtn, refillBtn, banner,
        el('details', {}, el('summary', {}, 'কীভাবে জিতবেন'),
          el('p', {}, 'পাশাপাশি (ওপর-নিচ বা ডান-বাম) ৪টি বা তার বেশি একই তাস থাকলে জয়। জোকার যেকোনো জায়গায় পড়লে ৩টিতে ×২, ৪টিতে ×১০, ৫টি বা বেশিতে ×২৫ গুণ বাজি পাবেন। ×N তাসগুলো যোগ হয়ে মিলের জয়কে গুণ করে।'), pay))),
    el('h2', {}, 'আগের রাউন্ডগুলো'), histBox, el('p', { class: 'muted' }, 'শুধু ভার্চুয়াল পয়েন্ট। স্পেস চেপেও স্পিন করা যায়।')));
  sync(); renderHistory();
  return () => { alive = false; document.removeEventListener('keydown', keyHandler); unsub(); };
}
