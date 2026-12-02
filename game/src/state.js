// state.js — the game's state and its season calendar.
// One clear job: create a fresh game and describe the season (28 days,
// weather per day, market days, the season-star crop). No rules live here;
// garden.js applies them.

import { CROPS } from './crops.js';

export const SEASON_DAYS = 28;
export const SEASON_NAME = 'Spring';
export const STAR_CROP_ID = 'pumpkin';
export const MARKET_EVERY = 7;
export const ROWS = 4;
export const COLS = 5;

/** A tiny seeded RNG so weather and pests are stable for a given seed. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WEATHERS = {
  sunny: { label: 'Sunny', icon: '☀', dry: 30, growBonus: 0 },
  cloudy: { label: 'Cloudy', icon: '☁', dry: 15, growBonus: 0 },
  rainy: { label: 'Rainy', icon: '🌧', dry: -30, growBonus: 0 },
};

/** Weather for every day of the season, drawn once from the seed. */
export function buildSeasonWeather(seed) {
  const rand = mulberry32(seed);
  const days = [];
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const r = rand();
    days.push(r < 0.5 ? 'sunny' : r < 0.8 ? 'cloudy' : 'rainy');
  }
  return days;
}

export function isMarketDay(day) {
  return day % MARKET_EVERY === 0;
}

export function createGame(seed = 20261201) {
  const plots = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      plots.push({
        row: r,
        col: c,
        cropId: null, // null = empty soil
        daysGrown: 0,
        moisture: 55, // 0..100, carries between days
        pest: false,
        wilted: false,
      });
    }
  }
  const seeds = {};
  const basket = {};
  for (const crop of CROPS) {
    seeds[crop.id] = 0;
    basket[crop.id] = 0;
  }
  // Starting seed pouch: enough to fill a bed, not enough to fill the garden.
  seeds.lettuce = 4;
  seeds.radish = 3;
  seeds.carrot = 3;
  seeds.tomato = 2;
  seeds.sunflower = 1;
  seeds.pumpkin = 1;

  return {
    seed,
    day: 1,
    coins: 40,
    earned: 0, // coins earned from sales all season
    spent: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    weather: buildSeasonWeather(seed),
    plots,
    seeds,
    basket,
    over: false,
    lastSummary: null,
  };
}

/** Today's weather key ('sunny' | 'cloudy' | 'rainy'). */
export function weatherToday(game) {
  return game.weather[game.day - 1] ?? 'sunny';
}

/** Weather keys for the next `n` days after today (for the forecast strip). */
export function forecast(game, n = 3) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const d = game.day + i;
    if (d <= SEASON_DAYS) out.push(game.weather[d - 1]);
  }
  return out;
}

/** Coins in the harvest basket if sold today (market day and star crop applied). */
export function basketValue(game) {
  let total = 0;
  for (const crop of CROPS) {
    const n = game.basket[crop.id];
    if (!n) continue;
    total += n * salePrice(game, crop);
  }
  return total;
}

/** What one unit of a crop sells for today. */
export function salePrice(game, crop) {
  let price = crop.sellPrice;
  if (crop.id === STAR_CROP_ID) price *= 2;
  if (isMarketDay(game.day)) price = Math.round(price * 1.5);
  return price;
}
