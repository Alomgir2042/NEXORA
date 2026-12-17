import { store } from '../core/store.js';
import { wallet } from '../services/wallet.js';
import { el, fmt } from '../core/ui.js';
export default {
  title: 'Profile',
  mount(root) {
    const s = store.get();
    const input = el('input', { id: 'pname', value: s.profile.name, maxlength: 20 });
    const msg = el('span', { class: 'muted', 'aria-live': 'polite' });
    const rounds = Object.values(s.games).reduce((n, g) => n + (g.rounds || 0), 0);
    root.append(el('h1', {}, 'Profile'),
      el('div', { class: 'card form' },
        el('label', { for: 'pname' }, 'Display name'), input,
        el('button', { class: 'btn', onclick() {
          const v = input.value.trim().slice(0, 20); if (!v) { msg.textContent = 'Enter a name first.'; return; }
          store.update((st) => { st.profile.name = v; }); msg.textContent = 'Saved.';
        } }, 'Save name'), msg),
      el('div', { class: 'stats' },
        stat('Virtual points', fmt(wallet.balance())), stat('Rounds played', fmt(rounds)),
        stat('Best win', fmt(Math.max(0, ...s.scores.map((x) => x.points))))),
      el('p', { class: 'muted' }, 'Accounts and sign-in are not part of this phase. Your data stays in this browser.'));
  },
};
const stat = (k, v) => el('div', { class: 'stat' }, el('strong', {}, v), el('span', {}, k));
