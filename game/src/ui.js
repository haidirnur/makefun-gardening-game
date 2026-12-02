// ui.js — the DOM interface around the canvas.
// One clear job: tools, seed shop, season calendar, seed and harvest
// inventories, coins, and the day-end / season-end overlays. The garden
// itself is drawn by render.js; this file only talks to the DOM.

import { CROPS, STAGE_NAMES, stageOf, cropById } from './crops.js';
import {
  SEASON_DAYS,
  SEASON_NAME,
  STAR_CROP_ID,
  WEATHERS,
  basketValue,
  forecast,
  isMarketDay,
  salePrice,
  weatherToday,
} from './state.js';

const TOOLS = [
  { id: 'plant', key: '1–6', icon: '🌱', name: 'Plant seeds', hint: 'Pick a seed, click a bed' },
  { id: 'water', key: 'W', icon: '🚿', name: 'Watering can', hint: 'Click a bed to water it' },
  { id: 'harvest', key: 'H', icon: '🧺', name: 'Harvest', hint: 'Click a ready crop' },
  { id: 'shoo', key: 'X', icon: '🐞', name: 'Shoo pests', hint: 'Click a pest to chase it off' },
];

function el(id) {
  return document.getElementById(id);
}

function money(n) {
  return `${n} 🪙`;
}

export function buildHud(callbacks) {
  // Tool buttons.
  const toolList = el('tool-list');
  toolList.innerHTML = '';
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool';
    btn.dataset.tool = tool.id;
    btn.innerHTML = `<span class="tool-icon">${tool.icon}</span>
      <span class="tool-name">${tool.name}</span>
      <span class="tool-key">${tool.key}</span>`;
    btn.addEventListener('click', () => callbacks.onTool(tool.id));
    toolList.appendChild(btn);
  }

  // Seed shop: one card per crop with its price and days.
  const seedList = el('seed-list');
  seedList.innerHTML = '';
  for (const crop of CROPS) {
    const card = document.createElement('button');
    card.className = 'seed-card';
    card.dataset.crop = crop.id;
    card.innerHTML = `<span class="seed-row"><span class="seed-dot" style="background:${crop.accent}"></span>
      <span class="seed-name">${crop.name} <span data-count="${crop.id}">×0</span></span>
      <span class="seed-buy" title="Buy 1 ${crop.name} seed for ${crop.seedPrice} coins">${money(crop.seedPrice)}</span></span>
      <span class="seed-meta">${crop.days} days to grow · sells for ${money(crop.sellPrice)}${crop.id === STAR_CROP_ID ? ' · ★ season star ×2' : ''}</span>`;
    card.addEventListener('click', (e) => {
      // Clicking the buy label buys; clicking the card selects it to plant.
      if (e.target.closest('.seed-buy')) callbacks.onBuySeed(crop.id);
      else callbacks.onSelectCrop(crop.id);
    });
    seedList.appendChild(card);
  }

  el('btn-end-day').addEventListener('click', callbacks.onEndDay);
  el('btn-sell').addEventListener('click', callbacks.onSell);
  el('btn-sound').addEventListener('click', callbacks.onToggleSound);
  el('btn-help').addEventListener('click', () => showOverlay(helpHtml()));
  el('overlay-close').addEventListener('click', hideOverlay);
  el('overlay').addEventListener('click', (e) => {
    if (e.target.id === 'overlay') hideOverlay();
  });
}

