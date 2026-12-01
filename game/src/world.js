// The game world: the ship, its bullets, the drones that hunt it, the cores
// they drop, and the waves that keep coming. Pure simulation — no DOM, no
// audio — so the same code runs the live game and the screenshot scenes.
// A fixed step (STEP) keeps every run deterministic for a given seed.

import {
  CHASER, COMBO, CORE, FIELD, LIVES, PLAYER, POOL, STEP, TANK, WAVE, WEAVER,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_SHOT = 1;
export const EVENT_KILL = 2;
export const EVENT_CORE = 4;
export const EVENT_HIT = 8;
export const EVENT_OVER = 16;
export const EVENT_WAVE = 32;

export const KIND_CHASER = 'chaser';
export const KIND_WEAVER = 'weaver';
export const KIND_TANK = 'tank';

/** A fresh drone pool entry, inactive until spawned. */
function makeDrone() {
  return { active: false, kind: KIND_CHASER, x: 0, y: 0, vx: 0, vy: 0, hp: 1, radius: 15, speed: 0, phase: 0, flash: 0 };
}

/** Create the world for one game, driven by the seeded random source. */
export function createWorld(random, seed = 0x9e3779b9) {
  const bullets = Array.from({ length: POOL.bullets }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0 }));
  const drones = Array.from({ length: POOL.drones }, makeDrone);
  const cores = Array.from({ length: POOL.cores }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, age: 0 }));
  const particles = Array.from({ length: POOL.particles }, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, color: '#fff', size: 2 }));
  const texts = Array.from({ length: POOL.texts }, () => ({ active: false, x: 0, y: 0, text: '', life: 0 }));

  const state = {
    score: 0,
    combo: 1,
    comboTime: 0,
    lives: LIVES,
    wave: 1,
    kills: 0,
    time: 0,
    shake: 0,
    player: { x: FIELD.width / 2, y: FIELD.height / 2, angle: -Math.PI / 2, fire: 0, invulnerable: 0, kx: 0, ky: 0 },
    bullets,
    drones,
    cores,
    particles,
    texts,
  };

  let spawnQueue = 0;
  let spawnTimer = 0;
  let breather = 0;
  let attractTimer = 0;

  const burst = (x, y, color, count, speed) => {
    for (const p of particles) {
      if (count <= 0) break;
      if (p.active) continue;
      const a = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.3, speed);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v;
      p.life = random.range(0.3, 0.7);
      p.max = p.life;
      p.color = color;
      p.size = random.range(2, 4);
      count -= 1;
    }
  };

  const popup = (x, y, text) => {
    for (const t of texts) {
      if (t.active) continue;
      t.active = true;
      t.x = x;
      // Keep the popup below the HUD band at the top of the screen.
      t.y = Math.max(y, 110);
      t.text = text;
      t.life = 0.9;
      return;
    }
  };

  const dropCore = (x, y) => {
    for (const c of cores) {
      if (c.active) continue;
      const a = random.range(0, Math.PI * 2);
      c.active = true;
      c.x = x;
      c.y = y;
      c.vx = Math.cos(a) * 40;
      c.vy = Math.sin(a) * 40;
      c.age = 0;
      return;
    }
  };

  const edgePoint = () => {
    const side = random.int(0, 3);
    const m = 30;
    if (side === 0) return { x: random.range(m, FIELD.width - m), y: m };
    if (side === 1) return { x: FIELD.width - m, y: random.range(m, FIELD.height - m) };
    if (side === 2) return { x: random.range(m, FIELD.width - m), y: FIELD.height - m };
    return { x: m, y: random.range(m, FIELD.height - m) };
  };

  const spawnDrone = () => {
    const roll = random.next();
    let kind = KIND_CHASER;
    let spec = CHASER;
    if (state.wave >= 3 && roll < 0.15) {
      kind = KIND_TANK;
      spec = TANK;
    } else if (state.wave >= 2 && roll < 0.4) {
      kind = KIND_WEAVER;
      spec = WEAVER;
    }
    for (const d of drones) {
      if (d.active) continue;
      const at = edgePoint();
      d.active = true;
      d.kind = kind;
      d.x = at.x;
      d.y = at.y;
      d.vx = 0;
      d.vy = 0;
      d.hp = spec.hp;
      d.radius = spec.radius;
      d.speed = spec.speed + spec.speedPerWave * (state.wave - 1);
      d.phase = random.range(0, Math.PI * 2);
      d.flash = 0;
      return d;
    }
    return null;
  };

  const beginWave = () => {
    spawnQueue = Math.min(WAVE.first + (state.wave - 1) * WAVE.perWave, POOL.drones);
    spawnTimer = 0.2;
    breather = 0;
  };

  const killDrone = (d) => {
    d.active = false;
    state.kills += 1;
    const spec = d.kind === KIND_TANK ? TANK : d.kind === KIND_WEAVER ? WEAVER : CHASER;
    state.score += spec.score;
    burst(d.x, d.y, spec === TANK ? '#c77dff' : spec === WEAVER ? '#ff9f43' : '#ff5a5a', spec === TANK ? 22 : 12, 220);
    popup(d.x, d.y, `+${spec.score}`);
    const drops = d.kind === KIND_TANK ? 3 : 1;
    for (let i = 0; i < drops; i += 1) dropCore(d.x, d.y);
  };

  const hitPlayer = (d) => {
    d.active = false;
    burst(d.x, d.y, '#ff4d6d', 18, 260);
    state.lives -= 1;
    state.shake = 0.35;
    state.combo = 1;
    state.comboTime = 0;
    const p = state.player;
    p.invulnerable = PLAYER.invulnerable;
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    const len = Math.hypot(dx, dy) || 1;
    p.kx = (dx / len) * PLAYER.knockback;
    p.ky = (dy / len) * PLAYER.knockback;
    if (state.lives <= 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  };

  const stepParticles = (dt) => {
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    for (const t of texts) {
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) t.active = false;
      else t.y -= 34 * dt;
    }
  };

  const stepDrones = (dt, attract) => {
    const p = state.player;
    for (const d of drones) {
      if (!d.active) continue;
      if (d.flash > 0) d.flash -= dt;
      d.phase += dt * 3;
      if (attract) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.x < -40) d.x = FIELD.width + 40;
        if (d.x > FIELD.width + 40) d.x = -40;
        if (d.y < -40) d.y = FIELD.height + 40;
        if (d.y > FIELD.height + 40) d.y = -40;
        continue;
      }
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      const len = Math.hypot(dx, dy) || 1;
      let mx = dx / len;
      let my = dy / len;
      if (d.kind === KIND_WEAVER) {
        const wobble = Math.sin(d.phase) * 0.7;
        const px = -my * wobble;
        const py = mx * wobble;
        mx += px;
        my += py;
        const m = Math.hypot(mx, my) || 1;
        mx /= m;
        my /= m;
      }
      d.vx = mx * d.speed;
      d.vy = my * d.speed;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }
  };

  const stepBullets = (dt) => {
    for (const b of bullets) {
      if (!b.active) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) b.active = false;
    }
  };

  const stepCores = (dt) => {
    for (const c of cores) {
      if (!c.active) continue;
      c.age += dt;
      if (c.age >= CORE.lifetime) {
        c.active = false;
        continue;
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= 0.98;
      c.vy *= 0.98;
      if (c.x < CORE.radius) c.x = CORE.radius;
      if (c.x > FIELD.width - CORE.radius) c.x = FIELD.width - CORE.radius;
      if (c.y < CORE.radius) c.y = CORE.radius;
      if (c.y > FIELD.height - CORE.radius) c.y = FIELD.height - CORE.radius;
    }
  };

  const collideBullets = () => {
    let events = EVENT_NONE;
    for (const b of bullets) {
      if (!b.active) continue;
      for (const d of drones) {
        if (!d.active) continue;
        const dx = b.x - d.x;
        const dy = b.y - d.y;
        const r = d.radius + 4;
        if (dx * dx + dy * dy > r * r) continue;
        b.active = false;
        d.hp -= 1;
        d.flash = 0.09;
        if (d.hp <= 0) {
          killDrone(d);
          events |= EVENT_KILL;
        }
        break;
      }
    }
    return events;
  };

  const collidePlayer = () => {
    const p = state.player;
    if (p.invulnerable > 0) return EVENT_NONE;
    for (const d of drones) {
      if (!d.active) continue;
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      const r = d.radius + PLAYER.radius - 4;
      if (dx * dx + dy * dy > r * r) continue;
      return hitPlayer(d);
    }
    return EVENT_NONE;
  };

  const collectCores = () => {
    const p = state.player;
    let events = EVENT_NONE;
    for (const c of cores) {
      if (!c.active) continue;
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const r = CORE.radius + PLAYER.radius + 6;
      if (dx * dx + dy * dy > r * r) continue;
      c.active = false;
      const points = CORE.points * state.combo;
      state.score += points;
      popup(c.x, c.y, `+${points} x${state.combo}`);
      burst(c.x, c.y, '#ffd93b', 6, 120);
      state.combo = Math.min(state.combo + 1, COMBO.max);
      state.comboTime = COMBO.window;
      events |= EVENT_CORE;
    }
    return events;
  };

  const fireBullet = (aim) => {
    for (const b of bullets) {
      if (b.active) continue;
      const p = state.player;
      const dx = aim.x - p.x;
      const dy = aim.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      b.active = true;
      b.x = p.x + (dx / len) * (PLAYER.radius + 8);
      b.y = p.y + (dy / len) * (PLAYER.radius + 8);
      b.vx = (dx / len) * PLAYER.bulletSpeed;
      b.vy = (dy / len) * PLAYER.bulletSpeed;
      p.fire = PLAYER.fireInterval;
      return true;
    }
    return false;
  };

  /** Reset the world for a new game (or a fresh attract scene). */
  function reset() {
    state.score = 0;
    state.combo = 1;
    state.comboTime = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.kills = 0;
    state.time = 0;
    state.shake = 0;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height / 2;
    state.player.angle = -Math.PI / 2;
    state.player.fire = 0;
    state.player.invulnerable = 0;
    state.player.kx = 0;
    state.player.ky = 0;
    for (const list of [bullets, drones, cores, particles, texts]) {
      for (const item of list) item.active = false;
    }
    spawnQueue = 0;
    spawnTimer = 0;
    breather = 0;
    attractTimer = 0;
    beginWave();
  }

  /**
   * Advance the world one fixed step. `move` is a unit vector, `aim` the mouse
   * position in field pixels, `firing` the trigger. With `attract` true the
   * drones only drift (the title screen's background) and nothing can be hit.
   * Returns an event bitmask (EVENT_SHOT, EVENT_KILL, EVENT_CORE, EVENT_HIT,
   * EVENT_OVER, EVENT_WAVE).
   */
  function step(dt, move, aim, firing, attract) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    const p = state.player;
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (state.comboTime > 0) {
      state.comboTime -= dt;
      if (state.comboTime <= 0) state.combo = 1;
    }
    if (p.fire > 0) p.fire -= dt;

    if (attract) {
      attractTimer += dt;
      if (attractTimer > 1.2 && drones.filter((d) => d.active).length < 6) {
        const d = spawnDrone();
        if (d !== null) {
          const a = random.range(0, Math.PI * 2);
          d.vx = Math.cos(a) * d.speed * 0.5;
          d.vy = Math.sin(a) * d.speed * 0.5;
        }
        attractTimer = 0;
      }
      stepDrones(dt, true);
      stepParticles(dt);
      return EVENT_NONE;
    }

    // The ship: move, aim, and fire.
    p.x += (move.x * PLAYER.speed + p.kx) * dt;
    p.y += (move.y * PLAYER.speed + p.ky) * dt;
    p.kx *= 0.86;
    p.ky *= 0.86;
    p.x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, p.x));
    p.y = Math.max(PLAYER.radius, Math.min(FIELD.height - PLAYER.radius, p.y));
    p.angle = Math.atan2(aim.y - p.y, aim.x - p.x);
    let events = EVENT_NONE;
    if (firing && p.fire <= 0 && fireBullet(aim)) events |= EVENT_SHOT;

    // Waves: trickle the queue in, then a breather before the next wave.
    if (breather > 0) {
      breather -= dt;
      if (breather <= 0) {
        state.wave = Math.min(state.wave + 1, WAVE.max);
        beginWave();
        events |= EVENT_WAVE;
      }
    } else if (spawnQueue > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnDrone();
        spawnQueue -= 1;
        spawnTimer = WAVE.trickle;
      }
    } else if (!drones.some((d) => d.active)) {
      const bonus = WAVE.clearBonus * state.wave;
      state.score += bonus;
      popup(p.x, p.y - 40, `WAVE ${state.wave} CLEAR +${bonus}`);
      breather = 2;
    }

    stepDrones(dt, false);
    stepBullets(dt);
    stepCores(dt);
    stepParticles(dt);
    events |= collideBullets();
    events |= collidePlayer();
    events |= collectCores();
    return events;
  }

  reset();

  return {
    state,
    reset,
    step,
    /** Start the spawn sequence over from the world's seed (replaying a scene). */
    reseed: () => random.reseed(seed),
  };
}

// Re-export the step so a test harness can advance a world without the loop.
export { STEP };
