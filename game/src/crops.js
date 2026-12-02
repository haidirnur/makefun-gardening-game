// crops.js — the crop catalogue for The Season Plot.
// One clear job: what can grow, how long it takes, what it is worth, and
// what it looks like at each of its five growth stages. All art is drawn
// from these numbers by render.js; nothing here is copied from any game.

export const STAGE_COUNT = 5;

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Bushy', 'Ready'];

// Every crop: days to grow, seed price, base sale price, and the palette
// render.js uses to draw it. Growth stages are 0..4; a crop is ready to
// harvest at stage 4.
export const CROPS = [
  {
    id: 'lettuce',
    name: 'Lettuce',
    days: 2,
    seedPrice: 2,
    sellPrice: 3,
    leaf: '#7fb069',
    darkLeaf: '#4e7a3a',
    accent: '#a7c957',
    shape: 'rosette',
    blurb: 'Fast and cheap. Ready in 2 days.',
  },
  {
    id: 'radish',
    name: 'Radish',
    days: 3,
    seedPrice: 3,
    sellPrice: 5,
    leaf: '#5da271',
    darkLeaf: '#3c6e4a',
    accent: '#d6455b',
    shape: 'root',
    blurb: 'Quick roots with a peppery bite.',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    days: 4,
    seedPrice: 4,
    sellPrice: 8,
    leaf: '#6a994e',
    darkLeaf: '#386641',
    accent: '#e07b39',
    shape: 'root',
    blurb: 'Feathery tops, sweet orange roots.',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    days: 5,
    seedPrice: 6,
    sellPrice: 12,
    leaf: '#588157',
    darkLeaf: '#3a5a40',
    accent: '#c8463f',
    shape: 'vine',
    blurb: 'A vine that pays for patience.',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    days: 6,
    seedPrice: 7,
    sellPrice: 15,
    leaf: '#6a994e',
    darkLeaf: '#386641',
    accent: '#f2b705',
    shape: 'flower',
    blurb: 'Tall, bright, and worth the wait.',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    days: 8,
    seedPrice: 10,
    sellPrice: 25,
    leaf: '#588157',
    darkLeaf: '#344e41',
    accent: '#e07b39',
    shape: 'pumpkin',
    blurb: "The season's star crop. Slow, heavy, rich.",
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export function cropById(id) {
  return CROP_BY_ID[id] ?? null;
}

/** Growth stage (0..4) of a crop that has grown `daysGrown` of `days` total. */
export function stageOf(crop, daysGrown) {
  if (daysGrown >= crop.days) return STAGE_COUNT - 1;
  return Math.min(STAGE_COUNT - 2, Math.floor((daysGrown / crop.days) * STAGE_COUNT));
}
