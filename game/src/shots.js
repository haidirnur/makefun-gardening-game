// shots.js — deterministic staged states for screenshots.
// One clear job: given a shot name (?shot=cover|market|harvest|dayend),
// arrange the garden with the game's own actions so a screenshot shows
// the game at its best. These states are staged, not played — the live
// play-test proves the same mechanics under real input first.

import { plantAt } from './garden.js';
import { mulberry32 } from './state.js';

function layOut(game, plan) {
  // plan: list of [row, col, cropId, daysGrown, moisture]
  for (const [row, col, cropId, daysGrown, moisture] of plan) {
    plantAt(game, row, col, cropId);
    const plot = game.plots[row * 5 + col];
    plot.daysGrown = daysGrown;
    plot.moisture = moisture;
  }
}

function giveSeeds(game, counts) {
  for (const [id, n] of Object.entries(counts)) game.seeds[id] = n;
}

/** A full seed pouch, so every staged plot can be planted. */
function fullPouch(game) {
  giveSeeds(game, { lettuce: 10, radish: 10, carrot: 10, tomato: 10, sunflower: 10, pumpkin: 10 });
}

function fillBasket(game, counts) {
  for (const [id, n] of Object.entries(counts)) game.basket[id] = n;
}

/**
 * Stage the game for a named screenshot. Returns the selection the shot
 * wants (tool in hand, crop selected) or null to keep the current one.
 * The game day and weather are set from a fixed seed so shots are stable.
 */
export function applyShot(game, name) {
  const rand = mulberry32(7);
  void rand;
  if (name === 'cover') {
    // Mid-season, day 12: beds full of crops at every stage, the watering
    // can in hand, seeds and harvest in the side panels.
    game.day = 12;
    game.coins = 86;
    fullPouch(game);
    fillBasket(game, { tomato: 2, carrot: 1, lettuce: 3 });
    layOut(game, [
      [0, 0, 'lettuce', 2, 70], [0, 1, 'radish', 3, 55], [0, 2, 'tomato', 5, 80], [0, 3, 'carrot', 2, 40], [0, 4, 'pumpkin', 2, 65],
      [1, 0, 'sunflower', 6, 90], [1, 1, 'lettuce', 1, 50], [1, 2, 'carrot', 4, 75], [1, 3, 'tomato', 3, 30], [1, 4, 'radish', 1, 60],
      [2, 0, 'pumpkin', 8, 85], [2, 1, 'tomato', 5, 45], [2, 2, 'lettuce', 0, 55], [2, 3, 'sunflower', 4, 70], [2, 4, 'carrot', 3, 35],
      [3, 0, 'radish', 2, 65], [3, 1, 'pumpkin', 5, 50], [3, 2, 'sunflower', 2, 80], [3, 3, 'lettuce', 2, 45], [3, 4, 'tomato', 4, 60],
    ]);
    // Counters are set after the layout so the stats match the garden.
    game.planted = 32;
    game.watered = 41;
    game.harvested = 9;
    game.earned = 74;
    return { tool: 'water', cropId: 'lettuce' };
  }
  if (name === 'market') {
    // Market Day 14: golden prices, a full basket, ready crops glowing.
    game.day = 14;
    game.coins = 132;
    fullPouch(game);
    fillBasket(game, { tomato: 4, pumpkin: 1, sunflower: 2, carrot: 3 });
    layOut(game, [
      [0, 0, 'pumpkin', 8, 70], [0, 1, 'tomato', 5, 65], [0, 2, 'sunflower', 6, 80], [0, 3, 'carrot', 4, 55], [0, 4, 'lettuce', 2, 60],
      [1, 0, 'tomato', 5, 75], [1, 1, 'pumpkin', 6, 40], [1, 2, 'radish', 3, 70], [1, 3, 'sunflower', 6, 85], [1, 4, 'carrot', 4, 50],
      [2, 0, 'lettuce', 1, 55], [2, 1, 'tomato', 4, 65], [2, 2, 'pumpkin', 8, 90], [2, 3, 'carrot', 2, 45], [2, 4, 'radish', 3, 60],
      [3, 0, 'sunflower', 5, 70], [3, 1, 'lettuce', 2, 50], [3, 2, 'tomato', 5, 80], [3, 3, 'pumpkin', 4, 35], [3, 4, 'carrot', 4, 65],
    ]);
    game.planted = 43;
    game.watered = 58;
    game.harvested = 17;
    game.earned = 148;
    return { tool: 'harvest', cropId: 'tomato' };
  }
  if (name === 'harvest') {
    // Day 20: a big harvest morning — many crops at the Ready stage.
    game.day = 20;
    game.coins = 210;
    fullPouch(game);
    fillBasket(game, { lettuce: 4, radish: 2, tomato: 3, sunflower: 1 });
    layOut(game, [
      [0, 0, 'lettuce', 2, 80], [0, 1, 'lettuce', 2, 70], [0, 2, 'radish', 3, 75], [0, 3, 'radish', 3, 65], [0, 4, 'carrot', 4, 80],
      [1, 0, 'carrot', 4, 70], [1, 1, 'tomato', 5, 85], [1, 2, 'tomato', 5, 60], [1, 3, 'sunflower', 6, 75], [1, 4, 'pumpkin', 8, 90],
      [2, 0, 'sunflower', 6, 65], [2, 1, 'lettuce', 2, 55], [2, 2, 'carrot', 3, 70], [2, 3, 'tomato', 3, 45], [2, 4, 'radish', 2, 60],
      [3, 0, 'pumpkin', 7, 50], [3, 1, 'sunflower', 4, 80], [3, 2, 'lettuce', 1, 65], [3, 3, 'carrot', 4, 75], [3, 4, 'tomato', 5, 70],
    ]);
    game.planted = 55;
    game.watered = 83;
    game.harvested = 29;
    game.earned = 262;
    return { tool: 'harvest', cropId: 'carrot' };
  }
  if (name === 'dayend') {
    // Day 8 ends and day 9 begins: the day-summary overlay over a tended
    // garden, with one pest and one thirsty plot to match the summary.
    game.day = 9;
    game.coins = 64;
    fullPouch(game);
    fillBasket(game, { lettuce: 2, carrot: 1 });
    layOut(game, [
      [0, 0, 'lettuce', 2, 60], [0, 1, 'radish', 2, 55], [0, 2, 'tomato', 3, 70], [0, 3, 'carrot', 3, 40], [0, 4, 'pumpkin', 3, 65],
      [1, 0, 'sunflower', 4, 75], [1, 1, 'lettuce', 1, 50], [1, 2, 'carrot', 2, 60], [1, 3, 'tomato', 2, 35], [1, 4, 'radish', 1, 55],
      [2, 0, 'pumpkin', 5, 80], [2, 1, 'tomato', 4, 45], [2, 2, 'lettuce', 0, 55], [2, 3, 'sunflower', 3, 70], [2, 4, 'carrot', 1, 40],
      [3, 0, 'radish', 3, 65], [3, 1, 'pumpkin', 2, 50], [3, 2, 'sunflower', 1, 75], [3, 3, 'lettuce', 2, 45], [3, 4, 'tomato', 1, 60],
    ]);
    game.plots[2 * 5 + 1].pest = true; // the pest the summary mentions
    game.plots[1 * 5 + 3].wilted = true; // a thirsty tomato
    game.planted = 25;
    game.watered = 27;
    game.harvested = 5;
    game.earned = 41;
    return { tool: 'plant', cropId: 'tomato', showDayEnd: true };
  }
  return null;
}
