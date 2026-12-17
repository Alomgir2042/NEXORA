import { store } from '../core/store.js';
import { getGame } from '../games/registry.js';
import { el, fmt } from '../core/ui.js';
export default {
  title: 'Leaderboard',
  mount(root) {
    const { scores, profile } = store.get();
    const top = [...scores].sort((a, b) => b.points - a.points).slice(0, 10);
    root.append(el('h1', {}, 'Leaderboard'),
      el('p', { class: 'muted' }, 'Your best wins on this device. Shared leaderboards arrive with player accounts.'));
    if (!top.length) return root.append(el('p', { class: 'empty' }, 'No wins yet. Play a round to set your first score.'));
    root.append(el('table', { class: 'table' },
      el('thead', {}, el('tr', {}, ['Rank', 'Player', 'Game', 'Win', 'When'].map((h) => el('th', {}, h)))),
      el('tbody', {}, top.map((s, i) => el('tr', {},
        el('td', {}, i + 1), el('td', {}, profile.name), el('td', {}, getGame(s.game)?.title ?? s.game),
        el('td', {}, fmt(s.points)), el('td', {}, new Date(s.at).toLocaleDateString()))))));
  },
};
