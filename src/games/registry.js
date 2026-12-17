// Central game management. To add a game: create src/games/<id>/, export a manifest,
// and add ONE line here. Games are lazy-loaded so a broken game cannot break the app.
export const games = [
  {
    id: 'cardrush', title: 'CardRush 5×5', status: 'live',
    tagline: 'Spin a 5×5 grid of card symbols. Match clusters, land scatters, stack multipliers.',
    glyphs: ['♠', '♥', '♛', '✦'], accent: '#e8b84a',
    load: () => import('./cardrush/index.js'),
  },
];
export const getGame = (id) => games.find((g) => g.id === id);
