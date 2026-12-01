// Sunpatch Garden's entry point: fit the canvas to the window, deal a
// season, run the frame loop (floats rise, particles fall, the gardener's
// little scenes play out) and hand the clicks and keys to input.js.
// A ?shot=<scene>&seed=<n> address deals a frozen screenshot scene instead.

import { VIEW_HEIGHT, VIEW_WIDTH, plotRect } from './config.js';
import { endDay, newSeason } from './state.js';
import { renderGame } from './render.js';
import { attachInput } from './input.js';
import { placeFixedParticles, setupShot } from './shots.js';
import { sfx } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 90000) + 1;

const state = newSeason(seed);
const shot = params.get('shot');
if (shot && setupShot(state, shot)) {
  placeFixedParticles(state, plotRect);
}

function restart() {
  Object.assign(state, newSeason(Math.floor(Math.random() * 90000) + 1));
  state.screen = 'play';
  sfx('start');
}

attachInput(canvas, state, {
  start() {
    state.screen = 'play';
    sfx('start');
  },
  endDay() {
    endDay(state);
    sfx('sleep');
  },
  restart,
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) {
    for (const f of state.floats) f.t += dt;
    state.floats = state.floats.filter((f) => f.t < 1.4);
    for (const p of state.particles) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'drop') p.vy += 320 * dt;
    }
    state.particles = state.particles.filter((p) => p.t < p.life);
    if (state.gardener.action) {
      state.gardener.t += dt;
      if (state.gardener.t > 0.8) {
        state.gardener.action = null;
        state.gardener.t = 0;
      }
    }
  }
  renderGame(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
