import { store } from '../core/store.js';
import { getGame } from '../games/registry.js';
import { el, fmt } from '../core/ui.js';
export default {
  title: 'লিডারবোর্ড',
  mount(root) {
    const { scores, profile } = store.get();
    const top = [...scores].sort((a, b) => b.points - a.points).slice(0, 10);
    root.append(el('h1', {}, 'লিডারবোর্ড'),
      el('p', { class: 'muted' }, 'এই ডিভাইসে আপনার সেরা জয়গুলো। অ্যাকাউন্ট চালু হলে সবার লিডারবোর্ড আসবে।'));
    if (!top.length) return root.append(el('p', { class: 'empty' }, 'এখনও কোনো জয় নেই। একটি রাউন্ড খেলে প্রথম স্কোর করুন।'));
    root.append(el('div', { class: 'scroll' }, el('table', { class: 'table' },
      el('thead', {}, el('tr', {}, ['অবস্থান', 'খেলোয়াড়', 'গেম', 'জয়', 'তারিখ'].map((h) => el('th', {}, h)))),
      el('tbody', {}, top.map((s, i) => el('tr', {},
        el('td', {}, fmt(i + 1)), el('td', {}, profile.name), el('td', {}, getGame(s.game)?.title ?? s.game),
        el('td', {}, fmt(s.points)), el('td', {}, new Date(s.at).toLocaleDateString('bn-BD'))))))));
  },
};
