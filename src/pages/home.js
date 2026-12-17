import { games } from '../games/registry.js';
import { el } from '../core/ui.js';
import { gameCard } from './games.js';
export default {
  title: 'Home',
  mount(root) {
    const g = games[0];
    root.append(
      el('section', { class: 'hero' },
        el('div', {},
          el('h1', {}, 'Play the table. Keep the points.'),
          el('p', { class: 'lede' }, 'NEXORA is a collection of arcade games played with virtual points. Nothing here costs or pays real money.'),
          el('a', { class: 'btn primary', href: `#/play/${g.id}` }, `Play ${g.title}`)),
        el('div', { class: 'hero-cards', 'aria-hidden': 'true' },
          ...['♠', '♥', '♛', '✦'].map((s, i) => el('span', { class: `fan f${i}` }, s)))),
      el('h2', {}, 'Game lobby'),
      el('div', { class: 'grid' }, games.map(gameCard)));
  },
};
