// Playing-card faces drawn as SVG (no image files, no licensing issues).
const RED = '#c4172c', BLK = '#1b1b24';
const PATH = {
  heart: 'M50 92C8 62 0 36 20 20C35 9 48 20 50 31C52 20 65 9 80 20C100 36 92 62 50 92Z',
  diamond: 'M50 4L90 50L50 96L10 50Z',
  spade: 'M50 4C50 4 4 40 11 62C16 79 38 78 46 66C45 80 40 89 31 96L69 96C60 89 55 80 54 66C62 78 84 79 89 62C96 40 50 4 50 4Z',
  club: 'M50 56C50 80 43 90 33 96L67 96C57 90 50 80 50 56ZM50 8A21 21 0 1 0 50 50A21 21 0 1 0 50 8ZM27 38A21 21 0 1 0 27 80A21 21 0 1 0 27 38ZM73 38A21 21 0 1 0 73 80A21 21 0 1 0 73 38Z',
};
const col = (s) => (s === 'heart' || s === 'diamond' ? RED : BLK);
const pip = (s, x, y, size, flip) => `<g transform="translate(${x - size / 2} ${y - size / 2})${flip ? ` rotate(180 ${size / 2} ${size / 2})` : ''} scale(${size / 100})" fill="${col(s)}"><path d="${PATH[s]}"/></g>`;
const wrap = (inner, defs = '') => `<svg viewBox="0 0 100 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${defs}${inner}</svg>`;
const base = '<rect x="1.5" y="1.5" width="97" height="137" rx="9" fill="#fbf8f0" stroke="#bdb59b" stroke-width="1.5"/>';
const LAY = { 9: [[32,30],[68,30],[32,52],[68,52],[32,88],[68,88],[32,110],[68,110],[50,70]],
  10: [[32,30],[68,30],[32,52],[68,52],[32,88],[68,88],[32,110],[68,110],[50,41],[50,99]] };

export function faceSVG(rank, suit) {
  const c = col(suit), fs = rank === '10' ? 15 : 18;
  const corner = `<text x="12" y="21" font-family="Georgia,serif" font-weight="700" font-size="${fs}" fill="${c}" text-anchor="middle">${rank}</text>${pip(suit, 12, 32, 11)}`;
  let mid;
  if (rank === 'A') mid = pip(suit, 50, 70, 54);
  else if (LAY[rank]) mid = LAY[rank].map(([x, y]) => pip(suit, x, y, 19, y > 70)).join('');
  else mid = `<rect x="22" y="26" width="56" height="88" rx="5" fill="${c}" fill-opacity=".07" stroke="${c}" stroke-width="1.6"/>
    <text x="50" y="82" font-family="Georgia,serif" font-weight="700" font-size="50" fill="${c}" text-anchor="middle">${rank}</text>
    ${pip(suit, 50, 42, 20)}${pip(suit, 50, 98, 20, true)}`;
  return wrap(`${base}${corner}<g transform="rotate(180 50 70)">${corner}</g>${mid}`);
}
export function jokerSVG() {
  return wrap(`<rect x="1.5" y="1.5" width="97" height="137" rx="9" fill="url(#j)" stroke="#e8b84a" stroke-width="2.5"/>
    <path d="M50 28L58 54L86 54L63 70L72 96L50 80L28 96L37 70L14 54L42 54Z" fill="#ffd45e" stroke="#fff3c4" stroke-width="1.5"/>
    <text x="50" y="118" font-family="Georgia,serif" font-weight="700" font-size="15" fill="#ffe9a3" text-anchor="middle" letter-spacing="2">JOKER</text>`,
    '<defs><linearGradient id="j" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a2fb8"/><stop offset="1" stop-color="#1c3f9e"/></linearGradient></defs>');
}
export function multSVG(v) {
  return wrap(`<rect x="1.5" y="1.5" width="97" height="137" rx="9" fill="#12302a" stroke="#e8b84a" stroke-width="3"/>
    <rect x="9" y="9" width="82" height="122" rx="6" fill="none" stroke="#e8b84a" stroke-opacity=".5" stroke-dasharray="4 4"/>
    <text x="50" y="84" font-family="Georgia,serif" font-weight="800" font-size="40" fill="#ffd45e" text-anchor="middle">×${v}</text>`);
}