export function refreshHud(game, selection) {
  // Header.
  el('day-label').textContent = `Day ${Math.min(game.day, SEASON_DAYS)} / ${SEASON_DAYS} · ${SEASON_NAME}`;
  const w = WEATHERS[weatherToday(game)];
  el('weather-label').textContent = `${w.icon} ${w.label} today`;
  const fc = forecast(game, 3)
    .map((k) => `${WEATHERS[k].icon}`)
    .join(' ');
  el('forecast-label').textContent = `Next: ${fc || '—'}`;
  el('coins-label').textContent = money(game.coins);
  el('btn-sell').textContent = `Sell basket (${money(basketValue(game))})`;
  el('btn-sell').disabled = basketValue(game) <= 0;
  el('btn-end-day').disabled = game.over;

  // Tools: mark the active one; the watering can shows "in hand".
  for (const btn of document.querySelectorAll('.tool')) {
    const active = btn.dataset.tool === selection.tool;
    btn.classList.toggle('active', active);
  }
  const activeTool = TOOLS.find((t) => t.id === selection.tool);
  el('tool-hint').textContent = activeTool
    ? (selection.tool === 'water' ? '🚿 In hand — click a bed to water it' : activeTool.hint)
    : '';

  // Seed cards: owned count, selected crop, affordable buy.
  for (const card of document.querySelectorAll('.seed-card')) {
    const id = card.dataset.crop;
    const count = game.seeds[id] ?? 0;
    card.querySelector('[data-count]').textContent = `×${count}`;
    card.classList.toggle('selected', selection.tool === 'plant' && selection.cropId === id);
    card.classList.toggle('empty', count === 0);
    card.querySelector('.seed-buy').classList.toggle('cant', game.coins < cropById(id).seedPrice);
  }

  // Calendar: 28 days, market days gold, today outlined, past days dimmed.
  const cal = el('calendar-grid');
  if (cal.childElementCount !== SEASON_DAYS) {
    cal.innerHTML = '';
    for (let d = 1; d <= SEASON_DAYS; d++) {
      const cell = document.createElement('div');
      cell.className = 'cal-day';
      cell.dataset.day = String(d);
      cal.appendChild(cell);
    }
  }
  for (const cell of cal.children) {
    const d = Number(cell.dataset.day);
    const wk = WEATHERS[game.weather[d - 1]];
    cell.className = 'cal-day'
      + (isMarketDay(d) ? ' market' : '')
      + (d === game.day ? ' today' : '')
      + (d < game.day ? ' past' : '');
    cell.textContent = String(d);
    cell.title = `Day ${d} · ${wk.label}${isMarketDay(d) ? ' · Market day (×1.5 prices)' : ''}`;
  }
  el('star-label').textContent = `Season star: ${cropById(STAR_CROP_ID).name} pays ×2 all season`;

  // Inventories.
  const seedInv = el('seed-inv');
  seedInv.innerHTML = CROPS.map((c) => `<div class="inv-row"><span>${c.name}</span><b>×${game.seeds[c.id]}</b></div>`).join('');
  const basketInv = el('basket-inv');
  const basketLines = CROPS.filter((c) => game.basket[c.id] > 0).map(
    (c) => `<div class="inv-row"><span>${c.name}</span><b>×${game.basket[c.id]} · ${money(game.basket[c.id] * salePrice(game, c))}</b></div>`,
  );
  basketInv.innerHTML = basketLines.length ? basketLines.join('') : '<div class="inv-empty">Nothing harvested yet — pick a ready crop.</div>';

  // Stats strip.
  el('stats-label').textContent =
    `Planted ${game.planted} · Watered ${game.watered} · Harvested ${game.harvested} · Earned ${money(game.earned)}`;
}

let toastTimer = null;
export function toast(msg) {
  const t = el('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

export function hideOverlay() {
  el('overlay').classList.add('hidden');
}

export function showOverlay(html) {
  el('overlay-body').innerHTML = html;
  el('overlay').classList.remove('hidden');
}

export function daySummaryHtml(game, summary) {
  const w = WEATHERS[summary.weather];
  const rows = [];
  if (summary.rained) rows.push('🌧 Rain soaked every bed (+30 moisture).');
  if (summary.grew) rows.push(`🌱 ${summary.grew} crop${summary.grew > 1 ? 's' : ''} grew a stage.`);
  if (summary.stalled) rows.push(`🥀 ${summary.stalled} crop${summary.stalled > 1 ? 's' : ''} stalled — dry soil or pests.`);
  if (summary.pests) rows.push(`🐛 ${summary.pests} pest${summary.pests > 1 ? 's' : ''} moved in overnight — shoo them!`);
  if (summary.marketTomorrow) rows.push('★ Tomorrow is Market Day — prices ×1.5!');
  if (!rows.length) rows.push('A quiet night in the garden.');
  return `<h2>Day ${summary.day} ends — ${w.icon} ${w.label}</h2>
    <ul class="summary">${rows.map((r) => `<li>${r}</li>`).join('')}</ul>
    <p class="summary-next">${game.over ? 'The season is over!' : `Day ${game.day} begins. Water what is thirsty, plant what the season rewards.`}</p>
    <button class="big-btn" id="overlay-next">${game.over ? 'See season report' : `Start Day ${game.day}`}</button>`;
}

export function seasonReportHtml(game, grade) {
  return `<h2>🌻 Season over — Grade ${grade}</h2>
    <p class="summary-next">28 days in the allotment, and the baskets are in.</p>
    <ul class="summary">
      <li>💰 Earned from sales: ${money(game.earned)}</li>
      <li>🧺 Harvested: ${game.harvested} crops</li>
      <li>🌱 Planted: ${game.planted} · 🚿 Watered: ${game.watered}</li>
      <li>🪙 Coins on hand: ${money(game.coins)}</li>
    </ul>
    <p class="summary-next">Tip: pumpkins pay double all season — plant them early and sell on Market Days for ×3.</p>
    <button class="big-btn" id="overlay-next">Play again</button>`;
}

export function helpHtml() {
  return `<h2>How to play 🌻</h2>
    <ul class="summary">
      <li><b>Plant:</b> pick a seed (keys 1–6), click an empty bed.</li>
      <li><b>Water:</b> take the watering can (W), click a bed. Soil moisture carries between days — dry soil stalls growth.</li>
      <li><b>Harvest:</b> take the basket (H), click a crop at the Ready stage (gold glow).</li>
      <li><b>Pests:</b> aphids stall growth — shoo them with the bug tool (X).</li>
      <li><b>Market Days:</b> every 7th day pays ×1.5. Pumpkins pay ×2 all season — ×3 on a Market Day.</li>
      <li><b>Rain</b> waters every bed for free. <b>Space</b> ends the day.</li>
      <li>Crops pay off on different schedules: lettuce in 2 days, pumpkins in 8. Plant for now <i>and</i> for the season.</li>
    </ul>
    <button class="big-btn" id="overlay-next">Back to the garden</button>`;
}

export { STAGE_NAMES, stageOf };
