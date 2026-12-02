// render.js — everything drawn on the garden canvas.
// One clear job: paint the allotment (sky, fence, beds, soil, plants at
// every growth stage, pests, particles and the watering can in hand) from
// the game state. All art is procedural canvas drawing; no images.

import { cropById, stageOf, STAGE_NAMES } from './crops.js';
import { COLS, ROWS } from './state.js';

export const CANVAS_W = 800;
export const CANVAS_H = 600;

// Bed layout: 4 rows x 5 columns of plots.
const PLOT_W = 142;
const PLOT_H = 104;
const GAP_X = 12;
const GAP_Y = 12;
const GRID_X = 28;
const GRID_Y = 78;

export function plotRect(row, col) {
  return {
    x: GRID_X + col * (PLOT_W + GAP_X),
    y: GRID_Y + row * (PLOT_H + GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAtPoint(x, y) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const rect = plotRect(r, c);
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

// ---- particles -----------------------------------------------------------

const particles = [];
const floats = [];

export function burstWater(x, y) {
  for (let i = 0; i < 16; i++) {
    particles.push({
      kind: 'drop',
      x: x + (Math.random() - 0.5) * 60,
      y: y - 10 - Math.random() * 30,
      vx: (Math.random() - 0.5) * 20,
      vy: 60 + Math.random() * 60,
      life: 0.5 + Math.random() * 0.3,
      age: 0,
    });
  }
}

export function burstPlant(x, y) {
  for (let i = 0; i < 10; i++) {
    particles.push({
      kind: 'puff',
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 30,
      vy: -20 - Math.random() * 25,
      life: 0.5,
      age: 0,
    });
  }
}

export function burstHarvest(x, y) {
  for (let i = 0; i < 14; i++) {
    particles.push({
      kind: 'spark',
      x,
      y,
      vx: (Math.random() - 0.5) * 120,
      vy: -40 - Math.random() * 90,
      life: 0.7,
      age: 0,
    });
  }
}

export function addFloat(text, x, y, color = '#2d6a4f') {
  floats.push({ text, x, y, color, age: 0, life: 1.1 });
}

function stepParticles(dt) {
  for (const p of particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'spark') p.vy += 160 * dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].age >= particles[i].life) particles.splice(i, 1);
  }
  for (const f of floats) f.age += dt;
  for (let i = floats.length - 1; i >= 0; i--) {
    if (floats[i].age >= floats[i].life) floats.splice(i, 1);
  }
}

// ---- drawing helpers -----------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- plants --------------------------------------------------------------

