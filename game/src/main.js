// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and game over.
//
// ?seed=N fixes the garden's luck. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP, TOOLS } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER, EVENT_RAIN, EVENT_SEASON } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** The title garden restarts its demo after this many seconds, so it never ends. */
const TITLE_DEMO_SECONDS = 30;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const f = renderer.fit();
  return { x: (clientX - rect.left - f.ox) / f.scale, y: (clientY - rect.top - f.oy) / f.scale };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    try {
      renderer.draw(world, scene.screen, scene.best, scene.mouse);
    } catch (err) {
      window.__shotError = String(err && err.message ? err.message : err);
      return;
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, toLogical);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    audio.play('over');
    announce(`The year is over. You earned ${world.state.earned} coins. Best ${best}.`);
  }

  function soundFor(eventName) {
    if (!eventName) return;
    if (eventName === 'planted') audio.play('planted');
    else if (eventName === 'watered') audio.play('watered');
    else if (eventName === 'harvested') audio.play('harvested');
    else if (eventName === 'bought') audio.play('bought');
    else if (eventName === 'denied') audio.play('denied');
    else if (eventName === 'selected') audio.play('selected');
    else if (eventName === 'weed-pulled' || eventName === 'hoed') audio.play('weed');
    else if (eventName === 'bee') audio.play('bee');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    for (const row of input.takeToolPresses()) {
      if (screen !== SCREEN_PLAY) continue;
      world.state.tool = TOOLS[row].id;
      audio.play('selected');
    }
    for (const click of input.takeClicks()) {
      audio.resume();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        continue;
      }
      if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
        continue;
      }
      soundFor(world.clickAt(click.x, click.y));
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP);
      if (world.state.time > TITLE_DEMO_SECONDS) world.reset();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const events = world.step(STEP);
    if (events & EVENT_SEASON) audio.play('season');
    if (events & EVENT_RAIN) audio.play('rain');
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
      step();
      accumulator -= STEP;
    }
    if (screen !== SCREEN_TITLE && screen !== SCREEN_PLAY) accumulator = 0;
    renderer.draw(world, screen, best, input.mouse());
  }

  // Leaving the tab pauses a running game rather than letting crops thirst unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Verdant Plot. Press Space or click to start.');
  requestAnimationFrame(frame);
}

try {
  if (shot) runShot(shot);
  else runGame();
} catch (err) {
  window.__shotError = String(err && err.message ? err.message : err);
  throw err;
}
