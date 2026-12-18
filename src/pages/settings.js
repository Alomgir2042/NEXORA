import { store } from '../core/store.js';
import { audio } from '../services/audio.js';
import { el } from '../core/ui.js';
export default {
  title: 'সেটিংস',
  mount(root) {
    const s = store.get().settings;
    const sound = el('input', { type: 'checkbox', id: 'snd', checked: s.sound, onchange: (e) => { store.update((st) => { st.settings.sound = e.target.checked; }); audio.play('click'); } });
    const vol = el('input', { type: 'range', id: 'vol', min: 0, max: 1, step: 0.05, value: s.volume, oninput: (e) => store.update((st) => { st.settings.volume = +e.target.value; }), onchange: () => audio.play('win') });
    const mo = el('input', { type: 'checkbox', id: 'mo', checked: s.reduceMotion, onchange: (e) => store.update((st) => { st.settings.reduceMotion = e.target.checked; document.documentElement.classList.toggle('reduce', e.target.checked); }) });
    const reset = el('button', { class: 'btn danger', onclick() {
      if (reset.dataset.arm) { store.reset(); location.hash = '#/home'; location.reload(); return; }
      reset.dataset.arm = 1; reset.textContent = 'আবার ক্লিক করলে সব তথ্য মুছে যাবে';
    } }, 'স্থানীয় তথ্য মুছুন');
    root.append(el('h1', {}, 'সেটিংস'), el('div', { class: 'card form' },
      el('label', { for: 'snd' }, 'শব্দ ও সাউন্ড ইফেক্ট'), sound,
      el('label', { for: 'vol' }, 'ভলিউম'), vol,
      el('label', { for: 'mo' }, 'অ্যানিমেশন কমান'), mo, reset));
  },
};