function drawPlant(ctx, crop, stage, cx, baseY, scale) {
  const s = scale;
  if (stage === 0) {
    // Seeds: three little dots pressed into the soil.
    ctx.fillStyle = '#5b3a29';
    for (const dx of [-12, 0, 12]) ellipse(ctx, cx + dx * s, baseY - 4 * s, 3.5 * s, 2.5 * s);
    return;
  }
  if (stage === 1) {
    // Sprout: two tiny leaves.
    leaf(ctx, cx, baseY - 4 * s, 14 * s, -0.5, crop.leaf);
    leaf(ctx, cx, baseY - 4 * s, 14 * s, 0.5, crop.leaf);
    return;
  }
  const growth = stage / 4;
  if (crop.shape === 'rosette') {
    // Lettuce: a widening rosette of overlapping leaves.
    const r = (10 + 22 * growth) * s;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? crop.leaf : crop.darkLeaf;
      ellipse(ctx, cx + Math.cos(a) * r * 0.55, baseY - 8 * s - Math.sin(a) * r * 0.25, r * 0.62, r * 0.45);
    }
    ctx.fillStyle = crop.accent;
    ellipse(ctx, cx, baseY - 10 * s, r * 0.5, r * 0.36);
  } else if (crop.shape === 'root') {
    // Radish / carrot: leafy tops, the root showing from stage 3.
    const h = (16 + 26 * growth) * s;
    for (const a of [-0.7, -0.25, 0.25, 0.7]) leaf(ctx, cx, baseY - 4 * s, h, a, a < 0 ? crop.leaf : crop.darkLeaf);
    if (stage >= 3) {
      const r = (stage === 3 ? 9 : 13) * s;
      ctx.fillStyle = crop.accent;
      ellipse(ctx, cx, baseY - 2 * s, r, r * 0.9);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ellipse(ctx, cx - r * 0.3, baseY - r * 0.4, r * 0.3, r * 0.2);
    }
  } else if (crop.shape === 'vine') {
    // Tomato: a branching stem with leaves and fruit.
    const h = (26 + 34 * growth) * s;
    ctx.strokeStyle = crop.darkLeaf;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 2 * s);
    ctx.quadraticCurveTo(cx - 6 * s, baseY - h * 0.6, cx + 4 * s, baseY - h);
    ctx.stroke();
    leaf(ctx, cx - 4 * s, baseY - h * 0.45, 20 * s, -1.1, crop.leaf);
    leaf(ctx, cx + 2 * s, baseY - h * 0.7, 20 * s, 1.0, crop.darkLeaf);
    leaf(ctx, cx + 4 * s, baseY - h * 0.9, 16 * s, -0.4, crop.leaf);
    const fruitColor = stage >= 4 ? crop.accent : '#8a9a5b';
    const fr = (stage >= 4 ? 8 : 6) * s;
    for (const [dx, dy] of [[-12, -0.45], [10, -0.6], [0, -0.8]]) {
      ctx.fillStyle = fruitColor;
      ellipse(ctx, cx + dx * s, baseY + dy * h, fr, fr);
    }
  } else if (crop.shape === 'flower') {
    // Sunflower: a tall stem, then a bud, then a yellow face.
    const h = (34 + 44 * growth) * s;
    ctx.strokeStyle = crop.darkLeaf;
    ctx.lineWidth = 4.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 2 * s);
    ctx.lineTo(cx, baseY - h);
    ctx.stroke();
    leaf(ctx, cx, baseY - h * 0.4, 22 * s, -1.2, crop.leaf);
    leaf(ctx, cx, baseY - h * 0.6, 22 * s, 1.2, crop.darkLeaf);
    if (stage === 3) {
      ctx.fillStyle = '#6a994e';
      ellipse(ctx, cx, baseY - h - 4 * s, 9 * s, 9 * s);
    } else {
      // Petals.
      ctx.fillStyle = crop.accent;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ellipse(ctx, cx + Math.cos(a) * 15 * s, baseY - h - 4 * s + Math.sin(a) * 15 * s, 8 * s, 4.5 * s);
      }
      ctx.fillStyle = '#6b4423';
      ellipse(ctx, cx, baseY - h - 4 * s, 11 * s, 11 * s);
      ctx.fillStyle = '#3d2b1f';
      for (const [dx, dy] of [[-4, -3], [3, 2], [-2, 4], [4, -4]]) {
        ellipse(ctx, cx + dx * s, baseY - h - 4 * s + dy * s, 1.6 * s, 1.6 * s);
      }
    }
  } else if (crop.shape === 'pumpkin') {
    // Pumpkin: sprawling leaves, a fruit that swells orange at stage 4.
    const spread = (26 + 22 * growth) * s;
    for (const [dx, a] of [[-spread * 0.6, -0.9], [spread * 0.6, 0.9], [0, 0]]) {
      leaf(ctx, cx + dx, baseY - 6 * s, 24 * s, a, a === 0 ? crop.leaf : crop.darkLeaf);
    }
    if (stage >= 3) {
      const r = (stage === 3 ? 12 : 20) * s;
      ctx.fillStyle = stage >= 4 ? crop.accent : '#7a9a4d';
      ellipse(ctx, cx + 6 * s, baseY - 6 * s, r, r * 0.82);
      ctx.strokeStyle = 'rgba(90,50,20,0.5)';
      ctx.lineWidth = 1.5 * s;
      for (const dx of [-r * 0.45, 0, r * 0.45]) {
        ctx.beginPath();
        ctx.ellipse(cx + 6 * s, baseY - 6 * s, Math.abs(dx) + r * 0.2, r * 0.82, 0, -Math.PI / 2.2, Math.PI / 2.2);
        ctx.stroke();
      }
    }
  }
}

// ---- the watering can in hand --------------------------------------------

function drawWateringCan(ctx, x, y, tilt) {
  // A soft halo so the can reads clearly against the green beds.
  ctx.fillStyle = 'rgba(255,248,231,0.85)';
  ellipse(ctx, x + 6, y - 4, 30, 26);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(1.35, 1.35);
  // Body.
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, -16, -12, 34, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#4a7349';
  roundRect(ctx, -16, 8, 34, 6, 3);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#3d5a3c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 1, 11, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  // Spout.
  ctx.strokeStyle = '#5b8c5a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.lineTo(34, -16);
  ctx.stroke();
  // Rose head.
  ctx.fillStyle = '#7fb069';
  ellipse(ctx, 37, -18, 7, 5);
  ctx.restore();
}

// ---- main draw -----------------------------------------------------------

