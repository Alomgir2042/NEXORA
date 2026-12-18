// Real playing-card pictures (assets/cards/<rank>-<suit>.png). Ranks: A 2-10 J Q K. Suits: spade heart diamond club.
export const cardURL = (rank, suit) => new URL(`../../assets/cards/${rank}-${suit}.png`, import.meta.url).href;
export const cardImg = (rank, suit, cls = '') => `<img class="${cls}" src="${cardURL(rank, suit)}" alt="" draggable="false">`;
