// Central game management. To add a game: create src/games/<id>/, then add ONE entry here.
export const games = [
  {
    id: 'cardrush', title: 'কার্ডরাশ', status: 'live',
    tagline: '৫ রিল, ১,০২৪ উপায়। তাস মেলান, কম্বো মাল্টিপ্লায়ার বাড়ান, জোকার আর ফ্রি স্পিন জিতুন।',
    preview: [['A', 'spade'], ['K', 'heart'], ['Q', 'diamond'], ['J', 'club']], accent: '#e8b84a',
    load: () => import('./cardrush/index.js'),
  },
];
export const getGame = (id) => games.find((g) => g.id === id);
