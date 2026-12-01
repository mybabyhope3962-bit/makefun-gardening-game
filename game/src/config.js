// Sunpatch Garden: every number the game is tuned by, in one place.
// The crops, the season, the weather and the prices all live here so the
// other files only say what happens, never how much it costs.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

/** The garden is three raised beds of four plots each. */
export const BED_ROWS = 3;
export const PLOTS_PER_BED = 4;
export const PLOT_COUNT = BED_ROWS * PLOTS_PER_BED;

/** One season is fourteen days in three phases; the phase's pet crop sells dear. */
export const SEASON_DAYS = 14;
export const PHASES = [
  { name: 'Spring', from: 1, to: 4, pet: 'turnip', colour: '#8fce62' },
  { name: 'Summer', from: 5, to: 9, pet: 'sunberry', colour: '#f2b63c' },
  { name: 'Autumn', from: 10, to: 14, pet: 'melon', colour: '#dd7f3c' },
];
export const PHASE_BONUS = 1.5;

export const START_COINS = 30;
export const ENERGY_PER_DAY = 12;
export const ACTION_COST = 1;
export const MAX_MOISTURE = 2;
/** A crop that ends this many nights with dry soil gives up and withers. */
export const DRY_NIGHTS_TO_WITHER = 2;

/**
 * The four Sunpatch crops. days: nights of watered growth to ripen.
 * seedPrice buys one seed; sellPrice is one harvested crop's base worth.
 * regrows: after a harvest the plant drops back to `regrowStage` once
 * instead of leaving the plot (Minttuft only).
 */
export const CROPS = {
  turnip: {
    name: 'Puffturnip', days: 2, seedPrice: 3, sellPrice: 8, regrows: false,
    blurb: 'Ripe in 2 days. Small, quick, dependable.',
    leaf: '#58a83c', fruit: '#f4eef8', fruitTrim: '#a678d8',
  },
  mint: {
    name: 'Minttuft', days: 3, seedPrice: 4, sellPrice: 13, regrows: true,
    blurb: 'Ripe in 3 days, and grows back once after picking.',
    leaf: '#3f9e63', fruit: '#b48ce0', fruitTrim: '#3f9e63',
  },
  sunberry: {
    name: 'Sunberry', days: 4, seedPrice: 6, sellPrice: 20, regrows: false,
    blurb: 'Ripe in 4 days. Loves the Summer sun.',
    leaf: '#4c9440', fruit: '#e2483d', fruitTrim: '#ffd23c',
  },
  melon: {
    name: 'Moonmelon', days: 6, seedPrice: 10, sellPrice: 42, regrows: false,
    blurb: 'Ripe in 6 days. A slow, heavy payday for Autumn.',
    leaf: '#3d8146', fruit: '#f08a2e', fruitTrim: '#c25e1d',
  },
};
export const CROP_KEYS = ['turnip', 'mint', 'sunberry', 'melon'];
export const START_SEEDS = { turnip: 4, mint: 2, sunberry: 2, melon: 1 };

/** Weather kinds: the glyph and the words the almanac panel shows. */
export const WEATHERS = {
  sun: { name: 'Sunny', glyph: '☀', note: 'A bright day over the beds.' },
  cloud: { name: 'Cloudy', glyph: '☁', note: 'Soft grey light, nothing more.' },
  rain: { name: 'Rain', glyph: '🌧', note: 'Rain soaks every bed (+1 water).' },
  heat: { name: 'Heatwave', glyph: '🔥', note: 'The heat drinks the soil dry tonight.' },
};
/** A fortnight of weather, shuffled by the season's seed at new game. */
export const WEATHER_DECK = [
  'sun', 'sun', 'cloud', 'rain', 'sun', 'cloud', 'sun',
  'heat', 'sun', 'rain', 'cloud', 'sun', 'heat', 'rain',
];

/** The tools the gardener can hold, in toolbar order (keys 1, 2, 3). */
export const TOOLS = [
  { key: 'seed', name: 'Seed Pouch', glyph: '🌱', hint: 'Plant the chosen seed' },
  { key: 'water', name: 'Watering Can', glyph: '💧', hint: 'Water a plot (soil holds 2)' },
  { key: 'harvest', name: 'Harvest Basket', glyph: '🧺', hint: 'Pick a ripe crop, clear a withered one' },
];

/** Canvas layout shared by the renderer and the input hit-testing. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: VIEW_WIDTH, h: 76 },
  calendar: { x: 300, y: 12, cell: 34, gap: 4, h: 52 },
  toolsPanel: { x: 14, y: 92, w: 158, h: 208 },
  seedsPanel: { x: 14, y: 312, w: 158, h: 348 },
  garden: { x: 190, y: 92, bedW: 856, bedH: 168, bedGap: 18, plotGap: 10, plotPad: 12 },
  sidePanel: { x: 1062, y: 92, w: 204, h: 428 },
  sleepButton: { x: 1062, y: 532, w: 204, h: 58 },
  logBar: { x: 190, y: 640, w: 856, h: 46 },
  hintBar: { x: 14, y: 706, w: 1252, h: 78 },
};

export function phaseOf(day) {
  for (const phase of PHASES) if (day >= phase.from && day <= phase.to) return phase;
  return PHASES[PHASES.length - 1];
}

/** The price one harvested crop of `key` fetches on `day` (phase pet bonus). */
export function sellPrice(key, day) {
  const base = CROPS[key].sellPrice;
  return phaseOf(day).pet === key ? Math.round(base * PHASE_BONUS) : base;
}

/** Rectangle of plot `index` (0..11) in canvas coordinates. */
export function plotRect(index) {
  const g = LAYOUT.garden;
  const bed = Math.floor(index / PLOTS_PER_BED);
  const slot = index % PLOTS_PER_BED;
  const plotW = (g.bedW - g.plotPad * 2 - g.plotGap * (PLOTS_PER_BED - 1)) / PLOTS_PER_BED;
  const plotH = g.bedH - g.plotPad * 2;
  return {
    x: g.x + g.plotPad + slot * (plotW + g.plotGap),
    y: g.y + bed * (g.bedH + g.bedGap) + g.plotPad,
    w: plotW,
    h: plotH,
    bed,
    slot,
  };
}

/** Rectangle of bed `bed`'s wooden frame. */
export function bedRect(bed) {
  const g = LAYOUT.garden;
  return { x: g.x, y: g.y + bed * (g.bedH + g.bedGap), w: g.bedW, h: g.bedH };
}
