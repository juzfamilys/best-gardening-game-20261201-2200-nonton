// Verdant Plot — rules and state: the garden beds, the seasons, water, weeds,
// aphids, bees, rain and the coin economy. No drawing and no DOM here, so the
// screenshot scenes can run the same rules forward on their own.

import {
  BELT, CROP_ORDER, CROPS, DRY_LINE, DRY_RATE, FIELD, GARDEN, PEST_RATE,
  PLOT_COUNT, SEASON_LEN, SEASONS, STEP, TOOLS, WEED_RATE, WILT_AFTER, BEE_BONUS,
  beltAt, beltRect, plotAt, plotRect,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_SEASON = 1;
export const EVENT_RAIN = 2;
export const EVENT_WILT = 4;
export const EVENT_OVER = 8;
export const EVENT_BEE = 16;

const YEAR_LEN = SEASON_LEN * SEASONS.length;
const DAY_LEN = SEASON_LEN / 30;

function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0.55, dryTime: 0, weed: false, pest: false, wilted: false };
}

export function createWorld(random) {
  const state = {
    time: 0,
    coins: 40,
    earned: 0,
    harvested: 0,
    harvestedBy: { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 },
    seeds: { carrot: 2, tomato: 0, pumpkin: 0, sunflower: 1 },
    plots: [],
    tool: 'carrot',
    messages: [],
    particles: [],
    rainUntil: -1,
    nextRainAt: 26 + random() * 18,
    bee: null,
    nextBeeAt: 30 + random() * 20,
    clouds: [],
    butterflies: [],
    over: false,
    stats: { planted: 0, watered: 0, harvested: 0, weeds: 0, pests: 0, bees: 0 },
    autoTimer: 0,
  };

  for (let i = 0; i < 4; i += 1) {
    state.clouds.push({ x: random() * FIELD.width, y: 62 + random() * 22, s: 0.7 + random() * 0.7, v: 6 + random() * 10 });
  }
  for (let i = 0; i < 2; i += 1) {
    state.butterflies.push({ x: 300 + random() * 700, y: 140 + random() * 120, phase: random() * 6.28, vx: 0, vy: 0 });
  }

  function seasonIndex() {
    return Math.min(SEASONS.length - 1, Math.floor(state.time / SEASON_LEN));
  }

  function season() {
    return SEASONS[seasonIndex()];
  }

  function dayNumber() {
    return Math.min(120, Math.floor(state.time / DAY_LEN) + 1);
  }

  function addMessage(text) {
    state.messages.push({ text, until: state.time + 4 });
    if (state.messages.length > 3) state.messages.shift();
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.7 + random() * 0.5, age: 0, color, size: 2 + random() * 3 });
    }
  }

  function growthStage(plot) {
    if (!plot.crop) return -1;
    if (plot.growth >= 1) return 3;
    if (plot.growth >= 0.45) return 2;
    if (plot.growth >= 0.15) return 1;
    return 0;
  }

  function reset() {
    state.time = 0;
    state.coins = 40;
    state.earned = 0;
    state.harvested = 0;
    state.harvestedBy = { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 };
    state.seeds = { carrot: 2, tomato: 0, pumpkin: 0, sunflower: 1 };
    state.plots = [];
    for (let i = 0; i < PLOT_COUNT; i += 1) state.plots.push(emptyPlot());
    state.tool = 'carrot';
    state.messages = [];
    state.particles = [];
    state.rainUntil = -1;
    state.nextRainAt = 26 + random() * 18;
    state.bee = null;
    state.nextBeeAt = 30 + random() * 20;
    state.over = false;
    state.stats = { planted: 0, watered: 0, harvested: 0, weeds: 0, pests: 0, bees: 0 };
    state.autoTimer = 0;
    addMessage('Welcome to Verdant Plot! Plant a seed, water it, harvest it.');
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.coins < crop.price) {
      addMessage(`Not enough coins for a ${crop.name} seed (${crop.price}c).`);
      return false;
    }
    state.coins -= crop.price;
    state.seeds[cropId] += 1;
    addMessage(`Bought 1 ${crop.name} seed for ${crop.price}c.`);
    return true;
  }

  function clickPlot(index) {
    const plot = state.plots[index];
    const r = plotRect(index);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    if (plot.wilted) {
      if (state.tool === 'hoe') {
        state.plots[index] = emptyPlot();
        burst(cx, cy, '#8a7a63', 10, 60);
        return 'hoed';
      }
      addMessage('That crop wilted! Clear it with the hoe (7).');
      return 'denied';
    }
    if (plot.weed) {
      plot.weed = false;
      state.stats.weeds += 1;
      burst(cx, cy - 20, '#558b2f', 10, 70);
      return 'weed-pulled';
    }
    if (plot.pest) {
      plot.pest = false;
      state.stats.pests += 1;
      burst(cx, cy - 30, '#4a2c1a', 8, 60);
      addMessage('Shooed the aphids away!');
      return 'pest-shooed';
    }
    const tool = state.tool;
    if (CROPS[tool]) {
      if (plot.crop) {
        addMessage('That bed is already planted.');
        return 'denied';
      }
      if (state.seeds[tool] <= 0) {
        if (state.coins < CROPS[tool].price) {
          addMessage(`No ${CROPS[tool].name} seeds — and not enough coins to buy one.`);
          return 'denied';
        }
        state.coins -= CROPS[tool].price;
        addMessage(`Bought 1 ${CROPS[tool].name} seed for ${CROPS[tool].price}c.`);
      } else {
        state.seeds[tool] -= 1;
      }
      plot.crop = tool;
      plot.growth = 0;
      plot.moisture = 0.6;
      plot.dryTime = 0;
      state.stats.planted += 1;
      burst(cx, cy, CROPS[tool].sprout, 8, 50);
      return 'planted';
    }
    if (tool === 'water') {
      if (!plot.crop) {
        addMessage('Nothing to water here — plant a seed first.');
        return 'denied';
      }
      plot.moisture = 1;
      plot.dryTime = 0;
      state.stats.watered += 1;
      for (let i = 0; i < 12; i += 1) {
        state.particles.push({
          x: cx - 40 + random() * 80, y: cy - 60, vx: (random() - 0.5) * 20, vy: 90 + random() * 60,
          life: 0.5 + random() * 0.3, age: 0, color: '#4fc3f7', size: 2 + random() * 2,
        });
      }
      return 'watered';
    }
    if (tool === 'harvest') {
      if (!plot.crop) {
        addMessage('Nothing to harvest here.');
        return 'denied';
      }
      if (plot.growth < 1) {
        addMessage('Not ripe yet — keep watering it.');
        return 'denied';
      }
      const crop = CROPS[plot.crop];
      state.coins += crop.value;
      state.earned += crop.value;
      state.harvested += 1;
      state.harvestedBy[plot.crop] += 1;
      state.stats.harvested += 1;
      burst(cx, cy - 20, crop.fruit, 16, 110);
      burst(cx, cy - 20, '#f2c94c', 8, 90);
      state.plots[index] = emptyPlot();
      return 'harvested';
    }
    if (tool === 'hoe') {
      if (!plot.crop) {
        addMessage('This bed is already clear.');
        return 'denied';
      }
      state.plots[index] = emptyPlot();
      burst(cx, cy, '#8a7a63', 10, 60);
      return 'hoed';
    }
    return null;
  }

  function collectBee() {
    if (!state.bee) return false;
    state.coins += BEE_BONUS;
    state.earned += BEE_BONUS;
    state.stats.bees += 1;
    burst(state.bee.x, state.bee.y, '#f2c94c', 14, 100);
    addMessage(`Caught a bee's thanks! +${BEE_BONUS} coins.`);
    state.bee = null;
    state.nextBeeAt = state.time + 24 + random() * 22;
    return true;
  }

  /** A click in logical pixels: belt, bee, or a garden bed. Returns an event name. */
  function clickAt(x, y) {
    if (state.bee) {
      const dx = x - state.bee.x;
      const dy = y - state.bee.y;
      if (dx * dx + dy * dy < 32 * 32) {
        collectBee();
        return 'bee';
      }
    }
    const belt = beltAt(x, y);
    if (belt >= 0) {
      const tool = TOOLS[belt];
      const r = beltRect(belt);
      const buyZone = x >= r.x + r.w - 48;
      if (CROPS[tool.id] && buyZone) {
        return buySeed(tool.id) ? 'bought' : 'denied';
      }
      state.tool = tool.id;
      return 'selected';
    }
    const plot = plotAt(x, y);
    if (plot >= 0) return clickPlot(plot);
    return null;
  }

  function step(dt) {
    let events = EVENT_NONE;
    if (state.over) return events;
    const prevSeason = seasonIndex();
    state.time += dt;
    if (state.time >= YEAR_LEN) {
      state.time = YEAR_LEN;
      state.over = true;
      return EVENT_OVER;
    }
    if (seasonIndex() !== prevSeason) {
      events |= EVENT_SEASON;
      addMessage(`${season().name} has arrived — growth x${season().mult}, soil dries x${season().dry}.`);
    }

    const s = season();
    const raining = state.time < state.rainUntil;
    if (!raining && state.time >= state.nextRainAt) {
      state.rainUntil = state.time + 6;
      state.nextRainAt = state.time + 34 + random() * 22;
      events |= EVENT_RAIN;
      addMessage('Rain! Every bed is watered for free.');
    }

    // Bee visits when sunflowers are about.
    const hasSunflower = state.plots.some((p) => p.crop === 'sunflower' && p.growth > 0.3);
    if (!state.bee && hasSunflower && state.time >= state.nextBeeAt) {
      state.bee = { x: 300 + random() * 700, y: 150 + random() * 160, until: state.time + 9, vx: 0, vy: 0 };
      events |= EVENT_BEE;
      addMessage('A bee is visiting your sunflowers — click it for +5 coins!');
    }
    if (state.bee) {
      state.bee.x += (random() - 0.5) * 90 * dt;
      state.bee.y += (random() - 0.5) * 60 * dt;
      state.bee.x = Math.max(GARDEN.x, Math.min(GARDEN.x + 4 * GARDEN.bedW, state.bee.x));
      state.bee.y = Math.max(110, Math.min(600, state.bee.y));
      if (state.time >= state.bee.until) {
        state.bee = null;
        state.nextBeeAt = state.time + 24 + random() * 22;
      }
    }

    for (const plot of state.plots) {
      if (plot.crop && !plot.wilted) {
        plot.moisture = Math.max(0, plot.moisture - DRY_RATE * s.dry * dt + (raining ? 0.45 * dt : 0));
        if (plot.moisture <= 0) {
          plot.dryTime += dt;
          if (plot.dryTime > WILT_AFTER) {
            plot.wilted = true;
            events |= EVENT_WILT;
            addMessage(`A ${CROPS[plot.crop].name} wilted from thirst! Hoe it clear.`);
          }
        } else {
          plot.dryTime = 0;
        }
        if (plot.moisture > DRY_LINE && !plot.wilted) {
          let rate = (dt / CROPS[plot.crop].grow) * s.mult;
          if (plot.weed) rate *= 0.5;
          if (plot.pest) rate = 0;
          plot.growth = Math.min(1, plot.growth + rate);
        }
        if (!plot.weed && random() < WEED_RATE * dt) plot.weed = true;
        if (!plot.pest && plot.growth > 0.2 && plot.growth < 1 && random() < PEST_RATE * dt) plot.pest = true;
      } else if (!plot.crop && !plot.weed && random() < WEED_RATE * dt * 0.5) {
        plot.weed = true;
      }
    }

    for (const cloud of state.clouds) {
      cloud.x += cloud.v * dt;
      if (cloud.x > FIELD.width + 120) cloud.x = -120;
    }
    for (const fly of state.butterflies) {
      fly.phase += dt;
      fly.x += Math.sin(fly.phase * 0.9) * 26 * dt;
      fly.y += Math.cos(fly.phase * 1.3) * 16 * dt;
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
      if (p.age >= p.life) state.particles.splice(i, 1);
    }
    state.messages = state.messages.filter((m) => m.until > state.time);
    return events;
  }

  /** One autopilot decision, as a player would make it: harvest, weed, shoo,
   *  water, plant, hoe — in that order. Used by the screenshot scenes. */
  function autopilot() {
    if (state.bee) {
      collectBee();
      return;
    }
    let i;
    for (i = 0; i < PLOT_COUNT; i += 1) {
      if (state.plots[i].crop && state.plots[i].growth >= 1 && !state.plots[i].wilted) {
        state.tool = 'harvest';
        clickPlot(i);
        return;
      }
    }
    for (i = 0; i < PLOT_COUNT; i += 1) {
      if (state.plots[i].weed || state.plots[i].pest) {
        clickPlot(i);
        return;
      }
    }
    for (i = 0; i < PLOT_COUNT; i += 1) {
      if (state.plots[i].wilted) {
        state.tool = 'hoe';
        clickPlot(i);
        return;
      }
    }
    for (i = 0; i < PLOT_COUNT; i += 1) {
      const p = state.plots[i];
      if (p.crop && !p.wilted && p.moisture < 0.5) {
        state.tool = 'water';
        clickPlot(i);
        return;
      }
    }
    for (i = 0; i < PLOT_COUNT; i += 1) {
      if (!state.plots[i].crop) {
        const hasSunflower = state.plots.some((p) => p.crop === 'sunflower');
        let pick = 'carrot';
        if (!hasSunflower && state.coins >= CROPS.sunflower.price + CROPS.carrot.price) pick = 'sunflower';
        else if (state.coins >= CROPS.pumpkin.price + CROPS.carrot.price) pick = 'pumpkin';
        else if (state.coins >= CROPS.tomato.price + CROPS.carrot.price) pick = 'tomato';
        state.tool = pick;
        clickPlot(i);
        return;
      }
    }
  }

  reset();

  return {
    state,
    reset,
    step,
    clickAt,
    clickPlot,
    buySeed,
    collectBee,
    autopilot,
    seasonIndex,
    season,
    dayNumber,
    growthStage,
    get score() {
      return state.earned;
    },
  };
}