export function drawGarden(ctx, game, view, dt) {
  stepParticles(dt);
  const { hover, mouse, tool, time } = view;

  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, '#f6e8c8');
  sky.addColorStop(0.16, '#eef3d8');
  sky.addColorStop(0.17, '#a7c957');
  sky.addColorStop(1, '#8ab661');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Sun and clouds.
  ctx.fillStyle = '#f2b705';
  ellipse(ctx, 716, 34, 24, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ellipse(ctx, 120, 30, 34, 12);
  ellipse(ctx, 300, 22, 26, 9);
  ellipse(ctx, 520, 34, 30, 10);

  // Picket fence along the top of the beds.
  ctx.fillStyle = '#e9dcc3';
  for (let x = 20; x < CANVAS_W - 10; x += 26) {
    ctx.fillRect(x, 46, 14, 26);
    ctx.beginPath();
    ctx.moveTo(x, 46);
    ctx.lineTo(x + 7, 38);
    ctx.lineTo(x + 14, 46);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#d9c9a3';
  ctx.fillRect(14, 58, CANVAS_W - 28, 5);

  // Beds.
  for (const plot of game.plots) {
    const rect = plotRect(plot.row, plot.col);
    const wet = plot.moisture / 100;
    // Soil: darker and richer when wet, pale and cracked when dry.
    const soilR = Math.round(122 - wet * 42);
    const soilG = Math.round(90 - wet * 26);
    const soilB = Math.round(58 - wet * 14);
    ctx.fillStyle = `rgb(${soilR},${soilG},${soilB})`;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    // Furrow lines.
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      const fy = rect.y + (rect.h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(rect.x + 8, fy);
      ctx.lineTo(rect.x + rect.w - 8, fy);
      ctx.stroke();
    }
    // Dry-soil cracks.
    if (plot.moisture < 20) {
      ctx.strokeStyle = 'rgba(60,35,15,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rect.x + 30, rect.y + 20);
      ctx.lineTo(rect.x + 44, rect.y + 34);
      ctx.lineTo(rect.x + 38, rect.y + 48);
      ctx.moveTo(rect.x + 100, rect.y + 60);
      ctx.lineTo(rect.x + 88, rect.y + 76);
      ctx.stroke();
    }

    const cx = rect.x + rect.w / 2;
    const baseY = rect.y + rect.h - 14;
    if (plot.cropId) {
      const crop = cropById(plot.cropId);
      const stage = stageOf(crop, plot.daysGrown);
      drawPlant(ctx, crop, stage, cx, baseY, 1);
      // Wilted: droop mark.
      if (plot.wilted) {
        ctx.fillStyle = '#c8463f';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💧!', rect.x + rect.w - 16, rect.y + 20);
      }
      // Ready to harvest: a gentle pulsing glow.
      if (stage === 4) {
        const pulse = 0.25 + 0.12 * Math.sin(time * 3);
        ctx.strokeStyle = `rgba(242,183,5,${pulse + 0.25})`;
        ctx.lineWidth = 3;
        roundRect(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 10);
        ctx.stroke();
      }
    }

    // Pests: aphids crawling on the plot.
    if (plot.pest) {
      ctx.fillStyle = '#2b2b2b';
      for (const [dx, dy] of [[-16, -18], [10, -26], [0, -12]]) {
        ellipse(ctx, cx + dx, baseY + dy, 4, 3);
      }
      ctx.fillStyle = '#c8463f';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🐛 pests!', cx, rect.y + 18);
    }

    // Moisture meter: a thin bar under each plot.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    roundRect(ctx, rect.x + 10, rect.y + rect.h - 9, rect.w - 20, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = plot.moisture < 20 ? '#e07b39' : '#5aa9e6';
    roundRect(ctx, rect.x + 10, rect.y + rect.h - 9, (rect.w - 20) * wet, 5, 2.5);
    ctx.fill();
  }

  // Hover highlight.
  if (hover) {
    const rect = plotRect(hover.row, hover.col);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 13);
    ctx.stroke();
    const plot = game.plots[hover.row * COLS + hover.col];
    if (plot.cropId) {
      const crop = cropById(plot.cropId);
      const stage = stageOf(crop, plot.daysGrown);
      ctx.fillStyle = 'rgba(20,40,25,0.85)';
      roundRect(ctx, rect.x + 6, rect.y + 6, 132, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${crop.name} · ${STAGE_NAMES[stage]}`, rect.x + 12, rect.y + 21);
    }
  }

  // Particles.
  for (const p of particles) {
    const a = 1 - p.age / p.life;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(90,169,230,${a})`;
      ellipse(ctx, p.x, p.y, 3, 4.5);
    } else if (p.kind === 'puff') {
      ctx.fillStyle = `rgba(120,85,50,${a * 0.8})`;
      ellipse(ctx, p.x, p.y, 5, 4);
    } else {
      ctx.fillStyle = `rgba(242,183,5,${a})`;
      ellipse(ctx, p.x, p.y, 3, 3);
    }
  }

  // Floating texts.
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px system-ui, sans-serif';
  for (const f of floats) {
    const a = 1 - f.age / f.life;
    ctx.fillStyle = f.color;
    ctx.globalAlpha = a;
    ctx.fillText(f.text, f.x, f.y - f.age * 34);
    ctx.globalAlpha = 1;
  }

  // The watering can in hand.
  if (tool === 'water' && mouse) {
    drawWateringCan(ctx, mouse.x, mouse.y - 8, -0.25);
  }
}
