// Reel artwork: real card pictures from the supplied card sheet + the SCATTER logo.
import { cardImg } from '../../core/cardimg.js';
export const CARD = {
  ace: ['A', 'spade'], king: ['K', 'heart'], queen: ['Q', 'diamond'], jack: ['J', 'club'],
  heart: ['10', 'heart'], diamond: ['10', 'diamond'], spade: ['10', 'spade'], club: ['10', 'club'],
};
const SCATTER = new URL('../../../assets/scatter.png', import.meta.url).href;
export const tileSVG = (id) => (id === 'scatter' ? `<img class="scatter-img" src="${SCATTER}" alt="" draggable="false">` : cardImg(...CARD[id])); // returns HTML for a cell
