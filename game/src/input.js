// Mouse and keyboard for Sunpatch Garden: clicks land on plots and panels,
// keys mirror them (1/2/3 tools, Z X C V seeds, arrows + Enter to work a
// plot, S to sell, N to sleep, M to mute). The gardener answers at once.

import { CROP_KEYS, LAYOUT, PLOT_COUNT, TOOLS, plotRect } from './config.js';
import { applyTool, buySeed, sellAll } from './actions.js';
import { muteRect, seedBuyRect, seedRowRect, sellButtonRect, toolButtonRect } from './render.js';
import { sfx, startMusic, stopMusic } from './sound.js';

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function plotAt(x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    if (inRect(x, y, plotRect(i))) return i;
  }
  return -1;
}

/**
 * Wire a canvas to the state. hooks: { start(), endDay(), restart() } —
 * the screen changes main.js owns (title → play, nightfall, new season).
 */
export function attachInput(canvas, state, hooks) {
  const pos = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    if (state.screen !== 'play') return;
    const { x, y } = pos(event);
    state.hover = plotAt(x, y);
    canvas.style.cursor = state.hover >= 0 ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (event) => {
    startMusic();
    const { x, y } = pos(event);
    if (state.screen === 'title') { hooks.start(); return; }
    if (state.screen === 'results') { hooks.restart(); return; }
    if (inRect(x, y, muteRect())) {
      state.muted = !state.muted;
      if (state.muted) stopMusic(); else startMusic();
      return;
    }
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (inRect(x, y, toolButtonRect(i))) { state.tool = TOOLS[i].key; sfx('plant'); return; }
    }
    for (let i = 0; i < CROP_KEYS.length; i += 1) {
      if (inRect(x, y, seedBuyRect(i))) { buySeed(state, CROP_KEYS[i]); return; }
      if (inRect(x, y, seedRowRect(i))) {
        state.seedSel = CROP_KEYS[i];
        state.tool = 'seed';
        return;
      }
    }
    if (inRect(x, y, sellButtonRect())) { sellAll(state); return; }
    if (inRect(x, y, LAYOUT.sleepButton)) { hooks.endDay(); return; }
    const plot = plotAt(x, y);
    if (plot >= 0) {
      state.cursor = plot;
      applyTool(state, plot);
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (state.screen === 'title') {
      if (key === 'enter' || key === ' ') { startMusic(); hooks.start(); }
      return;
    }
    if (state.screen === 'results') {
      if (key === 'r' || key === 'enter') hooks.restart();
      return;
    }
    if (key >= '1' && key <= '3') { state.tool = TOOLS[Number(key) - 1].key; return; }
    const seedKeys = { z: 0, x: 1, c: 2, v: 3 };
    if (key in seedKeys) {
      state.seedSel = CROP_KEYS[seedKeys[key]];
      state.tool = 'seed';
      return;
    }
    if (key === 's') { sellAll(state); return; }
    if (key === 'n') { hooks.endDay(); return; }
    if (key === 'm') {
      state.muted = !state.muted;
      if (state.muted) stopMusic(); else startMusic();
      return;
    }
    const col = state.cursor % 4;
    const row = Math.floor(state.cursor / 4);
    if (key === 'arrowleft') state.cursor = row * 4 + Math.max(0, col - 1);
    else if (key === 'arrowright') state.cursor = row * 4 + Math.min(3, col + 1);
    else if (key === 'arrowup') state.cursor = Math.max(0, row - 1) * 4 + col;
    else if (key === 'arrowdown') state.cursor = Math.min(2, row + 1) * 4 + col;
    else if (key === 'enter' || key === ' ') { applyTool(state, state.cursor); return; }
    else return;
    event.preventDefault();
  });
}
