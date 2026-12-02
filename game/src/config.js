// Verdant Plot — every tuning number, colour and layout in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One season lasts this long; a year is four seasons, then the game ends. */
export const SEASON_LEN = 45;
export const SEASONS = [
  { name: 'Spring', short: 'SPR', mult: 1.25, dry: 1.0, skyTop: '#8ec9ee', skyBot: '#d8f0d8', sun: '#ffd94d', ground: '#7a9b4e', accent: '#ff8fb3' },
  { name: 'Summer', short: 'SUM', mult: 1.0, dry: 1.6, skyTop: '#5fb2f0', skyBot: '#cfeec2', sun: '#ffcf2e', ground: '#6d9a3f', accent: '#ff5d5d' },
  { name: 'Autumn', short: 'AUT', mult: 0.8, dry: 0.9, skyTop: '#e8a56b', skyBot: '#f2d8a0', sun: '#ff9d2e', ground: '#8a7a35', accent: '#e07840' },
  { name: 'Winter', short: 'WIN', mult: 0.5, dry: 0.6, skyTop: '#a9bed6', skyBot: '#e8eef2', sun: '#fff3c4', ground: '#7d8a6a', accent: '#7fb3d5' },
];

/** The four crops. price: coins to buy one seed. value: coins a harvest pays.
 *  grow: seconds of watered growth to mature at season multiplier 1. */
export const CROPS = {
  carrot: { name: 'Carrot', price: 5, value: 12, grow: 14, sprout: '#69b455', leaf: '#3f9e4d', fruit: '#ff8c42', seed: '#e2725b', blurb: 'Fast & cheap' },
  tomato: { name: 'Tomato', price: 10, value: 26, grow: 22, sprout: '#5da85a', leaf: '#2f7d32', fruit: '#e33e2b', seed: '#d94f3d', blurb: 'Steady earner' },
  pumpkin: { name: 'Pumpkin', price: 18, value: 50, grow: 34, sprout: '#7cb35a', leaf: '#2e7d32', fruit: '#ff7b1c', seed: '#c96a1e', blurb: 'Slow, big payout' },
  sunflower: { name: 'Sunflower', price: 8, value: 20, grow: 16, sprout: '#8bc34a', leaf: '#558b2f', fruit: '#ffc21c', seed: '#8d6e63', blurb: 'Bees love it' },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower'];

/** Tools in the belt, in order, with their keyboard shortcuts. */
export const TOOLS = [
  { id: 'carrot', label: 'Carrot seed', key: '1' },
  { id: 'tomato', label: 'Tomato seed', key: '2' },
  { id: 'pumpkin', label: 'Pumpkin seed', key: '3' },
  { id: 'sunflower', label: 'Sunflower seed', key: '4' },
  { id: 'water', label: 'Watering can', key: '5' },
  { id: 'harvest', label: 'Harvest basket', key: '6' },
  { id: 'hoe', label: 'Hoe', key: '7' },
];

/** The garden beds: 4 columns by 3 rows. */
export const GARDEN = { x: 224, y: 92, cols: 4, rows: 3, bedW: 252, bedH: 168, gapX: 14, gapY: 14 };
export const PLOT_COUNT = GARDEN.cols * GARDEN.rows;

/** The toolbelt panel on the left. */
export const BELT = { x: 12, y: 116, w: 196, rowH: 56, gap: 8 };

/** Moisture below this and a planted crop stops growing. */
export const DRY_LINE = 0.25;
/** Seconds bone-dry before a planted crop wilts. */
export const WILT_AFTER = 10;
/** Moisture lost per second (times the season's dry factor). */
export const DRY_RATE = 0.022;
/** Chance per second a plot sprouts a weed / a growing crop gets aphids. */
export const WEED_RATE = 0.006;
export const PEST_RATE = 0.004;
/** A bee visit pays this many coins when clicked. */
export const BEE_BONUS = 5;

export const PALETTE = {
  soil: '#5d4030',
  soilDark: '#4a3226',
  soilLight: '#7b5a44',
  panel: '#fff8e7',
  panelEdge: '#d8c49a',
  text: '#3a2c1e',
  muted: '#8a7a63',
  coin: '#f2c94c',
  water: '#4fc3f7',
  weed: '#558b2f',
  pest: '#4a2c1a',
  title: '#2e4a22',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest total is kept between visits (this browser only). */
export const BEST_KEY = 'verdant-plot.best';

/** Pixel rectangle of plot `index` (0..11), row-major. */
export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.bedW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.bedH + GARDEN.gapY),
    w: GARDEN.bedW,
    h: GARDEN.bedH,
  };
}

/** Pixel rectangle of toolbelt row `index` (0..6). */
export function beltRect(index) {
  return { x: BELT.x, y: BELT.y + index * (BELT.rowH + BELT.gap), w: BELT.w, h: BELT.rowH };
}

/** Which plot, if any, holds the point (logical pixels), else -1. */
export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

/** Which toolbelt row, if any, holds the point (logical pixels), else -1. */
export function beltAt(x, y) {
  for (let i = 0; i < TOOLS.length; i += 1) {
    const r = beltRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}
