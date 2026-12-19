// Virtual points wallet. VIRTUAL ONLY: no payments, deposits or withdrawals exist
// or are planned for this phase. Future accounts can swap the storage behind this API.
import { store } from '../core/store.js';
export const START_POINTS = 10000;
export const wallet = {
  balance: () => store.get().wallet.balance,
  canAfford: (n) => store.get().wallet.balance >= n,
  debit(n, note = '') {
    if (!Number.isInteger(n) || n <= 0 || !wallet.canAfford(n)) return false;
    store.update((s) => { s.wallet.balance -= n; log(s, -n, note); });
    return true;
  },
  credit(n, note = '') {
    if (!Number.isInteger(n) || n <= 0) return false;
    store.update((s) => { s.wallet.balance += n; log(s, n, note); });
    return true;
  },
  refill() { // free virtual top-up, only when nearly out
    if (wallet.balance() >= 100) return false;
    store.update((s) => { s.wallet.balance = START_POINTS; log(s, START_POINTS, 'free refill'); });
    return true;
  },
};
function log(s, delta, note) {
  s.wallet.ledger.unshift({ delta, note, at: Date.now() });
  s.wallet.ledger.length = Math.min(s.wallet.ledger.length, 50);
}
