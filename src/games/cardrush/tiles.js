// Reel artwork: real card pictures from the supplied sheet, the SCATTER logo, and a drawn JOKER card.
import { cardImg } from '../../core/cardimg.js';
export const CARD = {
  ace: ['A', 'spade'], king: ['K', 'heart'], queen: ['Q', 'diamond'], jack: ['J', 'club'],
  heart: ['10', 'heart'], diamond: ['10', 'diamond'], spade: ['10', 'spade'], club: ['10', 'club'],
};
const SCATTER = new URL('../../../assets/scatter.png', import.meta.url).href;
const JOKER = `<svg viewBox="0 0 100 140" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="jk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b2ff0"/><stop offset="1" stop-color="#1c3f9e"/></linearGradient></defs><rect x="2" y="2" width="96" height="136" rx="9" fill="url(#jk)" stroke="#ffd45e" stroke-width="3"/><text x="13" y="22" font-family="Georgia,serif" font-weight="800" font-size="16" fill="#ffe9a3">J</text><path d="M50 36L59 62L87 62L64 78L73 104L50 88L27 104L36 78L13 62L41 62Z" fill="#ffd45e" stroke="#fff3c4" stroke-width="1.5"/><text x="50" y="128" font-family="Georgia,serif" font-weight="800" font-size="13" fill="#ffe9a3" text-anchor="middle" letter-spacing="2">JOKER</text></svg>`;
export const tileSVG = (id) => (id === 'scatter' ? `<img class="scatter-img" src="${SCATTER}" alt="" draggable="false">` : id === 'joker' ? JOKER : cardImg(...CARD[id])); // HTML for a cell
