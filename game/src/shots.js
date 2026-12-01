// The screenshot scenes behind ?shot=cover|spring|harvest|results.
// Each one deals a real season and sets its plots by hand, so the frame is
// a garden the rules could truly grow — mixed growth stages, a tool in the
// gardener's hand, stocked shelves — and the same scene every time.

function setPlot(state, index, crop, progress, moisture, extra = {}) {
  const plot = state.plots[index];
  plot.crop = crop;
  plot.progress = progress;
  plot.moisture = moisture;
  plot.dryNights = extra.dryNights ?? 0;
  plot.withered = extra.withered ?? false;
  plot.regrown = extra.regrown ?? false;
}

function fixedParticles(state, plotIndex, kind, n) {
  // Deterministic sparkle/drop positions around a plot, for frozen frames.
  const spots = [
    [-40, -18], [-18, -30], [6, -24], [28, -34], [44, -14],
    [-28, -6], [16, -8], [0, -38], [-48, -28], [36, -26],
  ];
  for (let i = 0; i < n; i += 1) {
    const [dx, dy] = spots[i % spots.length];
    state.particles.push({
      x: 0, y: 0, vx: 0, vy: 0, t: 0.2, life: 99, kind, dx, dy, plot: plotIndex,
    });
  }
}

/** Move the fixed particles onto their plots (plotRect lives in config). */
export function placeFixedParticles(state, plotRectOf) {
  for (const p of state.particles) {
    if (p.plot === undefined) continue;
    const r = plotRectOf(p.plot);
    p.x = r.x + r.w / 2 + p.dx;
    p.y = r.y + r.h / 2 + p.dy;
  }
}

const WEATHER_A = ['sun', 'cloud', 'rain', 'sun', 'sun', 'heat', 'cloud', 'sun', 'rain', 'sun', 'cloud', 'sun', 'heat', 'rain'];

/** Set `state` into the named scene. Returns true when the name matched. */
export function setupShot(state, name) {
  state.weather = WEATHER_A.slice();
  state.frozen = true;
  if (name === 'cover') {
    state.screen = 'play';
    state.day = 8;
    state.coins = 86;
    state.energy = 9;
    state.seeds = { turnip: 3, mint: 2, sunberry: 1, melon: 2 };
    state.pantry = { turnip: 2, mint: 1, sunberry: 3, melon: 0 };
    state.stats = { planted: 14, watered: 19, harvested: 6, earned: 74, sold: 6 };
    setPlot(state, 0, 'turnip', 2, 1);
    setPlot(state, 1, 'sunberry', 3, 2);
    setPlot(state, 2, 'mint', 3, 1);
    setPlot(state, 3, null, 0, 1);
    setPlot(state, 4, 'melon', 4, 2);
    setPlot(state, 5, 'sunberry', 4, 1);
    setPlot(state, 6, 'turnip', 1, 2);
    setPlot(state, 7, 'mint', 2, 0);
    setPlot(state, 8, 'melon', 2, 2);
    setPlot(state, 9, null, 0, 0);
    setPlot(state, 10, 'sunberry', 1, 1);
    setPlot(state, 11, 'turnip', 2, 0);
    state.tool = 'water';
    state.gardener = { plot: 5, action: 'water', t: 0.35 };
    state.log = 'Watering the Sunberries — a watered crop grows in the night. The Moonmelons are halfway there.';
    return true;
  }
  if (name === 'spring') {
    state.screen = 'play';
    state.day = 2;
    state.coins = 24;
    state.energy = 10;
    state.seeds = { turnip: 2, mint: 2, sunberry: 2, melon: 1 };
    state.stats = { planted: 3, watered: 2, harvested: 0, earned: 0, sold: 0 };
    setPlot(state, 0, 'turnip', 1, 2);
    setPlot(state, 1, 'turnip', 0, 1);
    setPlot(state, 2, 'mint', 0, 2);
    setPlot(state, 5, null, 0, 2);
    state.tool = 'seed';
    state.seedSel = 'sunberry';
    state.gardener = { plot: 2, action: 'plant', t: 0.3 };
    state.log = 'Spring, day 2. Puffturnips are up already — now a Sunberry for the Summer sun.';
    return true;
  }
  if (name === 'harvest') {
    state.screen = 'play';
    state.day = 12;
    state.coins = 132;
    state.energy = 8;
    state.seeds = { turnip: 1, mint: 1, sunberry: 0, melon: 1 };
    state.pantry = { turnip: 3, mint: 2, sunberry: 2, melon: 1 };
    state.stats = { planted: 24, watered: 36, harvested: 15, earned: 158, sold: 12 };
    setPlot(state, 0, 'melon', 6, 1);
    setPlot(state, 1, 'sunberry', 4, 1);
    setPlot(state, 2, 'mint', 3, 2, { regrown: true });
    setPlot(state, 3, 'turnip', 1, 2);
    setPlot(state, 4, 'melon', 6, 0);
    setPlot(state, 5, 'sunberry', 0, 0, { withered: true, dryNights: 2 });
    setPlot(state, 6, 'melon', 4, 2);
    setPlot(state, 7, 'turnip', 2, 1);
    setPlot(state, 8, 'sunberry', 2, 1);
    setPlot(state, 10, 'mint', 1, 2);
    state.tool = 'harvest';
    state.gardener = { plot: 0, action: 'harvest', t: 0.3 };
    fixedParticles(state, 0, 'spark', 8);
    state.log = 'Autumn gold: two Moonmelons ripe at 63 coins each. One Sunberry was forgotten and withered — clear it.';
    return true;
  }
  if (name === 'results') {
    state.screen = 'results';
    state.day = 14;
    state.coins = 154;
    state.pantry = { turnip: 2, mint: 0, sunberry: 1, melon: 1 };
    state.stats = { planted: 26, watered: 41, harvested: 19, earned: 186, sold: 17 };
    return true;
  }
  return false;
}
