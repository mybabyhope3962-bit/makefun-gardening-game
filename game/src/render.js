// Every pixel of Sunpatch Garden: the beds and their crops at each stage,
// the gardener with a tool in hand, the calendar across the top, the seed
// shelf and the pantry. Canvas 2D only, all art drawn in code, in the
// game's own warm palette of soil brown, leaf green and harvest gold.

import {
  CROPS, CROP_KEYS, LAYOUT, PHASES, TOOLS, VIEW_HEIGHT, VIEW_WIDTH,
  WEATHERS, bedRect, phaseOf, plotRect, sellPrice,
} from './config.js';
import { isRipe, pantryValue, seasonGrade, stageOf, todayWeather, tomorrowWeather } from './state.js';

export const COLOURS = {
  ink: '#3d2b16',
  paper: '#fff8e7',
  paperDim: '#f3e5c3',
  wood: '#9c6b3f',
  woodDark: '#74491f',
  soilDry: '#9a6a3d',
  soilWet: '#5f3d21',
  grass: '#79b657',
  grassDark: '#679c49',
  gold: '#f2b63c',
  sky: '#aee2ff',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = COLOURS.paper) {
  ctx.fillStyle = 'rgba(61,43,22,0.25)';
  roundRect(ctx, x + 3, y + 4, w, h, 12);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = COLOURS.woodDark;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour = COLOURS.ink, align = 'left', weight = 'bold') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** A leaf: an ellipse leaning at `angle`, centred at (x, y). */
