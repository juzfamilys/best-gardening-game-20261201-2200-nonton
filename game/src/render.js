// Verdant Plot — canvas drawing: sky and seasons, the garden beds, the crops at
// every stage of growth, the toolbelt and inventories, the season calendar, and
// the title / pause / game-over screens. Nothing here changes the rules.

import {
  BELT, CROPS, CROP_ORDER, DRY_LINE, FIELD, FONT, GARDEN, PALETTE, PLOT_COUNT, SEASONS,
  TOOLS, beltRect, plotRect,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOOL_NAMES = { water: 'Watering can', harvest: 'Harvest basket', hoe: 'Hoe' };

/** Deterministic jitter for plot `i`, so decorations never shimmer between frames. */
function hash(i, salt) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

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

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    const scale = Math.min(w / FIELD.width, h / FIELD.height);
    const ox = (w - FIELD.width * scale) / 2;
    const oy = (h - FIELD.height * scale) / 2;
    return { scale, ox, oy, w, h };
  }

  function drawSky(state, season) {
    const { scale, ox, oy, w, h } = fit();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2e4a22';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    const sky = ctx.createLinearGradient(0, 0, 0, 500);
    sky.addColorStop(0, season.skyTop);
    sky.addColorStop(1, season.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    ctx.fillStyle = season.sun;
    ellipse(ctx, 1170, 74, 18, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ellipse(ctx, 1170, 74, 24, 24);
    ctx.fillStyle = season.sun;
    ellipse(ctx, 1170, 74, 18, 18);
    // Clouds.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const c of state.clouds) {
      ellipse(ctx, c.x, c.y, 46 * c.s, 16 * c.s);
      ellipse(ctx, c.x + 30 * c.s, c.y + 4, 34 * c.s, 13 * c.s);
      ellipse(ctx, c.x - 32 * c.s, c.y + 5, 30 * c.s, 12 * c.s);
    }
    // Grass.
    ctx.fillStyle = season.ground;
    ctx.fillRect(0, 92, FIELD.width, 568);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
    for (let i = 0; i < 40; i += 1) {
      const gx = hash(i, 3) * FIELD.width;
      const gy = 100 + hash(i, 7) * 544;
      ctx.fillRect(gx, gy, 26, 3);
    }
    // Lawn edge along the top of the grass.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(0, 92, FIELD.width, 5);
  }

  function drawCrop(ctx, plot, rect) {
    const cx = rect.x + rect.w / 2;
    const base = rect.y + rect.h - 34;
    const crop = CROPS[plot.crop];
    const stage = plot.growth >= 1 ? 3 : plot.growth >= 0.45 ? 2 : plot.growth >= 0.15 ? 1 : 0;
    if (plot.wilted) {
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx - 14, base - 18, cx - 22, base - 6);
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx + 12, base - 16, cx + 20, base - 4);
      ctx.stroke();
      return;
    }
    if (stage === 0) {
      ctx.fillStyle = crop.seed;
      ellipse(ctx, cx - 8, base - 2, 3, 3);
      ellipse(ctx, cx + 8, base - 2, 3, 3);
      ctx.strokeStyle = crop.sprout;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.lineTo(cx, base - 8);
      ctx.stroke();
      return;
    }
    // Leaves.
    ctx.fillStyle = crop.leaf;
    const sway = Math.sin(plot.growth * 9 + 1) * 2;
    if (stage === 1) {
      ellipse(ctx, cx - 9 + sway, base - 10, 9, 5);
      ellipse(ctx, cx + 9 + sway, base - 10, 9, 5);
      ctx.fillRect(cx - 1, base - 14, 2, 14);
      return;
    }
    const spread = stage === 2 ? 26 : 34;
    ellipse(ctx, cx - spread / 2, base - 16, 20, 12);
    ellipse(ctx, cx + spread / 2, base - 16, 20, 12);
    ellipse(ctx, cx, base - 26, 20, 12);
    ctx.fillStyle = crop.leaf;
    ctx.fillRect(cx - 2, base - 30, 4, 30);
    if (stage === 3) {
      if (plot.crop === 'carrot') {
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, cx - 12, base - 2, 9, 6);
        ellipse(ctx, cx + 10, base - 2, 9, 6);
        ellipse(ctx, cx, base - 4, 10, 6);
        ctx.strokeStyle = crop.leaf;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 12, base - 6);
        ctx.lineTo(cx - 16, base - 20);
        ctx.moveTo(cx + 10, base - 6);
        ctx.lineTo(cx + 14, base - 20);
        ctx.moveTo(cx, base - 8);
        ctx.lineTo(cx, base - 24);
        ctx.stroke();
      } else if (plot.crop === 'pumpkin') {
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, cx, base - 12, 30, 20);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ellipse(ctx, cx - 10, base - 18, 8, 5);
        ctx.strokeStyle = '#7a4a12';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, base - 30);
        ctx.lineTo(cx + 4, base - 40);
        ctx.stroke();
      } else if (plot.crop === 'sunflower') {
        ctx.fillStyle = crop.leaf;
        ctx.fillRect(cx - 3, base - 78, 6, 78);
        ctx.fillStyle = crop.fruit;
        for (let p = 0; p < 10; p += 1) {
          const a = (p / 10) * Math.PI * 2;
          ellipse(ctx, cx + Math.cos(a) * 22, base - 84 + Math.sin(a) * 22, 9, 6);
        }
        ctx.fillStyle = '#7a4a12';
        ellipse(ctx, cx, base - 84, 13, 13);
        ctx.fillStyle = '#5d3a0e';
        ellipse(ctx, cx - 4, base - 87, 2, 2);
        ellipse(ctx, cx + 4, base - 81, 2, 2);
      } else {
        // Tomato: red fruit on the bush.
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, cx - 16, base - 12, 9, 9);
        ellipse(ctx, cx + 14, base - 18, 9, 9);
        ellipse(ctx, cx + 2, base - 8, 9, 9);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ellipse(ctx, cx - 19, base - 15, 3, 3);
        ellipse(ctx, cx + 11, base - 21, 3, 3);
      }
      // Ripe glow.
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(rect.x + 5, rect.y + 5, rect.w - 10, rect.h - 10);
      ctx.setLineDash([]);
    }
  }

  function drawBeds(state, world) {
    for (let i = 0; i < PLOT_COUNT; i += 1) {
      const plot = state.plots[i];
      const r = plotRect(i);
      const wet = plot.crop ? plot.moisture : 0.4;
      ctx.fillStyle = wet > 0.6 ? PALETTE.soilDark : wet > DRY_LINE ? PALETTE.soil : PALETTE.soilLight;
      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Furrows.
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.lineWidth = 3;
      for (let f = 1; f <= 3; f += 1) {
        const fy = r.y + (r.h / 4) * f;
        ctx.beginPath();
        ctx.moveTo(r.x + 12, fy);
        ctx.lineTo(r.x + r.w - 12, fy);
        ctx.stroke();
      }
      if (plot.crop) drawCrop(ctx, plot, r);
      if (plot.weed) {
        ctx.strokeStyle = PALETTE.weed;
        ctx.lineWidth = 3;
        const wx = r.x + 30 + hash(i, 11) * (r.w - 60);
        const wy = r.y + r.h - 40;
        for (let b = -1; b <= 1; b += 1) {
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.quadraticCurveTo(wx + b * 12, wy - 22, wx + b * 18, wy - 30);
          ctx.stroke();
        }
      }
      if (plot.pest) {
        ctx.fillStyle = PALETTE.pest;
        for (let p = 0; p < 3; p += 1) {
          const px = r.x + 50 + hash(i, 21 + p) * (r.w - 100);
          const py = r.y + 30 + hash(i, 31 + p) * 60;
          ellipse(ctx, px, py, 4, 3);
        }
      }
      // Growth + moisture bars under the bed.
      if (plot.crop && !plot.wilted) {
        const bw = r.w - 24;
        const bx = r.x + 12;
        const by = r.y + r.h - 14;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        roundRect(ctx, bx, by, bw, 6, 3);
        ctx.fill();
        ctx.fillStyle = plot.growth >= 1 ? '#f2c94c' : '#8bc34a';
        roundRect(ctx, bx, by, bw * plot.growth, 6, 3);
        ctx.fill();
        ctx.fillStyle = plot.moisture > DRY_LINE ? '#4fc3f7' : '#e5534b';
        ctx.fillRect(bx, by - 5, bw * plot.moisture, 3);
      }
      if (plot.crop && !plot.wilted && plot.moisture <= DRY_LINE) {
        ctx.fillStyle = '#e5534b';
        ctx.font = 'bold 15px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText('thirsty! water me', r.x + 12, r.y + 22);
      }
      if (plot.wilted) {
        ctx.fillStyle = '#e5534b';
        ctx.font = 'bold 15px ' + FONT;
        ctx.textAlign = 'left';
        ctx.fillText('wilted — hoe it', r.x + 12, r.y + 22);
      }
    }
  }

  function drawToolIcon(ctx, id, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 24, s / 24);
    if (id === 'water') {
      ctx.fillStyle = '#5b8dd9';
      ctx.fillRect(2, 10, 14, 9);
      ctx.beginPath();
      ctx.moveTo(16, 12);
      ctx.lineTo(23, 7);
      ctx.lineTo(23, 9);
      ctx.lineTo(17, 15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3a6db0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(6, 10, 5, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#4fc3f7';
      ellipse(ctx, 24, 11, 2, 2);
      ellipse(ctx, 25, 15, 2, 2);
    } else if (id === 'harvest') {
      ctx.fillStyle = '#b07a3a';
      ctx.beginPath();
      ctx.moveTo(2, 10);
      ctx.lineTo(22, 10);
      ctx.lineTo(19, 21);
      ctx.lineTo(5, 21);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8a5a22';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(12, 10, 6, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#ff8c42';
      ellipse(ctx, 8, 8, 3, 3);
      ellipse(ctx, 15, 7, 3, 3);
    } else if (id === 'hoe') {
      ctx.strokeStyle = '#8a5a22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, 22);
      ctx.lineTo(17, 6);
      ctx.stroke();
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.moveTo(17, 3);
      ctx.lineTo(23, 9);
      ctx.lineTo(19, 13);
      ctx.lineTo(14, 8);
      ctx.closePath();
      ctx.fill();
    } else {
      const crop = CROPS[id];
      ctx.fillStyle = '#f5e6c8';
      roundRect(ctx, 3, 3, 18, 18, 3);
      ctx.fill();
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, 12, 12, 5, 5);
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, 12, 7, 4, 2.5);
    }
    ctx.restore();
  }

  function drawBelt(state) {
    const rowsH = TOOLS.length * (BELT.rowH + BELT.gap);
    const panelH = (BELT.y - 76) + rowsH + 84;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, BELT.x - 4, 76, BELT.w + 8, panelH, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('TOOLBELT  (keys 1–7)', BELT.x + 8, 100);
    for (let i = 0; i < TOOLS.length; i += 1) {
      const tool = TOOLS[i];
      const r = beltRect(i);
      const selected = state.tool === tool.id;
      ctx.fillStyle = selected ? '#dcefc2' : '#fffdf6';
      roundRect(ctx, r.x, r.y, r.w, r.h, 9);
      ctx.fill();
      ctx.strokeStyle = selected ? '#5a8a3c' : '#e3d5b3';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      drawToolIcon(ctx, tool.id, r.x + 8, r.y + 14, 28);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 13px ' + FONT;
      const label = CROPS[tool.id] ? CROPS[tool.id].name : TOOL_NAMES[tool.id];
      ctx.fillText(label, r.x + 44, r.y + 20);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '12px ' + FONT;
      if (CROPS[tool.id]) {
        ctx.fillText(`${CROPS[tool.id].price}c · owned ×${state.seeds[tool.id]}`, r.x + 44, r.y + 38);
        ctx.fillStyle = '#5a8a3c';
        roundRect(ctx, r.x + r.w - 46, r.y + 8, 38, 40, 7);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px ' + FONT;
        ctx.fillText('+BUY', r.x + r.w - 42, r.y + 24);
        ctx.font = '11px ' + FONT;
        ctx.fillText(`${CROPS[tool.id].price}c`, r.x + r.w - 40, r.y + 40);
      } else {
        ctx.fillText(tool.id === 'water' ? 'keeps soil wet' : tool.id === 'harvest' ? 'pick ripe crops' : 'clear wilted beds', r.x + 44, r.y + 38);
      }
    }
    // Harvest inventory.
    const hy = BELT.y + TOOLS.length * (BELT.rowH + BELT.gap) + 8;
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('HARVEST', BELT.x + 8, hy + 6);
    let hx = BELT.x + 8;
    for (const id of CROP_ORDER) {
      drawToolIcon(ctx, id, hx, hy + 16, 20);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText(`×${state.harvestedBy[id]}`, hx + 22, hy + 32);
      hx += 48;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    ctx.fillText(`Harvested: ${state.harvested} · Earned: ${state.earned}c`, BELT.x + 8, hy + 52);
  }

  function drawTopBar(state, season, world) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 60);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 58, FIELD.width, 2);
    // Title.
    drawSproutMark(30, 22, 1.6);
    ctx.fillStyle = PALETTE.title;
    ctx.font = 'bold 26px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('Verdant Plot', 48, 28);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px ' + FONT;
    ctx.fillText('a seasons gardening game', 48, 48);
    // Season calendar.
    const calX = 330;
    const calW = 560;
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(`Year 1 · Day ${world.dayNumber()} of 120`, calX + calW / 2, 14);
    for (let i = 0; i < SEASONS.length; i += 1) {
      const sx = calX + i * (calW / 4);
      const sw = calW / 4 - 6;
      const current = i === world.seasonIndex();
      const progress = current ? (state.time % 45) / 45 : i < world.seasonIndex() ? 1 : 0;
      ctx.fillStyle = current ? SEASONS[i].accent : '#efe6cf';
      roundRect(ctx, sx, 20, sw, 30, 7);
      ctx.fill();
      if (progress > 0) {
        ctx.fillStyle = SEASONS[i].accent;
        roundRect(ctx, sx, 20, sw * progress, 30, 7);
        ctx.fill();
      }
      ctx.strokeStyle = current ? '#3a2c1e' : '#d8c49a';
      ctx.lineWidth = current ? 2.5 : 1.5;
      ctx.stroke();
      ctx.fillStyle = current ? '#fff' : PALETTE.text;
      ctx.font = 'bold 13px ' + FONT;
      ctx.fillText(SEASONS[i].name, sx + sw / 2, 40);
    }
    // Coins.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.coin;
    ellipse(ctx, 950, 28, 15, 15);
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('¢', 950, 33);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText(`${state.coins} coin${state.coins === 1 ? '' : 's'}`, 1080, 34);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    ctx.fillText(`earned ${state.earned}c`, 1080, 50);
    ctx.textAlign = 'left';
  }

  function drawBottomBar(state) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 660, FIELD.width, 60);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 660, FIELD.width, 2);
    const msg = state.messages[state.messages.length - 1];
    ctx.fillStyle = PALETTE.text;
    ctx.font = '15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(msg ? msg.text : 'Plant a seed, water it, harvest it when it shines.', 16, 688);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('Click a bed to use the selected tool  ·  1–7 tools  ·  P pause  ·  M mute', FIELD.width - 16, 688);
    ctx.textAlign = 'left';
  }

  function drawBee(state) {
    const bee = state.bee;
    if (!bee) return;
    const bob = Math.sin(state.time * 6) * 4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ellipse(ctx, bee.x - 8, bee.y + bob - 8, 9, 5);
    ellipse(ctx, bee.x + 8, bee.y + bob - 8, 9, 5);
    ctx.fillStyle = '#f2c94c';
    ellipse(ctx, bee.x, bee.y + bob, 11, 8);
    ctx.fillStyle = '#3a2c1e';
    ctx.fillRect(bee.x - 3, bee.y + bob - 7, 3, 14);
    ctx.fillRect(bee.x + 3, bee.y + bob - 7, 3, 14);
    ctx.fillStyle = '#e5534b';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('+5c — click me!', bee.x, bee.y + bob - 16);
    ctx.textAlign = 'left';
  }

  function drawButterflies(state) {
    for (const fly of state.butterflies) {
      const flap = Math.sin(state.time * 14 + fly.phase) * 0.6 + 0.6;
      ctx.fillStyle = 'rgba(255, 143, 179, 0.9)';
      ellipse(ctx, fly.x - 5 * flap, fly.y, 5, 3);
      ellipse(ctx, fly.x + 5 * flap, fly.y, 5, 3);
      ctx.fillStyle = '#3a2c1e';
      ctx.fillRect(fly.x - 1, fly.y - 3, 2, 6);
    }
  }

  function drawRain(state) {
    if (state.time >= state.rainUntil || state.rainUntil < 0) return;
    ctx.strokeStyle = 'rgba(120, 180, 255, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const rx = (hash(i, 51) * FIELD.width + state.time * 160) % FIELD.width;
      const ry = (hash(i, 61) * 660 + state.time * 520) % 660 + 80;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHandTool(state, mouse) {
    if (!mouse.inside) return;
    const px = mouse.x;
    const py = mouse.y;
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = 'rgba(255, 248, 231, 0.9)';
    roundRect(ctx, px + 14, py - 26, 118, 22, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '12px ' + FONT;
    const label = CROPS[state.tool] ? `${CROPS[state.tool].name} seed` : TOOL_NAMES[state.tool];
    ctx.fillText(label, px + 22, py - 11);
    drawToolIcon(ctx, state.tool, px - 2, py - 16, 30);
    ctx.restore();
  }

  function drawSproutMark(x, y, s) {
    ctx.strokeStyle = PALETTE.title;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y + 6 * s);
    ctx.lineTo(x, y - 2 * s);
    ctx.stroke();
    ctx.fillStyle = '#3f9e4d';
    ellipse(ctx, x - 5 * s, y - 3 * s, 5 * s, 2.5 * s);
    ellipse(ctx, x + 5 * s, y - 3 * s, 5 * s, 2.5 * s);
  }

  function overlay(title, lines, foot, best) {
    ctx.fillStyle = 'rgba(20, 30, 16, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 340, 150, 600, 380, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.title;
    ctx.font = 'bold 40px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(title, 640, 220);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px ' + FONT;
    let y = 268;
    for (const line of lines) {
      ctx.fillText(line, 640, y);
      y += 30;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px ' + FONT;
    ctx.fillText(foot, 640, y + 22);
    if (best > 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 15px ' + FONT;
      ctx.fillText(`Best harvest so far: ${best} coins`, 640, y + 52);
    }
    ctx.textAlign = 'left';
  }

  function draw(world, screen, best, mouse) {
    const { state } = world;
    const season = world.season();
    // Size the canvas to its element once per frame (cheap and resize-safe).
    const cw = canvas.clientWidth || FIELD.width;
    const ch = canvas.clientHeight || FIELD.height;
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    drawSky(state, season);
    drawBeds(state, world);
    drawButterflies(state);
    drawBee(state);
    drawRain(state);
    drawParticles(state);
    drawBelt(state);
    drawTopBar(state, season, world);
    drawBottomBar(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHandTool(state, mouse);
    if (screen === SCREEN_TITLE) {
      overlay('Verdant Plot', [
        'You have one year — four seasons — to grow the richest garden.',
        'Pick a seed (1–4), click a bed to plant it, water it (5) until it shines,',
        'then harvest it (6) for coins. Pull weeds, shoo aphids, hoe wilted crops.',
        'Rain waters everything for free. Sunflowers bring bees worth +5 coins.',
        'Spring grows fastest, Winter slowest — plan your planting!',
      ], 'Press Space or click to start', best);
    } else if (screen === SCREEN_PAUSED) {
      overlay('Paused', ['Take a breath. The garden waits for you.'], 'Press P or Space to keep gardening', best);
    } else if (screen === SCREEN_OVER) {
      overlay('The year is over!', [
        `You earned ${state.earned} coins and harvested ${state.harvested} crops.`,
        `Planted ${state.stats.planted} · watered ${state.stats.watered} · weeds pulled ${state.stats.weeds} · aphids shooed ${state.stats.pests}.`,
        state.earned >= 1500 ? 'A legendary harvest — the village will talk about this garden!' :
        state.earned >= 700 ? 'A fine harvest — your neighbours are jealous.' :
        'A humble harvest — next year, plant earlier and water more!',
      ], 'Press Space to play another year', best);
    }
  }

  return { draw, fit };
}
