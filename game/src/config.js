// Turkey Run — tuning, stages and the autumn palette. One place for every number the
// world, the art and the screenshots agree on, so a balance change lands everywhere.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 452;
export const GOAL_DISTANCE = 1000; // metres to the forest gate: reach it and the turkey escapes
export const PX_PER_M = 48; // world scroll: how many screen pixels one metre of running is

export const TURKEY = {
  x: 190,
  width: 54,
  height: 62,
  jumpVelocity: -1080,
  gravity: 2500,
  slideSeconds: 0.5,
  dashSeconds: 0.55,
  dashCooldownSeconds: 2.2,
};

export const FARMER = {
  width: 62,
  height: 96,
  startGap: 330, // pixels behind the turkey when a run begins
  caughtGap: 46, // gap at or below this means the farmer has the turkey
  hideResetGap: 300, // gap after a successful hide, while the farmer searches
};

// Cruise speed in px/s at each stage, and how fast the farmer runs after the turkey.
// Stage 3's farmer is a touch faster than cruising, so the kitchen demands dashes and hides.
export const STAGES = [
  {
    name: 'THE FARMYARD',
    from: 0,
    to: 300,
    cruise: 340,
    farmer: 326,
    skyTop: '#f7b733',
    skyBottom: '#fbe3a1',
    ground: '#b97a3c',
    groundDark: '#9a5f2a',
    spawnEvery: [300, 560],
    knifeEverySeconds: 0,
  },
  {
    name: 'THE BARN',
    from: 300,
    to: 600,
    cruise: 365,
    farmer: 352,
    skyTop: '#ef8f3c',
    skyBottom: '#f6c98a',
    ground: '#a86a34',
    groundDark: '#87521f',
    spawnEvery: [260, 480],
    knifeEverySeconds: 0,
  },
  {
    name: 'THE KITCHEN',
    from: 600,
    to: 1000,
    cruise: 385,
    farmer: 392,
    skyTop: '#c65a2e',
    skyBottom: '#e89a5f',
    ground: '#7c4a26',
    groundDark: '#5f3618',
    spawnEvery: [280, 500],
    knifeEverySeconds: 3.6,
  },
];

export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6b421e',
  turkeyLight: '#b07a3e',
  featherFan: ['#c96a1e', '#e8a13a', '#a03d16', '#7d5a1e', '#d97b2b'],
  wattle: '#c22e2e',
  beak: '#e8a13a',
  farmerShirt: '#4a7a3f',
  farmerOveralls: '#3a5a8a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b64a',
  hay: '#e0b64f',
  hayDark: '#b98f2e',
  pumpkin: '#e8722a',
  oven: '#5a5a66',
  ovenHot: '#ff7a1e',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#4a2e1e',
  corn: '#f2c531',
  hudBg: 'rgba(40, 20, 8, 0.72)',
  hudText: '#fff3d6',
  danger: '#ff4d2e',
  safe: '#7ec850',
};

export const SCORE = {
  perMetre: 10,
  corn: 50,
  goldenCorn: 150,
  escapeLifeBonus: 500,
};

export const LIVES_START = 3;
export const BEST_KEY = 'turkey-run-best';

// Kinds of things in the world: obstacles to dodge, knives that fall, corn to grab.
export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_GOLDEN_CORN = 'golden-corn';
