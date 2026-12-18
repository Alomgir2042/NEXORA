// UI smoke test in jsdom: routes render, the game is playable end to end.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[^>]*><\/script>/, '');
const dom = new JSDOM(html, { url: 'http://localhost/#/home', pretendToBeVisual: true });
const w = dom.window;
w.localStorage.setItem('nexora.v1', JSON.stringify({ settings: { sound: false, volume: 0.5, reduceMotion: true } }));
Object.assign(globalThis, { document: w.document, location: w.location, localStorage: w.localStorage, addEventListener: w.addEventListener.bind(w), HTMLElement: w.HTMLElement });
const errors = []; const ce = console.error; console.error = (...a) => { errors.push(a); ce(...a); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const go = async (h) => { w.location.hash = h; await sleep(120); };
const view = () => w.document.getElementById('view');

const { store } = await import('../src/core/store.js');
store.update((st) => { st.settings.sound = false; st.settings.reduceMotion = true; }); // fast animations for the test
await import('../src/main.js'); await sleep(100);
assert.match(view().textContent, /গেম লবি/); console.log('  ok home renders');
for (const [h, re] of [['#/games', /কার্ডরাশ/], ['#/leaderboard', /লিডারবোর্ড/], ['#/profile', /প্রদর্শন নাম/], ['#/settings', /সাউন্ড ইফেক্ট/]]) { await go(h); assert.match(view().textContent, re); console.log('  ok route', h); }

await go('#/play/cardrush');
assert.equal(view().querySelectorAll('.cell').length, 25); assert.equal(view().querySelectorAll('.cell img, .cell svg').length, 25, 'every cell shows a card image'); console.log('  ok 5x5 board of card images rendered');
const bal = () => +[...w.document.getElementById('wallet').textContent].map((ch) => { const i = '০১২৩৪৫৬৭৮৯'.indexOf(ch); return i >= 0 ? i : /\d/.test(ch) ? ch : ''; }).join('');
const before = bal();
view().querySelector('.spinbtn').click(); await sleep(60);
assert.ok(bal() <= before - 10 + 0, 'stake debited'); assert.ok(view().querySelector('.spinbtn').disabled, 'spin locked while spinning');
for (let i = 0; i < 80 && view().querySelector('.spinbtn').disabled; i++) await sleep(150);
assert.ok(view().querySelectorAll('.history li:not(.empty)').length >= 1); assert.ok(!view().querySelector('.spinbtn').disabled);
console.log('  ok spin round completed, balance', before, '->', bal());
for (let i = 0; i < 4; i++) { for (let k = 0; k < 80 && view().querySelector('.spinbtn').disabled; k++) await sleep(150); view().querySelector('.spinbtn').click(); await sleep(100); }
for (let k = 0; k < 120 && view().querySelector('.spinbtn').disabled; k++) await sleep(150);
assert.ok(view().querySelectorAll('.history li:not(.empty)').length >= 4); console.log('  ok history grows');
await go('#/play/nope'); assert.match(view().textContent, /কিছু একটা ভুল/); console.log('  ok unknown game is contained');
await go('#/home'); assert.match(view().textContent, /গেম লবি/);
assert.equal(errors.filter((e) => !String(e[0]).includes('Game not found')).length, 0, 'unexpected console errors');
console.log('  ok no unexpected errors');