function leaf(ctx, x, y, len, wid, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, wid / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop at its growth stage, rooted at soil point (x, y). */
function drawCrop(ctx, key, stage, x, y, t) {
  const crop = CROPS[key];
  const sway = Math.sin(t * 1.6 + x * 0.05) * 0.03;
  if (stage === 0) {
    ctx.fillStyle = '#6e4525';
    ctx.beginPath(); ctx.ellipse(x, y, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a2c14';
    for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.arc(x + dx, y - 2, 2.4, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  if (stage === 4) {
    ctx.strokeStyle = '#8d8378';
    ctx.lineWidth = 3;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y); ctx.quadraticCurveTo(x + dx + 4, y - 16, x + dx + 9, y - 22); ctx.stroke();
    }
    leaf(ctx, x - 8, y - 18, 14, 5, 2.6, '#9a917f');
    leaf(ctx, x + 8, y - 20, 14, 5, 0.6, '#9a917f');
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  if (key === 'turnip') {
    const s = [0, 0.55, 0.85, 1.15][stage];
    leaf(ctx, 0, -6, 26 * s, 9 * s, -2.6, crop.leaf);
    leaf(ctx, 0, -6, 26 * s, 9 * s, -0.5, crop.leaf);
    leaf(ctx, 0, -6, 22 * s, 8 * s, -1.6, '#6fbc4f');
    if (stage >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(0, -2, 11 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruitTrim;
      ctx.beginPath(); ctx.arc(0, 3 * s, 10 * s, 0, Math.PI); ctx.fill();
    }
  } else if (key === 'mint') {
    const s = [0, 0.6, 0.9, 1.2][stage];
    for (let i = 0; i < 7; i += 1) {
      const a = -2.8 + i * 0.45;
      leaf(ctx, 0, -2, (16 + (i % 3) * 5) * s, 7 * s, a, i % 2 ? crop.leaf : '#57b877');
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-10, -20], [0, -26], [10, -19], [5, -14]]) {
        ctx.beginPath(); ctx.arc(dx, dy, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (key === 'sunberry') {
    const s = [0, 0.55, 0.9, 1.2][stage];
    ctx.strokeStyle = '#3c7031';
    ctx.lineWidth = 3.4 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3 * s, -22 * s, 0, -40 * s); ctx.stroke();
    leaf(ctx, -2, -14 * s, 20 * s, 8 * s, -2.4, crop.leaf);
    leaf(ctx, 2, -26 * s, 20 * s, 8 * s, -0.7, crop.leaf);
    leaf(ctx, 0, -38 * s, 16 * s, 7 * s, -1.7, '#63ac4e');
    if (stage >= 2) {
      const berries = stage === 2 ? [[-8, -18], [7, -28]] : [[-9, -16], [8, -24], [-4, -32], [6, -38], [0, -20]];
      for (const [dx, dy] of berries) {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath(); ctx.arc(dx * s, dy * s, (stage === 2 ? 4 : 5.4) * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.fruitTrim;
        ctx.beginPath(); ctx.arc(dx * s - 1.5, dy * s - 1.5, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (key === 'melon') {
    const s = [0, 0.55, 0.9, 1.15][stage];
    ctx.strokeStyle = '#35703c';
    ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(-16 * s, 0); ctx.quadraticCurveTo(0, -10 * s, 16 * s, -2 * s); ctx.stroke();
    leaf(ctx, -14 * s, -4 * s, 17 * s, 8 * s, -2.9, crop.leaf);
    leaf(ctx, 8 * s, -8 * s, 17 * s, 8 * s, -0.4, crop.leaf);
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(0, -10, 21, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = crop.fruitTrim;
      ctx.lineWidth = 2.4;
      for (const dx of [-12, -5, 3, 11]) {
        ctx.beginPath(); ctx.ellipse(dx, -10, 5.5, 14, 0, -0.5, 0.5); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(dx, -10, 5.5, 14, 0, Math.PI - 0.5, Math.PI + 0.5); ctx.stroke();
      }
    } else if (stage === 2) {
      ctx.fillStyle = '#a8c256';
      ctx.beginPath(); ctx.ellipse(6, -6, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

/** The gardener, standing in a plot, holding the current tool in hand. */
function drawGardener(ctx, state, cx, feetY, scale, t) {
  const tool = state.tool;
  const act = state.gardener.action;
  const actT = state.gardener.t;
  const bob = act === 'plant' ? Math.sin(Math.min(actT * 6, Math.PI)) * 6 : Math.sin(t * 2) * 1.2;
  ctx.save();
  ctx.translate(cx, feetY + bob * 0.3);
  ctx.scale(scale, scale);
  // legs and boots
  ctx.fillStyle = '#5b7fa6';
  ctx.fillRect(-9, -20, 7, 16);
  ctx.fillRect(2, -20, 7, 16);
  ctx.fillStyle = '#6e4525';
  ctx.fillRect(-11, -5, 10, 5);
  ctx.fillRect(1, -5, 10, 5);
  // body: a checked shirt
  ctx.fillStyle = '#e2483d';
  roundRect(ctx, -13, -46, 26, 28, 6); ctx.fill();
  ctx.fillStyle = '#f4eef8';
  ctx.fillRect(-13, -36, 26, 3);
  ctx.fillRect(-2, -46, 3, 28);
  // head and straw hat
  ctx.fillStyle = '#f2c185';
  ctx.beginPath(); ctx.arc(0, -56, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d2b16';
  ctx.beginPath(); ctx.arc(-3.4, -57, 1.4, 0, Math.PI * 2); ctx.arc(3.4, -57, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3d2b16';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, -53, 4.4, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath(); ctx.ellipse(0, -64, 17, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -66, 8.6, Math.PI, 0); ctx.fill();
  // the arm and the tool in hand, out to the right
  const tilt = act === 'water' ? 0.85 : 0.25;
  ctx.save();
  ctx.translate(12, -40);
  ctx.rotate(tilt);
  ctx.strokeStyle = '#f2c185';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, 6); ctx.stroke();
  ctx.translate(12, 7);
  if (tool === 'water') {
    ctx.fillStyle = '#3f8fd2';
    ctx.beginPath();
    ctx.moveTo(-4, -8); ctx.lineTo(10, -8); ctx.lineTo(13, 4); ctx.lineTo(8, 12); ctx.lineTo(-2, 12); ctx.lineTo(-6, 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b6ea8';
    ctx.fillRect(8, -11, 9, 5);
    ctx.strokeStyle = '#2b6ea8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(-11, -9); ctx.stroke();
    if (act === 'water') {
      ctx.fillStyle = 'rgba(90,170,255,0.9)';
      for (let i = 0; i < 6; i += 1) {
        const dx = -14 - (i % 3) * 4;
        const dy = 2 + Math.floor(i / 3) * 7 + (actT * 40 + i * 5) % 8;
        ctx.beginPath(); ctx.arc(dx, dy, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (tool === 'seed') {
    ctx.fillStyle = '#c98d4b';
    roundRect(ctx, -6, -8, 14, 16, 4); ctx.fill();
    ctx.fillStyle = '#8a5a33';
    for (const [dx, dy] of [[-2, -3], [3, 0], [-1, 4]]) { ctx.beginPath(); ctx.arc(dx, dy, 1.8, 0, Math.PI * 2); ctx.fill(); }
  } else {
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(2, 2, 9, 0.4, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(12, 8); ctx.lineTo(9, 16); ctx.lineTo(-3, 16); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

/** Rectangles of the clickable controls, shared with input.js. */
export function toolButtonRect(i) {
  const p = LAYOUT.toolsPanel;
  return { x: p.x + 10, y: p.y + 38 + i * 54, w: p.w - 20, h: 46 };
}
export function seedRowRect(i) {
  const p = LAYOUT.seedsPanel;
  return { x: p.x + 8, y: p.y + 36 + i * 62, w: p.w - 16, h: 56 };
}
export function seedBuyRect(i) {
  const r = seedRowRect(i);
  return { x: r.x + r.w - 34, y: r.y + 12, w: 28, h: 28 };
}
export function sellButtonRect() {
  const p = LAYOUT.sidePanel;
  return { x: p.x + 12, y: p.y + 196, w: p.w - 24, h: 40 };
}
export function muteRect() {
  return { x: VIEW_WIDTH - 52, y: 14, w: 38, h: 38 };
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2f6b1f';
  ctx.fillRect(0, 0, VIEW_WIDTH, LAYOUT.topBar.h);
  ctx.fillStyle = '#28591a';
  ctx.fillRect(0, LAYOUT.topBar.h - 6, VIEW_WIDTH, 6);
  text(ctx, '☀ Sunpatch Garden', 18, 48, 27, '#fff8e7');
  // the season's calendar: fourteen day cells, a phase strip on each
  const cal = LAYOUT.calendar;
  for (let d = 1; d <= 14; d += 1) {
    const x = cal.x + (d - 1) * (cal.cell + cal.gap);
    const phase = phaseOf(d);
    ctx.fillStyle = d < state.day ? '#cbbd97' : COLOURS.paper;
    roundRect(ctx, x, cal.y, cal.cell, cal.h, 6); ctx.fill();
    ctx.fillStyle = phase.colour;
    roundRect(ctx, x, cal.y, cal.cell, 9, 4); ctx.fill();
    text(ctx, String(d), x + cal.cell / 2, cal.y + 27, 14, COLOURS.ink, 'center');
    text(ctx, WEATHERS[state.weather[d - 1]].glyph, x + cal.cell / 2, cal.y + 46, 12, COLOURS.ink, 'center', 'normal');
    if (d === state.day) {
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 3.4;
      roundRect(ctx, x - 2, cal.y - 2, cal.cell + 4, cal.h + 4, 8); ctx.stroke();
    }
  }
  const phase = phaseOf(state.day);
  text(ctx, `${phase.name} · Day ${state.day} of 14`, 852, 34, 17, '#fff8e7');
  text(ctx, `${WEATHERS[todayWeather(state)].glyph} ${WEATHERS[todayWeather(state)].name} today`, 852, 58, 13.5, '#ffe9a8', 'left', 'normal');
  text(ctx, `🪙 ${state.coins}`, 1052, 34, 19, '#ffe9a8');
  // energy pips
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = i < state.energy ? COLOURS.gold : 'rgba(255,248,231,0.3)';
    ctx.beginPath(); ctx.arc(1062 + i * 13, 52, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, state.muted ? '🔇' : '🔊', muteRect().x + 19, 42, 19, '#fff8e7', 'center', 'normal');
}

function drawTools(ctx, state) {
  const p = LAYOUT.toolsPanel;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, 'IN HAND', p.x + 12, p.y + 26, 13, COLOURS.woodDark);
  TOOLS.forEach((tool, i) => {
    const r = toolButtonRect(i);
    ctx.fillStyle = state.tool === tool.key ? '#ffe1a1' : COLOURS.paperDim;
    roundRect(ctx, r.x, r.y, r.w, r.h, 9); ctx.fill();
    ctx.strokeStyle = state.tool === tool.key ? COLOURS.gold : COLOURS.wood;
    ctx.lineWidth = state.tool === tool.key ? 3 : 1.6;
    ctx.stroke();
    text(ctx, `${tool.glyph} ${tool.name}`, r.x + 10, r.y + 21, 13.5);
    text(ctx, `key ${i + 1} · ${tool.hint}`, r.x + 10, r.y + 38, 9.5, '#7a6a55', 'left', 'normal');
  });
}

function drawSeedShelf(ctx, state) {
  const p = LAYOUT.seedsPanel;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, 'SEED SHELF', p.x + 12, p.y + 26, 13, COLOURS.woodDark);
  CROP_KEYS.forEach((key, i) => {
    const crop = CROPS[key];
    const r = seedRowRect(i);
    ctx.fillStyle = state.seedSel === key ? '#ffe1a1' : COLOURS.paperDim;
    roundRect(ctx, r.x, r.y, r.w, r.h, 9); ctx.fill();
    ctx.strokeStyle = state.seedSel === key ? COLOURS.gold : COLOURS.wood;
    ctx.lineWidth = state.seedSel === key ? 3 : 1.4;
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.arc(r.x + 17, r.y + 20, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(r.x + 17, r.y + 24, 5.4, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, r.x + 32, r.y + 20, 12.5);
    text(ctx, `×${state.seeds[key]} · ${crop.days}d · ${crop.sellPrice}c`, r.x + 32, r.y + 38, 10.5, '#7a6a55', 'left', 'normal');
    const b = seedBuyRect(i);
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#58a83c' : '#b8ab8f';
    roundRect(ctx, b.x, b.y, b.w, b.h, 7); ctx.fill();
    text(ctx, '+', b.x + b.w / 2, b.y + 21, 17, '#fff8e7', 'center');
    text(ctx, `${crop.seedPrice}c`, b.x + b.w / 2, b.y + 52, 9, '#7a6a55', 'center', 'normal');
  });
  const sel = CROPS[state.seedSel];
  text(ctx, sel.name, p.x + 12, p.y + 312, 12, COLOURS.ink);
  // the selected crop's blurb, wrapped to the panel's width by hand
  const words = sel.blurb.split(' ');
  let line = '';
  let lineY = p.y + 328;
  for (const word of words) {
    if ((line + ' ' + word).trim().length > 26 && line !== '') {
      text(ctx, line.trim(), p.x + 12, lineY, 9.8, '#7a6a55', 'left', 'normal');
      line = word;
      lineY += 13;
    } else line += ' ' + word;
  }
  if (line.trim() !== '') text(ctx, line.trim(), p.x + 12, lineY, 9.8, '#7a6a55', 'left', 'normal');
}

function drawGarden(ctx, state, t) {
  // grass and a winding path behind the beds
  ctx.fillStyle = COLOURS.grass;
  ctx.fillRect(0, LAYOUT.topBar.h, VIEW_WIDTH, VIEW_HEIGHT - LAYOUT.topBar.h);
  ctx.fillStyle = COLOURS.grassDark;
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 173) % VIEW_WIDTH;
    const y = LAYOUT.topBar.h + ((i * 97) % 640);
    ctx.fillRect(x, y, 22, 3);
  }
  ctx.fillStyle = '#d9b77c';
  ctx.beginPath();
  ctx.moveTo(150, 92);
  ctx.quadraticCurveTo(120, 380, 168, 700);
  ctx.lineTo(196, 700);
  ctx.quadraticCurveTo(150, 380, 182, 92);
  ctx.closePath(); ctx.fill();

  for (let bed = 0; bed < 3; bed += 1) {
    const br = bedRect(bed);
    ctx.fillStyle = 'rgba(61,43,22,0.28)';
    roundRect(ctx, br.x + 4, br.y + 6, br.w, br.h, 14); ctx.fill();
    ctx.fillStyle = COLOURS.wood;
    roundRect(ctx, br.x, br.y, br.w, br.h, 14); ctx.fill();
    ctx.strokeStyle = COLOURS.woodDark;
    ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,231,0.16)';
    ctx.fillRect(br.x + 8, br.y + 6, br.w - 16, 5);
    for (let slot = 0; slot < 4; slot += 1) {
      const index = bed * 4 + slot;
      const r = plotRect(index);
      const plot = state.plots[index];
      const wet = plot.moisture / 2;
      ctx.fillStyle = wet > 0.4 ? COLOURS.soilWet : COLOURS.soilDry;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(61,43,22,0.35)';
      ctx.lineWidth = 1.4; ctx.stroke();
      // plough lines
      ctx.strokeStyle = 'rgba(0,0,0,0.13)';
      ctx.lineWidth = 2;
      for (let ly = 1; ly <= 3; ly += 1) {
        ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + (r.h / 4) * ly); ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * ly); ctx.stroke();
      }
      if (plot.crop && plot.moisture === 0 && !plot.withered) {
        ctx.strokeStyle = 'rgba(40,22,8,0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(r.x + 22, r.y + 26); ctx.lineTo(r.x + 38, r.y + 40); ctx.lineTo(r.x + 30, r.y + 54);
        ctx.moveTo(r.x + r.w - 30, r.y + 84); ctx.lineTo(r.x + r.w - 44, r.y + 96);
        ctx.stroke();
      }
      if (plot.crop) {
        ctx.save();
        ctx.translate(r.x + r.w / 2, r.y + r.h - 30);
        ctx.scale(1.32, 1.32);
        drawCrop(ctx, plot.crop, stageOf(plot), 0, 0, t + index);
        ctx.restore();
        // growth pips
        const days = CROPS[plot.crop].days;
        for (let d = 0; d < days; d += 1) {
          ctx.fillStyle = d < plot.progress ? '#8fce62' : 'rgba(255,248,231,0.45)';
          ctx.beginPath(); ctx.arc(r.x + 14 + d * 11, r.y + r.h - 12, 4, 0, Math.PI * 2); ctx.fill();
        }
        if (isRipe(plot)) {
          const pulse = 1 + Math.sin(t * 4 + index) * 0.12;
          ctx.save();
          ctx.translate(r.x + r.w - 20, r.y + 20);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = COLOURS.gold;
          ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
          text(ctx, '✓', 0, 5, 13, '#7a5200', 'center');
          ctx.restore();
        }
        if (plot.withered) text(ctx, 'withered', r.x + r.w / 2, r.y + 18, 11, '#5d5546', 'center');
      } else {
        text(ctx, 'empty soil', r.x + r.w / 2, r.y + r.h / 2 + 4, 12, 'rgba(255,248,231,0.55)', 'center', 'normal');
      }
      // moisture drops, top-left of the plot
      for (let d = 0; d < 2; d += 1) {
        ctx.fillStyle = d < plot.moisture ? '#4aa3ff' : 'rgba(255,248,231,0.35)';
        const dx = r.x + 12 + d * 12;
        const dy = r.y + 13;
        ctx.beginPath();
        ctx.moveTo(dx, dy - 6);
        ctx.quadraticCurveTo(dx + 5, dy + 2, dx, dy + 6);
        ctx.quadraticCurveTo(dx - 5, dy + 2, dx, dy - 6);
        ctx.fill();
      }
      if (index === state.hover || index === state.cursor) {
        ctx.strokeStyle = index === state.cursor ? '#ffffff' : COLOURS.gold;
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12); ctx.stroke();
      }
    }
  }
  // the gardener stands in the active plot, tool in hand
  const g = plotRect(state.gardener.plot);
  drawGardener(ctx, state, g.x + g.w / 2 + 52, g.y + g.h - 8, 1, t);
}

function drawSide(ctx, state) {
  const p = LAYOUT.sidePanel;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, 'PANTRY (harvest)', p.x + 12, p.y + 26, 12.5, COLOURS.woodDark);
  CROP_KEYS.forEach((key, i) => {
    const y = p.y + 52 + i * 34;
    ctx.fillStyle = CROPS[key].fruit;
    ctx.beginPath(); ctx.arc(p.x + 22, y - 4, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, CROPS[key].name, p.x + 38, y, 12.5);
    text(ctx, `×${state.pantry[key]}`, p.x + p.w - 56, y, 12.5);
    const price = sellPrice(key, state.day);
    text(ctx, `${price}c`, p.x + p.w - 14, y, 11.5, phaseOf(state.day).pet === key ? '#c47b12' : '#7a6a55', 'right', 'normal');
  });
  const sell = sellButtonRect();
  ctx.fillStyle = '#58a83c';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 9); ctx.fill();
  text(ctx, `Sell all · ${pantryValue(state)}c`, sell.x + sell.w / 2, sell.y + 26, 14.5, '#fff8e7', 'center');
  text(ctx, 'ALMANAC', p.x + 12, p.y + 272, 12.5, COLOURS.woodDark);
  const today = WEATHERS[todayWeather(state)];
  text(ctx, `Today ${today.glyph} ${today.name}`, p.x + 12, p.y + 298, 13);
  text(ctx, today.note, p.x + 12, p.y + 316, 10.5, '#7a6a55', 'left', 'normal');
  const tomorrow = tomorrowWeather(state);
  if (tomorrow) {
    const tw = WEATHERS[tomorrow];
    text(ctx, `Tomorrow ${tw.glyph} ${tw.name}`, p.x + 12, p.y + 342, 13);
    text(ctx, tw.note, p.x + 12, p.y + 360, 10.5, '#7a6a55', 'left', 'normal');
  }
  const phase = phaseOf(state.day);
  text(ctx, `${phase.name} favours ${CROPS[phase.pet].name}:`, p.x + 12, p.y + 392, 11.5);
  text(ctx, 'its harvest sells for half again.', p.x + 12, p.y + 410, 10.5, '#7a6a55', 'left', 'normal');

  const s = LAYOUT.sleepButton;
  ctx.fillStyle = state.day >= 14 ? '#dd7f3c' : '#3f6fb5';
  roundRect(ctx, s.x, s.y, s.w, s.h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(61,43,22,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, state.day >= 14 ? '🌙 Sleep — end the season' : '🌙 Sleep · Next Day', s.x + s.w / 2, s.y + 37, 15.5, '#fff8e7', 'center');
  text(ctx, `Earned so far: ${state.stats.earned}c · Harvested: ${state.stats.harvested}`, p.x + 6, s.y + 84, 11.5, '#2f4d1e', 'left', 'normal');
  text(ctx, 'A season is 14 days. Spend coins', p.x + 6, s.y + 104, 11.5, '#2f4d1e', 'left', 'normal');
  text(ctx, 'wisely: a ripe Moonmelon in Autumn', p.x + 6, s.y + 122, 11.5, '#2f4d1e', 'left', 'normal');
  text(ctx, 'is worth 63 coins on its own.', p.x + 6, s.y + 140, 11.5, '#2f4d1e', 'left', 'normal');
}

function drawLogAndHints(ctx, state) {
  const l = LAYOUT.logBar;
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  roundRect(ctx, l.x, l.y, l.w, l.h, 10); ctx.fill();
  ctx.strokeStyle = COLOURS.woodDark; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, `📜 ${state.log}`, l.x + 14, l.y + 29, 13.5, COLOURS.ink, 'left', 'normal');
  const h = LAYOUT.hintBar;
  ctx.fillStyle = 'rgba(47,107,31,0.85)';
  roundRect(ctx, h.x, h.y, h.w, h.h, 10); ctx.fill();
  text(ctx, 'How to play: click a plot to use the tool in hand · 1/2/3 choose a tool · Z X C V choose a seed · + buys a seed · arrows + Enter work too', h.x + 16, h.y + 30, 13, '#fff8e7', 'left', 'normal');
  text(ctx, 'Water before you sleep: a crop grows one night for each night its soil holds water, and two dry nights wither it. S sells the pantry, N sleeps, M mutes.', h.x + 16, h.y + 54, 13, '#ffe9a8', 'left', 'normal');
}

function drawFloatsAndParticles(ctx, state) {
  for (const p of state.particles) {
    if (p.kind === 'drop') {
      ctx.fillStyle = 'rgba(74,163,255,0.85)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(242,182,60,0.9)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    text(ctx, f.text, f.x, f.y - f.t * 26, 14, f.colour, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawTitle(ctx, state, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#aee2ff');
  grad.addColorStop(0.55, '#dff3c8');
  grad.addColorStop(0.56, COLOURS.grass);
  grad.addColorStop(1, COLOURS.grassDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#ffd23c';
  ctx.beginPath(); ctx.arc(1120, 110, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,210,60,0.35)';
  ctx.beginPath(); ctx.arc(1120, 110, 74, 0, Math.PI * 2); ctx.fill();
  // a showcase bed of lush crops along the bottom
  ctx.fillStyle = COLOURS.wood;
  roundRect(ctx, 190, 520, 900, 190, 16); ctx.fill();
  ctx.fillStyle = COLOURS.soilWet;
  roundRect(ctx, 210, 540, 860, 150, 10); ctx.fill();
  const demo = [
    ['sunberry', 3], ['turnip', 3], ['melon', 3], ['mint', 3],
    ['turnip', 2], ['sunberry', 2], ['mint', 1], ['melon', 2],
  ];
  demo.forEach(([key, stage], i) => {
    drawCrop(ctx, key, stage, 280 + i * 105, 668, t + i * 2);
  });
  const demoState = { ...state, tool: 'water', gardener: { plot: 5, action: 'water', t: 0.35 } };
  drawGardener(ctx, demoState, 640, 560, 1.7, t);
  panel(ctx, 290, 120, 700, 300);
  text(ctx, '☀ SUNPATCH GARDEN', 640, 205, 52, '#2f6b1f', 'center');
  text(ctx, 'Fourteen days, three beds, four crops — one good season.', 640, 248, 19, COLOURS.ink, 'center', 'normal');
  text(ctx, 'Plant seeds, keep the soil watered, pick each crop when it ripens', 640, 292, 15.5, '#7a6a55', 'center', 'normal');
  text(ctx, 'and sell the harvest while its season favours it.', 640, 316, 15.5, '#7a6a55', 'center', 'normal');
  text(ctx, 'Puffturnips sprint, Moonmelons take their time and pay like it.', 640, 348, 15.5, '#7a6a55', 'center', 'normal');
  const pulse = 1 + Math.sin(t * 3) * 0.02;
  ctx.save();
  ctx.translate(640, 388);
  ctx.scale(pulse, pulse);
  text(ctx, '— click, or press Enter, to start gardening —', 0, 0, 17, '#c47b12', 'center');
  ctx.restore();
}

function drawResults(ctx, state) {
  ctx.fillStyle = '#2c4a35';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#ffd23c';
  for (let i = 0; i < 26; i += 1) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(i * 2.7);
    ctx.beginPath(); ctx.arc((i * 211) % VIEW_WIDTH, (i * 137) % 300, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f4eef8';
  ctx.beginPath(); ctx.arc(1080, 120, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c4a35';
  ctx.beginPath(); ctx.arc(1062, 108, 40, 0, Math.PI * 2); ctx.fill();
  panel(ctx, 340, 110, 600, 560);
  text(ctx, '🌙 The Season Rests', 640, 185, 36, '#2f6b1f', 'center');
  text(ctx, `Gardener's grade: ${seasonGrade(state.stats.earned)}`, 640, 232, 21, '#c47b12', 'center');
  const rows = [
    ['Seeds planted', state.stats.planted],
    ['Plots watered', state.stats.watered],
    ['Crops harvested', state.stats.harvested],
    ['Crops sold', state.stats.sold],
    ['Coins earned selling', `${state.stats.earned}c`],
    ['Coins in the purse', `${state.coins}c`],
    ['Harvest left in the pantry', `${Object.values(state.pantry).reduce((a, b) => a + b, 0)} (worth ${pantryValue(state)}c unsold)`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 292 + i * 44;
    text(ctx, label, 400, y, 16, COLOURS.ink, 'left', 'normal');
    text(ctx, String(value), 880, y, 16, COLOURS.ink, 'right');
    ctx.strokeStyle = 'rgba(122,73,31,0.25)';
    ctx.beginPath(); ctx.moveTo(400, y + 10); ctx.lineTo(880, y + 10); ctx.stroke();
  });
  text(ctx, 'Every garden teaches its gardener something.', 640, 622 - 20, 14, '#7a6a55', 'center', 'normal');
  text(ctx, '— press R, or click, to garden a new season —', 640, 648, 16.5, '#c47b12', 'center');
}

/** Draw the whole game for this frame. `t` is seconds since the page opened. */
export function renderGame(ctx, state, t) {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (state.screen === 'title') { drawTitle(ctx, state, t); return; }
  if (state.screen === 'results') { drawResults(ctx, state); return; }
  drawGarden(ctx, state, t);
  drawTopBar(ctx, state);
  drawTools(ctx, state);
  drawSeedShelf(ctx, state);
  drawSide(ctx, state);
  drawLogAndHints(ctx, state);
  drawFloatsAndParticles(ctx, state);
}
