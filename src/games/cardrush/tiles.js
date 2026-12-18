// Reel artwork: real card pictures from the supplied card sheet, plus a drawn SCATTER coin.
import { cardImg } from '../../core/cardimg.js';
// Which card each game symbol shows.
export const CARD = {
  ace: ['A', 'spade'], king: ['K', 'heart'], queen: ['Q', 'diamond'], jack: ['J', 'club'],
  heart: ['10', 'heart'], diamond: ['10', 'diamond'], spade: ['10', 'spade'], club: ['10', 'club'],
};
const COIN = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="co" cx=".4" cy=".35"><stop offset="0" stop-color="#fff0a0"/><stop offset=".6" stop-color="#f2b827"/><stop offset="1" stop-color="#b87a0e"/></radialGradient></defs><circle cx="50" cy="46" r="38" fill="url(#co)" stroke="#8a5a00" stroke-width="3"/><circle cx="50" cy="46" r="28" fill="none" stroke="#fff3b0" stroke-width="2.5"/><text x="50" y="62" font-family="Georgia,serif" font-weight="800" font-size="44" fill="#8a4b00" text-anchor="middle">S</text><rect x="4" y="74" width="92" height="19" rx="5" fill="#c4172c" stroke="#ffd45e" stroke-width="2"/><text x="50" y="88" font-family="Georgia,serif" font-weight="800" font-size="12.5" fill="#fff" text-anchor="middle" letter-spacing="1">SCATTER</text></svg>`;
export const tileSVG = (id) => (id === 'scatter' ? COIN : cardImg(...CARD[id])); // returns HTML for the cell
