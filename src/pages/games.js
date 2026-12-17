import { games } from '../games/registry.js';
import { el } from '../core/ui.js';
export function gameCard(g) {
  return el('article', { class: 'card game-card', style: `--accent:${g.accent}` },
    el('div', { class: 'glyph-row', 'aria-hidden': 'true' }, g.glyphs.map((x) => el('span', {}, x))),
    el('h3', {}, g.title), el('p', {}, g.tagline),
    el('a', { class: 'btn primary', href: `#/play/${g.id}` }, 'Play'));
}
export default {
  title: 'Games',
  mount(root) {
    root.append(el('h1', {}, 'Games'), el('div', { class: 'grid' }, games.map(gameCard)),
      el('p', { class: 'muted' }, 'More games will appear here as they are added.'));
  },
};
