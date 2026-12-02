// input.js — keyboard and mouse for The Season Plot.
// One clear job: turn pointer and key events on the canvas into game
// actions (which plot, which tool). It knows nothing about the rules;
// main.js decides what an action does.

import { CROPS } from './crops.js';
import { plotAtPoint } from './render.js';

export function attachInput(canvas, handlers) {
  function canvasPoint(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPoint(e);
    handlers.onHover(plotAtPoint(p.x, p.y), p);
  });
  canvas.addEventListener('mouseleave', () => handlers.onHover(null, null));
  canvas.addEventListener('click', (e) => {
    const p = canvasPoint(e);
    const plot = plotAtPoint(p.x, p.y);
    if (plot) handlers.onPlotClick(plot.row, plot.col, p);
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= String(CROPS.length)) {
      handlers.onSelectCrop(CROPS[Number(k) - 1].id);
    } else if (k === 'w') {
      handlers.onTool('water');
    } else if (k === 'h') {
      handlers.onTool('harvest');
    } else if (k === 'x') {
      handlers.onTool('shoo');
    } else if (k === ' ') {
      e.preventDefault();
      handlers.onEndDay();
    } else if (k === 'm') {
      handlers.onToggleSound();
    } else if (k === 'escape') {
      handlers.onTool('plant');
    }
  });
}
