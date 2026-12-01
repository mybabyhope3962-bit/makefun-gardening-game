// What the gardener's hands do: plant, water, harvest, clear, buy, sell.
// Every action answers at once — a float of text over the plot, a burst of
// particles, a sound — and costs one energy while the day lasts.

import {
  ACTION_COST, CROPS, MAX_MOISTURE, plotRect, sellPrice,
} from './config.js';
import { isRipe } from './state.js';
import { sfx } from './sound.js';

function addFloat(state, plotIndex, text, colour) {
  const r = plotRect(plotIndex);
  state.floats.push({ x: r.x + r.w / 2, y: r.y + 18, text, colour, t: 0 });
}

function burst(state, plotIndex, kind, count) {
  const r = plotRect(plotIndex);
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: r.x + r.w / 2 + (Math.random() - 0.5) * r.w * 0.7,
      y: r.y + r.h * 0.45,
      vx: (Math.random() - 0.5) * 60,
      vy: kind === 'drop' ? 90 + Math.random() * 90 : -40 - Math.random() * 70,
      t: 0,
      life: 0.55 + Math.random() * 0.3,
      kind,
    });
  }
}

function spend(state) {
  state.energy -= ACTION_COST;
}

function noEnergy(state) {
  state.log = 'You are worn out. Sleep and let the night do its work.';
  sfx('error');
}

/** Send the gardener to a plot and set the little scene the renderer plays. */
function visit(state, plotIndex, action) {
  state.gardener.plot = plotIndex;
  state.gardener.action = action;
  state.gardener.t = 0;
}

/** Plant the selected seed in an empty plot. */
export function plantAt(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.crop) { state.log = 'That plot is taken. Pick an empty patch of soil.'; sfx('error'); return; }
  const key = state.seedSel;
  if (state.seeds[key] <= 0) {
    state.log = `No ${CROPS[key].name} seeds left — buy more from the seed shelf.`;
    sfx('error');
    return;
  }
  if (state.energy < ACTION_COST) { noEnergy(state); return; }
  spend(state);
  state.seeds[key] -= 1;
  plot.crop = key;
  plot.progress = 0;
  plot.dryNights = 0;
  plot.withered = false;
  plot.regrown = false;
  state.stats.planted += 1;
  visit(state, plotIndex, 'plant');
  burst(state, plotIndex, 'spark', 5);
  addFloat(state, plotIndex, `planted ${CROPS[key].name}`, '#2f6b1f');
  state.log = `${CROPS[key].name} planted. It ripens in ${CROPS[key].days} watered nights.`;
  sfx('plant');
}

/** Water a plot up to full moisture; watering bare soil is allowed and keeps. */
export function waterAt(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.moisture >= MAX_MOISTURE) { state.log = 'That soil is soaked through already.'; sfx('error'); return; }
  if (state.energy < ACTION_COST) { noEnergy(state); return; }
  spend(state);
  plot.moisture = MAX_MOISTURE;
  state.stats.watered += 1;
  visit(state, plotIndex, 'water');
  burst(state, plotIndex, 'drop', 16);
  addFloat(state, plotIndex, 'watered 💧💧', '#1f5fa8');
  state.log = plot.crop ? 'Watered. A watered crop grows in the night.' : 'Watered the bare soil — it will keep for the seed.';
  sfx('water');
}

/** Pick a ripe crop into the pantry, or clear a withered one away. */
export function harvestAt(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot.crop) { state.log = 'Nothing grows there yet. Plant a seed first.'; sfx('error'); return; }
  if (state.energy < ACTION_COST) { noEnergy(state); return; }
  if (plot.withered) {
    spend(state);
    const name = CROPS[plot.crop].name;
    plot.crop = null; plot.progress = 0; plot.dryNights = 0; plot.withered = false; plot.regrown = false;
    visit(state, plotIndex, 'harvest');
    addFloat(state, plotIndex, 'cleared', '#7a6a55');
    state.log = `Cleared the withered ${name}. The plot is ready again.`;
    sfx('clear');
    return;
  }
  if (!isRipe(plot)) {
    state.log = `Not ripe yet — ${CROPS[plot.crop].name} needs ${CROPS[plot.crop].days - plot.progress} more watered night(s).`;
    sfx('error');
    return;
  }
  spend(state);
  const key = plot.crop;
  state.pantry[key] += 1;
  state.stats.harvested += 1;
  visit(state, plotIndex, 'harvest');
  burst(state, plotIndex, 'spark', 10);
  addFloat(state, plotIndex, `+1 ${CROPS[key].name}`, '#b8860b');
  if (CROPS[key].regrows && !plot.regrown) {
    plot.progress = CROPS[key].days - 1;
    plot.regrown = true;
    plot.dryNights = 0;
    state.log = `${CROPS[key].name} picked — and the tuft grows back for one more picking.`;
  } else {
    plot.crop = null; plot.progress = 0; plot.dryNights = 0; plot.regrown = false;
    state.log = `${CROPS[key].name} picked into the pantry. Sell it from the pantry shelf.`;
  }
  sfx('harvest');
}

/** Apply the held tool to a plot, the way a click or the Enter key does. */
export function applyTool(state, plotIndex) {
  if (state.tool === 'seed') plantAt(state, plotIndex);
  else if (state.tool === 'water') waterAt(state, plotIndex);
  else harvestAt(state, plotIndex);
}

/** Buy one seed of `key` for its price, if the purse allows. */
export function buySeed(state, key) {
  const price = CROPS[key].seedPrice;
  if (state.coins < price) { state.log = `A ${CROPS[key].name} seed costs ${price} coins — sell some harvest first.`; sfx('error'); return; }
  state.coins -= price;
  state.seeds[key] += 1;
  state.log = `Bought a ${CROPS[key].name} seed for ${price} coins.`;
  sfx('coin');
}

/** Sell the whole pantry at today's prices, phase bonus included. */
export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const key of Object.keys(state.pantry)) {
    total += state.pantry[key] * sellPrice(key, state.day);
    count += state.pantry[key];
    state.pantry[key] = 0;
  }
  if (count === 0) { state.log = 'The pantry is empty — harvest something first.'; sfx('error'); return; }
  state.coins += total;
  state.stats.earned += total;
  state.stats.sold += count;
  state.log = `Sold ${count} crop${count === 1 ? '' : 's'} for ${total} coins. The purse feels heavier.`;
  sfx('coin');
}
