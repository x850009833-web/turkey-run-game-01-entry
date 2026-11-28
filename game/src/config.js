// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scroll per metre of escape distance. */
export const PX_PER_METRE = 50;

/** Distance, in metres, at which the turkey reaches the forest and escapes. */
export const ESCAPE_DISTANCE = 2200;

export const TURKEY = {
  x: 230,
  width: 66,
  height: 58,
  slideHeight: 34,
  jumpVelocity: 1080,
  gravity: 2900,
  maxJumps: 2,
  invulnerable: 1.4,
};

export const FARMER = {
  /** The pursuit gap: 100 is a safe lead, 0 is caught. */
  startGap: 100,
  hitCost: 30,
  puddleCost: 10,
  dashGain: 16,
  regenPerSecond: 3,
};

export const LIVES = 3;

export const SPEED = {
  base: 380,
  perMetre: 0.09,
  max: 660,
  hitSlow: 0.55,
  hitSlowSeconds: 0.7,
  dashBoost: 420,
  dashSeconds: 0.45,
  dashCooldown: 2.2,
};

/** The three legs of the escape: farmyard, barn, kitchen. */
export const STAGES = [
  { name: 'THE FARMYARD', from: 0, to: 600, tint: 'farm' },
  { name: 'THE BARN', from: 600, to: 1400, tint: 'barn' },
  { name: 'THE KITCHEN', from: 1400, to: ESCAPE_DISTANCE, tint: 'kitchen' },
];

/** Obstacle kinds. jump: clear it in the air. slide: duck under it. */
export const OBSTACLE = {
  fence: { w: 46, h: 74, kind: 'jump', points: 5 },
  bale: { w: 78, h: 62, kind: 'jump', points: 5 },
  pumpkin: { w: 52, h: 52, kind: 'jump', points: 5, rolls: true },
  branch: { w: 90, h: 34, kind: 'slide', points: 5, hangBottom: 50 },
  puddle: { w: 110, h: 14, kind: 'jump', points: 5, slows: true },
  oven: { w: 92, h: 96, kind: 'jump', points: 10 },
  knife: { w: 26, h: 64, kind: 'jump', points: 10, falls: true },
};

export const CORN = {
  size: 26,
  points: 10,
  goldenPoints: 50,
  goldenChance: 0.14,
  featherChance: 0.1,
};

export const SPAWN = {
  /** Minimum gap, in pixels, between obstacle groups at the current speed:
   * wide enough to land from a jump and react to the next obstacle. */
  minGapPx: 520,
  /** Minimum gap, in pixels, between the two obstacles of one group. */
  groupGapPx: 420,
  cornArcEvery: 2.6,
};

/** How many obstacles, pickups and particles can exist at once; pools allocated at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  text: '#fff8ec',
  muted: '#e8d9bd',
  dark: '#2a1a0e',
  panel: 'rgba(42, 26, 14, 0.72)',
  gold: '#f2c94c',
  red: '#e5534b',
  green: '#7fb069',
  skyFarm: ['#ffb347', '#ff8c42', '#e56b6f'],
  skyBarn: ['#8a5a2e', '#6b4423', '#4a2c17'],
  skyKitchen: ['#f7ead1', '#f2d5a0', '#e8b96f'],
  groundFarm: '#7a5230',
  groundBarn: '#5d4126',
  groundKitchen: '#b98a5a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Comic Sans MS", "Segoe UI", sans-serif';
