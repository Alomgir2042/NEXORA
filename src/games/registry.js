// Central game management. To add a game: create src/games/<id>/, then add ONE entry here.
export const games = [
  {
    id: 'cardrush', title: 'কার্ডরাশ ৫×৫', status: 'live',
    tagline: '৫×৫ তাসের ঘরে স্পিন করুন। মিলে যাওয়া তাস, স্ক্যাটার আর মাল্টিপ্লায়ারে পয়েন্ট জিতুন।',
    preview: [['A', 'spade'], ['K', 'heart'], ['Q', 'diamond'], ['J', 'club']], accent: '#e8b84a',
    load: () => import('./cardrush/index.js'),
  },
];
export const getGame = (id) => games.find((g) => g.id === id);
