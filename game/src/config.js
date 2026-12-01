// Every tuning number and colour of Star Salvage in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 360,
  /** Seconds of fire between shots while the trigger is held. */
  fireInterval: 0.14,
  bulletSpeed: 640,
  invulnerable: 1.6,
  /** Seconds of thrust the engine keeps after a hit knocks the ship back. */
  knockback: 260,
};

export const LIVES = 3;

/** A drone that chases the ship head-on. */
export const CHASER = { radius: 15, speed: 95, speedPerWave: 9, hp: 1, score: 50 };
/** A drone that weaves side to side while closing in. */
export const WEAVER = { radius: 13, speed: 150, speedPerWave: 10, hp: 1, score: 75 };
/** A slow armoured drone: three hits, and it bursts into three cores. */
export const TANK = { radius: 24, speed: 55, speedPerWave: 5, hp: 3, score: 150 };

/** How a wave is built: the first wave spawns this many drones, each later wave
 *  this many more; a wave trickles its drones in over its first seconds. */
export const WAVE = { first: 5, perWave: 3, trickle: 0.55, clearBonus: 100, max: 20 };

/** A core (the glowing pickup a destroyed drone drops). */
export const CORE = {
  radius: 9,
  /** Seconds a core stays on the field before it fades out. */
  lifetime: 9,
  /** Points for one core, times the combo multiplier at the moment it is taken. */
  points: 10,
};

/** The combo: each core taken inside the window raises the multiplier by one
 *  (up to the cap); taking nothing for the window drops it back to one. */
export const COMBO = { window: 2.5, max: 8 };

/** How many bullets, drones, cores and particles can exist at once; pools are
 *  allocated once, at boot, and reused. */
export const POOL = { bullets: 48, drones: 48, cores: 64, particles: 256, texts: 24 };

export const PALETTE = {
  space: '#070a18',
  nebulaA: '#1b2a5e',
  nebulaB: '#4b1e5e',
  star: '#dfe8ff',
  player: '#39d5ff',
  playerGlow: '#9beaff',
  bullet: '#ffe066',
  chaser: '#ff5a5a',
  weaver: '#ff9f43',
  tank: '#c77dff',
  core: '#ffd93b',
  panel: '#10182e',
  text: '#eef3ff',
  muted: '#8b96b3',
  danger: '#ff4d6d',
  good: '#7dff9e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'star-salvage.best';
