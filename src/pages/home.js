import { games } from '../games/registry.js';
import { el } from '../core/ui.js';
import { cardImg } from '../core/cardimg.js';
import { gameCard } from './games.js';
export default {
  title: 'হোম',
  mount(root) {
    const g = games[0];
    const fan = [cardImg('A', 'spade'), cardImg('K', 'heart'), cardImg('Q', 'diamond'), cardImg('J', 'club')].map((svg, i) => { const d = el('span', { class: `fan f${i}` }); d.innerHTML = svg; return d; });
    root.append(
      el('section', { class: 'hero' },
        el('div', {},
          el('h1', {}, 'তাসের টেবিলে খেলুন, পয়েন্ট জমান'),
          el('p', { class: 'lede' }, 'NEXORA একটি আর্কেড গেমের সংগ্রহ, যেখানে খেলা হয় ভার্চুয়াল পয়েন্টে। এখানে আসল টাকা লাগে না, জেতাও যায় না।'),
          el('a', { class: 'btn primary big', href: `#/play/${g.id}` }, `${g.title} খেলুন`)),
        el('div', { class: 'hero-cards', 'aria-hidden': 'true' }, fan)),
      el('h2', {}, 'গেম লবি'),
      el('div', { class: 'grid' }, games.map(gameCard)));
  },
};
