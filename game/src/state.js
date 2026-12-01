// The season's state and the one big rule that moves it: the end of a day.
// Everything the player owns and every plot's crop lives in the object
// newSeason makes; actions.js spends the day, this file spends the night.

import {
  CROPS, DRY_NIGHTS_TO_WITHER, ENERGY_PER_DAY, MAX_MOISTURE, PLOT_COUNT,
  SEASON_DAYS, START_COINS, START_SEEDS, WEATHER_DECK, phaseOf, sellPrice,
} from './config.js';
import { makeRandom, shuffled } from './random.js';

function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0, dryNights: 0, withered: false, regrown: false };
}

/** A fresh season: fourteen days, a shuffled weather deck, starter seeds. */
export function newSeason(seed) {
  const next = makeRandom(seed * 7919 + 13);
  const weather = shuffled(WEATHER_DECK, next);
  return {
    screen: 'title', // 'title' | 'play' | 'results'
    seed,
    day: 1,
    weather,
    coins: START_COINS,
    energy: ENERGY_PER_DAY,
    seeds: { ...START_SEEDS },
    pantry: { turnip: 0, mint: 0, sunberry: 0, melon: 0 },
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    tool: 'water',
    seedSel: 'turnip',
    hover: -1,
    cursor: 0,
    gardener: { plot: 5, action: null, t: 0 },
    floats: [],
    particles: [],
    log: 'Welcome to Sunpatch Garden. Fourteen days, three beds, one good season.',
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 },
    muted: false,
  };
}

export function todayWeather(state) {
  return state.weather[state.day - 1];
}

export function tomorrowWeather(state) {
  return state.day < SEASON_DAYS ? state.weather[state.day] : null;
}

/** Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 ripe. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.withered) return 4;
  const days = CROPS[plot.crop].days;
  if (plot.progress >= days) return 3;
  if (plot.progress === 0) return 0;
  return plot.progress * 2 >= days ? 2 : 1;
}

export function isRipe(plot) {
  return Boolean(plot.crop) && !plot.withered && plot.progress >= CROPS[plot.crop].days;
}

/** What the whole pantry would fetch if sold today. */
export function pantryValue(state) {
  let total = 0;
  for (const key of Object.keys(state.pantry)) total += state.pantry[key] * sellPrice(key, state.day);
  return total;
}

/** A gardener's grade for the results screen, from coins earned by selling. */
export function seasonGrade(earned) {
  if (earned >= 220) return 'Sunpatch Legend';
  if (earned >= 160) return 'Master Gardener';
  if (earned >= 110) return 'Greenhand Grower';
  if (earned >= 60) return 'Steady Sprout Keeper';
  return 'Seedling Dreamer';
}

/**
 * End the day: the heat drinks, watered crops grow a night, dry crops
 * thirst, and a rainy morning soaks the beds. Returns the night's news
 * as lines for the log. Sets screen to 'results' after day 14.
 */
export function endDay(state) {
  const news = [];
  const heat = todayWeather(state) === 'heat';
  let grew = 0;
  let thirsty = 0;
  let witheredNow = 0;
  for (const plot of state.plots) {
    if (heat) plot.moisture = Math.max(0, plot.moisture - 1);
    if (!plot.crop || plot.withered) continue;
    if (plot.moisture >= 1) {
      plot.moisture -= 1;
      plot.progress += 1;
      plot.dryNights = 0;
      grew += 1;
    } else {
      plot.dryNights += 1;
      thirsty += 1;
      if (plot.dryNights >= DRY_NIGHTS_TO_WITHER) {
        plot.withered = true;
        witheredNow += 1;
      }
    }
  }
  if (heat) news.push('The heatwave drank the soil dry before nightfall.');
  if (grew > 0) news.push(`${grew} crop${grew === 1 ? '' : 's'} grew in the night.`);
  if (witheredNow > 0) news.push(`${witheredNow} crop${witheredNow === 1 ? '' : 's'} withered from thirst — clear the plot to replant.`);
  else if (thirsty > 0) news.push(`${thirsty} crop${thirsty === 1 ? '' : 's'} went thirsty tonight. Water tomorrow!`);

  if (state.day >= SEASON_DAYS) {
    state.screen = 'results';
    state.log = 'The season is over. The garden rests under a paper moon.';
    return news;
  }
  state.day += 1;
  state.energy = ENERGY_PER_DAY;
  if (todayWeather(state) === 'rain') {
    for (const plot of state.plots) plot.moisture = Math.min(MAX_MOISTURE, plot.moisture + 1);
    news.push('Morning rain soaked every bed (+1 water).');
  }
  const phase = phaseOf(state.day);
  const wasPhase = phaseOf(state.day - 1);
  if (phase.name !== wasPhase.name) news.push(`${phase.name} is here — ${CROPS[phase.pet].name} sells for half again as much.`);
  state.log = news.length > 0 ? news.join(' ') : 'A quiet night in Sunpatch.';
  return news;
}
