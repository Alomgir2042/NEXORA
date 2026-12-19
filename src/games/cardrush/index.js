// কার্ডরাশ ৫×৫: UI module. Talks to the app only through the `ctx` it is given.
import { ROWS, COLS, STAKES, PAY, LADDER, FREE_LADDER, playRound, randomCell } from './engine.js';
import { el, fmt } from '../../core/ui.js';
import { tileSVG } from './tiles.js';

if (!document.getElementById('cardrush-css')) {
  const l = document.createElement('link'); l.id = 'cardrush-css'; l.rel = 'stylesheet';
  l.href = new URL('./cardrush.css', import.meta.url).href; document.head.append(l);
}
const NAME = { ace: 'টেক্কা (A♠)', king: 'সাহেব (K♥)', queen: 'বিবি (Q♦)', jack: 'গোলাম (J♣)', heart: '১০ (♥)', diamond: '১০ (♦)', spade: '১০ (♠)', club: '১০ (♣)' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function mount(root, ctx) {
  const { wallet, audio, store, data } = ctx;
  data.history ??= []; data.rounds ??= 0; data.stake = STAKES.includes(data.stake) ? data.stake : STAKES[0];
  let busy = false, alive = true, turbo = false, freeLeft = 0, grid = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, (_, c) => randomCell(Math.random, c)));
  const fast = () => turbo || store.get().settings.reduceMotion;
  const T = (n, f = 0.15) => wait(fast() ? Math.max(30, n * f) : n);

  const cells = Array.from({ length: ROWS }, () => Array(COLS));
  const cols = Array.from({ length: COLS }, (_, c) => el('div', { class: 'reel' }, Array.from({ length: ROWS }, (_, r) => (cells[r][c] = el('div', { class: 'cell' })))));
  const paint = (r, c, cell, land = false) => { const n = cells[r][c]; n.className = cell.g ? 'cell golden' : 'cell'; n.dataset.sym = cell.s; n.innerHTML = tileSVG(cell.s); if (land) { n.style.animationDelay = `${r * 30}ms`; n.classList.add('land'); } else n.style.animationDelay = ''; };
  const paintAll = (g, land) => g.forEach((row, r) => row.forEach((cell, c) => paint(r, c, cell, land)));
  paintAll(grid);

  const board = el('div', { class: 'board' }, ...cols);
  const combo = el('div', { class: 'combo', hidden: true });
  const ladderEls = LADDER.map((_, i) => el('span', { class: 'rung' }, '×1'));
  const ladderBar = el('div', { class: 'ladder', 'aria-label': 'মাল্টিপ্লায়ার ধাপ' }, ladderEls);
  const banner = el('div', { class: 'banner', 'aria-live': 'polite' }, 'বাজি বেছে নিয়ে স্পিন করুন।');
  const freeBar = el('div', { class: 'freebar', hidden: true });
  const winEl = el('strong', {}, fmt(0)), balEl = el('strong', {}), betEl = el('strong', {});
  const minus = el('button', { class: 'round', type: 'button', 'aria-label': 'বাজি কমান', onclick: () => bump(-1) }, '−');
  const plus = el('button', { class: 'round', type: 'button', 'aria-label': 'বাজি বাড়ান', onclick: () => bump(1) }, '+');
  const spinBtn = el('button', { class: 'spinbtn', type: 'button', 'aria-label': 'স্পিন', onclick: spin }, el('span', {}, '↻'));
  const turboBtn = el('button', { class: 'chip', type: 'button', 'aria-pressed': 'false', onclick() { turbo = !turbo; turboBtn.classList.toggle('on', turbo); turboBtn.setAttribute('aria-pressed', turbo); } }, '⚡ দ্রুত');
  const refillBtn = el('button', { class: 'btn', type: 'button', hidden: true, onclick() { wallet.refill(); sync(); banner.textContent = 'পয়েন্ট ভরে দেওয়া হয়েছে। শুভকামনা!'; } }, 'বিনামূল্যে পয়েন্ট নিন');
  const histBox = el('ol', { class: 'history' });
  const pay = el('ul', { class: 'paytable' }, ['ace', 'king', 'queen', 'jack', 'heart', 'diamond', 'spade', 'club'].map((k) => {
    const li = el('li', {}); const m = el('span', { class: 'mini' }); m.innerHTML = tileSVG(k);
    li.append(m, el('span', {}, `${NAME[k]}: ৩টি ×${fmt(PAY[k][0])}, ৪টি ×${fmt(PAY[k][1])}, ৫টি ×${fmt(PAY[k][2])}`)); return li;
  }));

  function bump(d) { if (busy) return; const i = STAKES.indexOf(data.stake) + d; if (i < 0 || i >= STAKES.length) return; data.stake = STAKES[i]; store.update(() => {}); sync(); }
  function setLadder(level, free) {
    const lad = free ? FREE_LADDER : LADDER;
    ladderEls.forEach((e, i) => { e.textContent = `×${fmt(lad[i])}`; e.classList.toggle('on', level === i); e.classList.toggle('done', level > i); });
  }
  function sync() {
    balEl.textContent = fmt(wallet.balance()); betEl.textContent = fmt(data.stake);
    const i = STAKES.indexOf(data.stake); minus.disabled = busy || i === 0; plus.disabled = busy || i === STAKES.length - 1;
    const poor = !wallet.canAfford(data.stake);
    spinBtn.disabled = busy || poor; refillBtn.hidden = wallet.balance() >= STAKES[0];
    if (poor && wallet.balance() >= STAKES[0] && !busy) banner.textContent = 'এই বাজির জন্য পয়েন্ট যথেষ্ট নয়। কম বাজি বেছে নিন।';
  }
  function renderHistory() {
    histBox.replaceChildren(...(data.history.length ? data.history.map((h) => el('li', { class: h.total > h.stake ? 'up' : h.total ? 'even' : 'down' },
      el('span', {}, `${h.free ? 'ফ্রি স্পিন' : `বাজি ${fmt(h.stake)}`}`), el('span', {}, h.total ? `+${fmt(h.total)}` : 'জয় নেই'),
      el('small', {}, [h.combos ? `${fmt(h.combos)} কম্বো` : '', h.scatter >= 3 ? `${fmt(h.scatter)}টি স্ক্যাটার` : ''].filter(Boolean).join(', ') || '—')))
      : [el('li', { class: 'empty' }, 'এখনও কোনো রাউন্ড খেলা হয়নি।')]));
  }

  async function spin() {
    if (busy) return;
    if (!wallet.debit(data.stake, 'CardRush stake')) return;
    busy = true; sync();
    await runRound(false);
    while (freeLeft > 0 && alive) { freeLeft--; await runRound(true); }
    freeBar.hidden = true; busy = false; if (alive) { setLadder(-1, false); sync(); }
  }

  async function runRound(free) {
    const stake = data.stake, res = playRound(undefined, stake, free); // outcome decided first
    let running = 0;
    winEl.textContent = fmt(0); board.classList.remove('dimmed'); setLadder(-1, free); audio.play('spin');
    banner.textContent = free ? `ফ্রি স্পিন চলছে… (বাকি ${fmt(freeLeft)}টি)` : 'ঘুরছে…';
    cols.forEach((c) => c.classList.add('spinning'));
    const tick = setInterval(() => { for (let c = 0; c < COLS; c++) if (cols[c].classList.contains('spinning')) for (let r = 0; r < ROWS; r++) paint(r, c, randomCell(Math.random, c)); }, 80);
    for (let c = 0; c < COLS && alive; c++) {
      await T(450 + c * 230, 0.12); cols[c].classList.remove('spinning');
      for (let r = 0; r < ROWS; r++) paint(r, c, res.first[r][c], true);
      audio.play('stop');
    }
    clearInterval(tick); if (!alive) return;
    if (res.scatter.count >= 3) res.scatter.cells.forEach(([r, c]) => cells[r][c].classList.add('scatter'));

    for (let i = 0; i < res.steps.length && alive; i++) { // tumbles
      const st = res.steps[i]; running += st.win;
      const key = (r, c) => r * COLS + c, conv = new Set(st.converted.map(([r, c]) => key(r, c)));
      const hit = new Set(st.wins.flatMap((w) => w.cells.map(([r, c]) => key(r, c))));
      setLadder(i, free); hit.forEach((k) => cells[Math.floor(k / COLS)][k % COLS].classList.add('win'));
      board.classList.add('dimmed'); winEl.textContent = fmt(running);
      combo.hidden = false; combo.innerHTML = ''; combo.append(el('span', {}, `কম্বো ${fmt(i + 1)}`), el('b', {}, `+${fmt(st.win)}`), el('i', {}, `×${fmt(st.mult)}`));
      combo.classList.remove('pop'); void combo.offsetWidth; combo.classList.add('pop');
      audio.play(st.win >= stake * 3 ? 'big' : 'win'); await T(850);
      hit.forEach((k) => cells[Math.floor(k / COLS)][k % COLS].classList.add(conv.has(k) ? 'flip' : 'burst')); await T(400);
      combo.hidden = true; board.classList.remove('dimmed');
      st.next.forEach((row, r) => row.forEach((cell, c) => {
        if (cell === st.grid[r][c]) { cells[r][c].classList.remove('win'); return; }
        paint(r, c, cell, !conv.has(key(r, c))); if (conv.has(key(r, c))) cells[r][c].classList.add('joker-in');
      }));
      await T(500);
    }
    if (!alive) return;
    if (res.scatter.count >= 3) { freeLeft += res.freeAward; audio.play('scatter'); freeBar.hidden = false; }
    freeBar.textContent = `ফ্রি স্পিন বাকি: ${fmt(freeLeft)}`;
    if (res.total > 0) wallet.credit(res.total, free ? 'CardRush free-spin win' : 'CardRush win');
    data.rounds++; data.history.unshift({ at: Date.now(), stake, total: res.total, combos: res.steps.length, scatter: res.scatter.count, free });
    data.history.length = Math.min(data.history.length, 10);
    store.update((s) => { if (res.total >= stake * 5) { s.scores.push({ game: ctx.gameId, points: res.total, at: Date.now() }); s.scores.sort((a, b) => b.points - a.points); s.scores.length = Math.min(s.scores.length, 50); } });
    banner.textContent = res.total ? `জিতেছেন +${fmt(res.total)}${res.steps.length > 1 ? ` (${fmt(res.steps.length)} কম্বো)` : ''}` : 'এবার মিল হয়নি।';
    if (res.freeAward) banner.textContent += ` · ${fmt(res.freeAward)}টি ফ্রি স্পিন পেলেন!`;
    if (!res.total) audio.play('lose');
    renderHistory(); await T(res.freeAward ? 1400 : 500);
  }

  const keyHandler = (e) => { if (e.code === 'Space' && !['BUTTON', 'INPUT'].includes(e.target.tagName)) { e.preventDefault(); spin(); } };
  document.addEventListener('keydown', keyHandler);
  const unsub = store.subscribe(() => sync());

  const sheet = (title, ...kids) => { const sh = el('div', { class: 'sheet', hidden: true }, el('div', { class: 'sheet-box' },
    el('div', { class: 'sheet-head' }, el('h2', {}, title), el('button', { class: 'btn', type: 'button', onclick: () => { sh.hidden = true; } }, 'বন্ধ করুন')), ...kids)); return sh; };
  const rulesSheet = sheet('কীভাবে জিতবেন',
    el('p', {}, '৫ রিল × ৪ সারি, মোট ১,০২৪ উপায়ে জেতা যায়। বাম দিকের প্রথম রিল থেকে ডানে পরপর অন্তত ৩টি রিলে একই তাস থাকলে জয়। একই রিলে কয়টা তাস আছে সেটাও জয়ের উপায় বাড়ায়।'),
    el('p', {}, 'জেতা তাসগুলো ফেটে যায়, ওপর থেকে নতুন তাস পড়ে, আর পরপর জিতলে কম্বো মাল্টিপ্লায়ার ×১ → ×২ → ×৩ → ×৫ হয়। কোনো ধাপে জয় না হলে রাউন্ড শেষ, আর মাল্টিপ্লায়ার আবার ×১।'),
    el('p', {}, 'মাঝের তিন রিলে (২, ৩, ৪) সোনালি তাস আসে। সোনালি তাস জয়ের অংশ হলে ফাটে না, জোকারে বদলে যায়। জোকার যেকোনো সাধারণ তাসের বদলে কাজ করে, স্ক্যাটার বাদে।'),
    el('p', {}, 'যেকোনো জায়গায় ৩টি স্ক্যাটার পড়লে ১০টি ফ্রি স্পিন (৪টিতে ১২, ৫টিতে ১৪)। ফ্রি স্পিনে মাল্টিপ্লায়ার দ্বিগুণ: ×২ → ×৪ → ×৬ → ×১০। ফ্রি স্পিনে ৩টি স্ক্যাটারে আরও ৫টি।'),
    pay,
    el('p', { class: 'muted' }, 'শুধু ভার্চুয়াল পয়েন্ট। স্পেস চেপেও স্পিন করা যায়।'));
  const histSheet = sheet('আগের রাউন্ডগুলো', histBox);
  const openSheet = (sh) => { rulesSheet.hidden = true; histSheet.hidden = true; sh.hidden = false; };
  document.body.classList.add('cr-playing'); // one-screen mobile layout (see cardrush.css)

  root.append(el('div', { class: 'cr' },
    el('div', { class: 'cab' },
      el('div', { class: 'toprow' }, el('a', { class: 'back', href: '#/games', 'aria-label': 'সব গেম' }, '←'), ladderBar),
      el('div', { class: 'stage' }, el('div', { class: 'boardwrap' }, board, combo, freeBar)),
      banner,
      el('div', { class: 'deck' },
        el('div', { class: 'bet' }, el('span', {}, 'বাজি'), el('div', { class: 'bet-row' }, minus, betEl, plus)),
        spinBtn,
        el('div', { class: 'winbox' }, el('span', {}, 'জয়'), winEl)),
      el('div', { class: 'foot-row' }, el('div', { class: 'pts' }, el('span', {}, 'পয়েন্ট '), balEl), turboBtn,
        el('button', { class: 'chip', type: 'button', onclick: () => openSheet(rulesSheet) }, 'নিয়ম'),
        el('button', { class: 'chip', type: 'button', onclick: () => openSheet(histSheet) }, 'ইতিহাস'), refillBtn)),
    rulesSheet, histSheet));
  setLadder(-1, false); sync(); renderHistory();
  return () => { alive = false; document.body.classList.remove('cr-playing'); document.removeEventListener('keydown', keyHandler); unsub(); };
}
