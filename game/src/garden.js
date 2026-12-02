// garden.js — the rules of The Season Plot.
// One clear job: every action a player can take on a plot or the season,
// and the day tick that grows the garden. Pure functions over the state
// object from state.js; they return a small result describing what happened
// so the UI can answer at once (sound, particles, toast).

import { cropById, stageOf } from './crops.js';
import {
  ROWS,
  COLS,
  SEASON_DAYS,
  STAR_CROP_ID,
  WEATHERS,
  basketValue,
  isMarketDay,
  salePrice,
  weatherToday,
} from './state.js';

export function plotAt(game, row, col) {
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
  return game.plots[row * COLS + col];
}

export function plantAt(game, row, col, cropId) {
  const plot = plotAt(game, row, col);
  const crop = cropById(cropId);
  if (!plot || !crop) return { ok: false, why: 'no plot' };
  if (plot.cropId) return { ok: false, why: 'already planted' };
  if ((game.seeds[cropId] ?? 0) <= 0) return { ok: false, why: 'no seeds' };
  game.seeds[cropId]--;
  plot.cropId = cropId;
  plot.daysGrown = 0;
  plot.moisture = Math.max(plot.moisture, 45);
  plot.pest = false;
  plot.wilted = false;
  game.planted++;
  return { ok: true, crop };
}

export function waterAt(game, row, col) {
  const plot = plotAt(game, row, col);
  if (!plot) return { ok: false, why: 'no plot' };
  if (plot.moisture >= 100) return { ok: false, why: 'already soaked' };
  plot.moisture = Math.min(100, plot.moisture + 45);
  plot.wilted = false;
  game.watered++;
  return { ok: true, moisture: plot.moisture };
}

export function harvestAt(game, row, col) {
  const plot = plotAt(game, row, col);
  if (!plot || !plot.cropId) return { ok: false, why: 'nothing here' };
  const crop = cropById(plot.cropId);
  if (stageOf(crop, plot.daysGrown) < 4) return { ok: false, why: 'not ready' };
  game.basket[crop.id]++;
  game.harvested++;
  const harvestedCrop = crop;
  plot.cropId = null;
  plot.daysGrown = 0;
  plot.pest = false;
  plot.wilted = false;
  return { ok: true, crop: harvestedCrop };
}

export function shooAt(game, row, col) {
  const plot = plotAt(game, row, col);
  if (!plot || !plot.pest) return { ok: false, why: 'no pests' };
  plot.pest = false;
  return { ok: true };
}

export function buySeed(game, cropId) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, why: 'no crop' };
  if (game.coins < crop.seedPrice) return { ok: false, why: 'not enough coins' };
  game.coins -= crop.seedPrice;
  game.spent += crop.seedPrice;
  game.seeds[cropId]++;
  return { ok: true, crop };
}

export function sellBasket(game) {
  const value = basketValue(game);
  if (value <= 0) return { ok: false, why: 'basket is empty' };
  let sold = 0;
  for (const id of Object.keys(game.basket)) {
    sold += game.basket[id];
    game.basket[id] = 0;
  }
  game.coins += value;
  game.earned += value;
  return { ok: true, value, sold };
}

/**
 * End the day: weather dries or waters the soil, thirsty crops stall,
 * watered crops grow a day, pests may arrive, and the day advances.
 * Returns a summary the UI shows on the day-end overlay.
 */
export function endDay(game, rand) {
  const weatherKey = weatherToday(game);
  const weather = WEATHERS[weatherKey];
  const summary = {
    day: game.day,
    weather: weatherKey,
    grew: 0,
    stalled: 0,
    pests: 0,
    rained: weatherKey === 'rainy',
    marketTomorrow: isMarketDay(game.day + 1),
  };

  for (const plot of game.plots) {
    // Soil dries (or rain soaks it) — moisture carries between days.
    plot.moisture = Math.max(0, Math.min(100, plot.moisture - weather.dry));
    if (!plot.cropId) continue;
    const crop = cropById(plot.cropId);
    if (plot.pest) {
      summary.stalled++;
      continue; // pests eat the day's growth
    }
    if (plot.moisture < 20) {
      plot.wilted = true;
      summary.stalled++;
      continue; // thirsty soil stalls growth
    }
    plot.wilted = false;
    if (stageOf(crop, plot.daysGrown) < 4) {
      plot.daysGrown++;
      summary.grew++;
    }
    // A new pest may move in overnight (8% per planted plot) — but never on
    // the first two nights, so a new gardener learns the loop first.
    if (game.day >= 3 && rand() < 0.08) {
      plot.pest = true;
      summary.pests++;
    }
  }

  game.day++;
  if (game.day > SEASON_DAYS) game.over = true;
  game.lastSummary = summary;
  return summary;
}

/** Season-end grade from total coins earned. */
export function seasonGrade(game) {
  if (game.earned >= 400) return 'S';
  if (game.earned >= 300) return 'A';
  if (game.earned >= 200) return 'B';
  if (game.earned >= 100) return 'C';
  return 'D';
}

export { isMarketDay, salePrice, STAR_CROP_ID };
