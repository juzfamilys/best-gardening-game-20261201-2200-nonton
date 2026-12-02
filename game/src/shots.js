// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh garden for a fixed number of steps, steered by the
// same autopilot a hurried player would use (harvest what's ripe, pull weeds,
// water what's thirsty, plant what's affordable), so every frame is what a real
// game looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Steps to simulate, and how often (in steps) the autopilot acts. */
const START_SECONDS = 14;
const PLAY_SECONDS = 55;
const END_SECONDS = 181;
const AUTO_EVERY = 15;

function simulate(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    if (index % AUTO_EVERY === 0) world.autopilot();
    if (world.step(STEP) & 8) break; // EVENT_OVER
  }
}

/** Pick a planted plot to hover the watering can over, so the shot shows the
 *  can in hand above a real bed. */
function waterHover(world) {
  const plots = world.state.plots;
  for (let i = 0; i < plots.length; i += 1) {
    if (plots[i].crop && !plots[i].wilted && plots[i].moisture < 0.9) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      return { x: 224 + col * 266 + 126, y: 92 + row * 182 + 84, inside: true };
    }
  }
  return { x: 640, y: 300, inside: true };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it, the best score to show, and where the
 * pointer rests for the shot.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // A fuller starting pouch and purse, so the title backdrop shows several
    // beds growing and a healthy coin balance.
    world.state.seeds = { carrot: 3, tomato: 1, pumpkin: 1, sunflower: 2 };
    world.state.coins = 120;
    simulate(world, START_SECONDS);
    world.state.tool = 'water';
    return { screen: SCREEN_TITLE, best: 0, mouse: waterHover(world) };
  }
  if (name === 'play') {
    simulate(world, PLAY_SECONDS);
    world.state.tool = 'water';
    return { screen: SCREEN_PLAY, best: world.state.earned, mouse: waterHover(world) };
  }
  simulate(world, END_SECONDS);
  return { screen: SCREEN_OVER, best: world.state.earned, mouse: { x: -100, y: -100, inside: false } };
}
