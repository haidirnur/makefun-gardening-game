// main.js — bootstrap for The Season Plot.
// One clear job: wire state, rules, rendering, sound and input together
// and run the game loop. The game itself lives in the other modules.

import { cropById } from './crops.js';
import { createGame, mulberry32, weatherToday } from './state.js';
import {
  buySeed,
  endDay,
  harvestAt,
  plantAt,
  seasonGrade,
  sellBasket,
  shooAt,
  waterAt,
} from './garden.js';
import { CANVAS_W, CANVAS_H, drawGarden, plotRect, burstHarvest, burstPlant, burstWater, addFloat } from './render.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { attachInput } from './input.js';
import {
  buildHud,
  daySummaryHtml,
  hideOverlay,
  refreshHud,
  seasonReportHtml,
  showOverlay,
  toast,
} from './ui.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('garden-canvas');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') ?? 20261201);

const game = createGame(Number.isFinite(seedParam) ? seedParam : 20261201);
const rng = mulberry32(game.seed ^ 0x9e3779b9);

// The current tool in hand. 'plant' also carries the selected seed.
const selection = { tool: 'plant', cropId: 'lettuce' };
const view = { hover: null, mouse: null, tool: 'plant', time: 0 };

function plotCenter(row, col) {
  const r = plotRect(row, col);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function doPlant(row, col) {
  const crop = cropById(selection.cropId);
  const res = plantAt(game, row, col, selection.cropId);
  if (!res.ok) {
    if (res.why === 'no seeds') toast(`No ${crop.name} seeds — buy more in the seed shop.`);
    else if (res.why === 'already planted') toast('Something already grows here.');
    else toast('Cannot plant here.');
    sfx.error();
    return;
  }
  const c = plotCenter(row, col);
  burstPlant(c.x, c.y);
  addFloat(`🌱 ${crop.name}`, c.x, c.y - 20, '#2d6a4f');
  sfx.plant();
}

function doWater(row, col) {
  const res = waterAt(game, row, col);
  if (!res.ok) {
    toast(res.why === 'already soaked' ? 'This soil is already soaked.' : 'Cannot water here.');
    sfx.error();
    return;
  }
  const c = plotCenter(row, col);
  burstWater(c.x, c.y);
  sfx.water();
}

function doHarvest(row, col) {
  const res = harvestAt(game, row, col);
  if (!res.ok) {
    toast(res.why === 'not ready' ? 'Not ready yet — wait for the gold glow.' : 'Nothing to harvest here.');
    sfx.error();
    return;
  }
  const c = plotCenter(row, col);
  burstHarvest(c.x, c.y);
  addFloat(`🧺 ${res.crop.name}`, c.x, c.y - 20, '#7a5c00');
  sfx.harvest();
}

function doShoo(row, col) {
  const res = shooAt(game, row, col);
  if (!res.ok) {
    toast('No pests on this bed.');
    sfx.error();
    return;
  }
  const c = plotCenter(row, col);
  addFloat('🐞 shooed!', c.x, c.y - 20, '#c8463f');
  sfx.shoo();
}

function onPlotClick(row, col) {
  if (game.over) return;
  if (selection.tool === 'plant') doPlant(row, col);
  else if (selection.tool === 'water') doWater(row, col);
  else if (selection.tool === 'harvest') doHarvest(row, col);
  else if (selection.tool === 'shoo') doShoo(row, col);
  refreshHud(game, selection);
}

function onEndDay() {
  if (game.over) return;
  const summary = endDay(game, rng);
  if (summary.rained) sfx.rain();
  else sfx.dayEnd();
  if (game.over) {
    showOverlay(seasonReportHtml(game, seasonGrade(game)));
    document.getElementById('overlay-next').addEventListener('click', () => location.reload());
  } else {
    showOverlay(daySummaryHtml(game, summary));
    document.getElementById('overlay-next').addEventListener('click', hideOverlay);
  }
  refreshHud(game, selection);
}

function onSell() {
  const res = sellBasket(game);
  if (!res.ok) {
    toast('Basket is empty — harvest something first.');
    sfx.error();
    return;
  }
  toast(`Sold ${res.sold} crops for ${res.value} coins!`);
  sfx.coin();
  refreshHud(game, selection);
}

function setTool(tool) {
  selection.tool = tool;
  view.tool = tool;
  canvas.style.cursor = tool === 'water' ? 'none' : 'pointer';
  refreshHud(game, selection);
}

function selectCrop(cropId) {
  selection.cropId = cropId;
  setTool('plant');
}

buildHud({
  onTool: setTool,
  onSelectCrop: selectCrop,
  onBuySeed: (cropId) => {
    const res = buySeed(game, cropId);
    if (!res.ok) {
      toast('Not enough coins for that seed.');
      sfx.error();
      return;
    }
    toast(`Bought 1 ${res.crop.name} seed.`);
    sfx.coin();
    refreshHud(game, selection);
  },
  onEndDay,
  onSell,
  onToggleSound: () => {
    const nowMuted = toggleMute();
    document.getElementById('btn-sound').textContent = nowMuted ? '🔇 Muted' : '🔊 Sound';
    toast(nowMuted ? 'Sound off.' : 'Sound on.');
  },
});

attachInput(canvas, {
  onHover: (plot, point) => {
    view.hover = plot;
    view.mouse = point;
  },
  onPlotClick,
  onSelectCrop: selectCrop,
  onTool: setTool,
  onEndDay,
  onToggleSound: () => {
    const nowMuted = toggleMute();
    document.getElementById('btn-sound').textContent = nowMuted ? '🔇 Muted' : '🔊 Sound';
  },
});

// Deterministic staged state for screenshots (?shot=cover|market|harvest|dayend).
let stagedDayEnd = false;
if (shotName) {
  const staged = applyShot(game, shotName);
  if (staged) {
    selection.tool = staged.tool;
    selection.cropId = staged.cropId;
    view.tool = staged.tool;
    if (staged.tool === 'water') canvas.style.cursor = 'none';
    stagedDayEnd = staged.showDayEnd === true;
  }
}

refreshHud(game, selection);

// Game loop: the canvas redraws every frame so growth glows, particles
// and the watering can in hand stay alive.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  view.time += dt;
  drawGarden(ctx, game, view, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Day-end staging for the dayend shot: show the summary overlay once the
// first frame has painted, so the screenshot catches it.
if (stagedDayEnd) {
  const summary = {
    day: 8,
    weather: weatherToday(game),
    grew: 7,
    stalled: 2,
    pests: 1,
    rained: false,
    marketTomorrow: false,
  };
  setTimeout(() => {
    showOverlay(daySummaryHtml(game, summary));
    document.getElementById('overlay-next').addEventListener('click', hideOverlay);
  }, 350);
}

// Test and debug hook: the play-test drives the real game through this.
// It exposes only the game's own state and actions — no network, no cheats.
window.__garden = {
  game,
  selection,
  view,
  actions: { plantAt, waterAt, harvestAt, shooAt, buySeed, sellBasket, endDay },
  isMuted,
};
