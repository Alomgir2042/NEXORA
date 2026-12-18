import { games } from '../games/registry.js';
import { el } from '../core/ui.js';
import { cardImg } from '../core/cardimg.js';
export function gameCard(g) {
  return el('article', { class: 'card game-card' },
    el('div', { class: 'mini-cards', 'aria-hidden': 'true' }, ...g.preview.map(([r, s]) => { const d = el('span', { class: 'mini' }); d.innerHTML = cardImg(r, s); return d; })),
    el('h3', {}, g.title), el('p', {}, g.tagline),
    el('a', { class: 'btn primary', href: `#/play/${g.id}` }, 'খেলুন'));
}
export default {
  title: 'গেমস',
  mount(root) {
    root.append(el('h1', {}, 'গেমস'), el('div', { class: 'grid' }, games.map(gameCard)),
      el('p', { class: 'muted' }, 'নতুন গেম যোগ হলে এখানেই দেখা যাবে।'));
  },
};
