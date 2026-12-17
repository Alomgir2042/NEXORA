import { store } from './core/store.js';
import { wallet } from './services/wallet.js';
import { getGame } from './games/registry.js';
import { audio } from './services/audio.js';
import { el, fmt } from './core/ui.js';
import home from './pages/home.js';
import games from './pages/games.js';
import leaderboard from './pages/leaderboard.js';
import profile from './pages/profile.js';
import settings from './pages/settings.js';

const pages = { home, games, leaderboard, profile, settings };
const view = document.getElementById('view');
let cleanup = null, token = 0;

const renderWallet = () => { document.getElementById('wallet').textContent = `${fmt(wallet.balance())} pts`; };
store.subscribe(renderWallet); renderWallet();
document.documentElement.classList.toggle('reduce', store.get().settings.reduceMotion);

async function route() {
  const my = ++token;
  const [, name = 'home', arg] = location.hash.replace(/^#/, '').split('/');
  try { cleanup?.(); } catch (e) { console.error(e); }
  cleanup = null; view.replaceChildren();
  document.querySelectorAll('#nav a').forEach((a) => {
    const on = a.dataset.route === (name === 'play' ? 'games' : name);
    a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  try {
    if (name === 'play') {
      const g = getGame(arg); if (!g) throw new Error('Game not found');
      document.title = `${g.title} · NEXORA`;
      const mod = await g.load(); if (my !== token) return;
      const host = el('div', { class: 'game-host' }); view.append(host);
      // Games receive only a narrow, stable context. They never touch other games.
      const ret = await mod.mount(host, { wallet, audio, store, gameId: g.id, data: store.game(g.id) });
      cleanup = typeof ret === 'function' ? ret : null;
    } else {
      const p = pages[name] ?? home; document.title = `${p.title} · NEXORA`;
      cleanup = (await p.mount(view)) ?? null;
    }
  } catch (err) { // a failing game/page shows an error panel; the rest of the app keeps working
    console.error(err); view.replaceChildren(el('div', { class: 'card' }, el('h1', {}, 'Something went wrong'),
      el('p', {}, 'This section could not load. The rest of NEXORA still works.'), el('a', { class: 'btn', href: '#/home' }, 'Back to home')));
  }
  view.focus({ preventScroll: true });
}
addEventListener('hashchange', route);
document.addEventListener('click', (e) => { if (e.target.closest('.btn,#nav a')) audio.play('click'); });
route();
