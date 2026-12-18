import { store } from '../core/store.js';
import { wallet } from '../services/wallet.js';
import { el, fmt } from '../core/ui.js';
const stat = (k, v) => el('div', { class: 'stat' }, el('strong', {}, v), el('span', {}, k));
export default {
  title: 'প্রোফাইল',
  mount(root) {
    const s = store.get();
    const input = el('input', { id: 'pname', value: s.profile.name, maxlength: 20 });
    const msg = el('span', { class: 'muted', 'aria-live': 'polite' });
    const rounds = Object.values(s.games).reduce((n, g) => n + (g.rounds || 0), 0);
    root.append(el('h1', {}, 'প্রোফাইল'),
      el('div', { class: 'card form' },
        el('label', { for: 'pname' }, 'প্রদর্শন নাম'), input,
        el('button', { class: 'btn', onclick() {
          const v = input.value.trim().slice(0, 20); if (!v) { msg.textContent = 'আগে একটি নাম লিখুন।'; return; }
          store.update((st) => { st.profile.name = v; }); msg.textContent = 'সংরক্ষিত হয়েছে।';
        } }, 'নাম সংরক্ষণ করুন'), msg),
      el('div', { class: 'stats' }, stat('ভার্চুয়াল পয়েন্ট', fmt(wallet.balance())), stat('খেলা রাউন্ড', fmt(rounds)),
        stat('সেরা জয়', fmt(Math.max(0, ...s.scores.map((x) => x.points))))),
      el('p', { class: 'muted' }, 'এখনও সাইন-ইন নেই। আপনার তথ্য এই ব্রাউজারেই থাকে।'));
  },
};
