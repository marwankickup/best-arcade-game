// The renderer: everything the player sees, painted on one canvas. The
// playfield is a fixed 1280x720 logical area; the canvas scales to the window.
// Four screens: title, play, paused and game over. All art is drawn in code —
// no image files — so the game loads nothing over the network.

import { COMBO, FIELD, FONT, PALETTE, PLAYER } from './config.js';
import { createRandom } from './random.js';
import { KIND_TANK, KIND_WEAVER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** A core older than this blinks to warn it is about to fade. */
const CORE_LIFETIME_WARN = 6;

const TAU = Math.PI * 2;

/** A ship icon (the lives counter) and the player ship share one shape. */
function drawShip(ctx, x, y, angle, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.8, size * 0.7);
  ctx.lineTo(-size * 0.4, 0);
  ctx.lineTo(-size * 0.8, -size * 0.7);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** The renderer for one canvas: draw(state, screen, best). */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const seedRandom = createRandom(1337);
  const stars = Array.from({ length: 140 }, () => ({
    x: seedRandom.range(0, FIELD.width),
    y: seedRandom.range(0, FIELD.height),
    r: seedRandom.range(0.6, 2.2),
    twinkle: seedRandom.range(0, TAU),
    layer: seedRandom.range(0.2, 1),
  }));
  const nebulae = [
    { x: 240, y: 150, r: 260, color: PALETTE.nebulaA },
    { x: 1050, y: 560, r: 300, color: PALETTE.nebulaB },
    { x: 900, y: 110, r: 180, color: PALETTE.nebulaA },
  ];

  const drawBackground = (time) => {
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const n of nebulae) {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'rgba(7,10,24,0)');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = g;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    ctx.globalAlpha = 1;
    for (const s of stars) {
      const drift = (time * 6 * s.layer) % FIELD.width;
      const x = (s.x - drift + FIELD.width) % FIELD.width;
      const a = 0.45 + 0.4 * Math.sin(time * 2 + s.twinkle);
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const drawCores = (state) => {
    for (const c of state.cores) {
      if (!c.active) continue;
      const blink = c.age > CORE_LIFETIME_WARN ? (Math.sin(state.time * 12) > 0 ? 1 : 0.35) : 1;
      const pulse = 1 + 0.15 * Math.sin(state.time * 6 + c.x);
      ctx.globalAlpha = blink;
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 18 * pulse);
      g.addColorStop(0, '#fff7c0');
      g.addColorStop(0.4, PALETTE.core);
      g.addColorStop(1, 'rgba(255,217,59,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 18 * pulse, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff7c0';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 4, 0, TAU);
      ctx.fill();
    }
  };

  const drawDrones = (state) => {
    for (const d of state.drones) {
      if (!d.active) continue;
      const angle = Math.atan2(d.vy, d.vx);
      const flash = d.flash > 0;
      if (d.kind === KIND_TANK) {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(angle);
        ctx.beginPath();
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * TAU;
          const px = Math.cos(a) * d.radius;
          const py = Math.sin(a) * d.radius;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = flash ? '#ffffff' : PALETTE.tank;
        ctx.fill();
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#fff';
        ctx.font = `bold 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(d.hp), d.x, d.y + 0.5);
      } else if (d.kind === KIND_WEAVER) {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(d.radius, 0);
        ctx.lineTo(0, d.radius * 0.8);
        ctx.lineTo(-d.radius, 0);
        ctx.lineTo(0, -d.radius * 0.8);
        ctx.closePath();
        ctx.fillStyle = flash ? '#ffffff' : PALETTE.weaver;
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(d.radius, 0);
        ctx.lineTo(-d.radius * 0.75, d.radius * 0.8);
        ctx.lineTo(-d.radius * 0.4, 0);
        ctx.lineTo(-d.radius * 0.75, -d.radius * 0.8);
        ctx.closePath();
        ctx.fillStyle = flash ? '#ffffff' : PALETTE.chaser;
        ctx.fill();
        ctx.restore();
      }
    }
  };

  const drawBullets = (state) => {
    for (const b of state.bullets) {
      if (!b.active) continue;
      const len = Math.hypot(b.vx, b.vy) || 1;
      const tx = (b.vx / len) * 14;
      const ty = (b.vy / len) * 14;
      ctx.strokeStyle = PALETTE.bullet;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x - tx, b.y - ty);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = '#fff7c0';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.5, 0, TAU);
      ctx.fill();
    }
  };

  const drawPlayer = (state, screen) => {
    const p = state.player;
    if (screen !== SCREEN_PLAY && screen !== SCREEN_PAUSED) return;
    if (p.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) return;
    const flame = 8 + 5 * Math.sin(state.time * 40);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.beginPath();
    ctx.moveTo(-PLAYER.radius * 0.8, 5);
    ctx.lineTo(-PLAYER.radius * 0.8 - flame, 0);
    ctx.lineTo(-PLAYER.radius * 0.8, -5);
    ctx.closePath();
    ctx.fillStyle = '#ff9f43';
    ctx.fill();
    ctx.restore();
    drawShip(ctx, p.x, p.y, p.angle, PLAYER.radius, PALETTE.player);
    ctx.strokeStyle = PALETTE.playerGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 3, 0, TAU);
    ctx.globalAlpha = 0.35;
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  const drawParticles = (state) => {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const drawTexts = (state) => {
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of state.texts) {
      if (!t.active) continue;
      ctx.globalAlpha = Math.min(1, t.life / 0.4);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  };

  const drawHud = (state, best) => {
    ctx.textBaseline = 'top';
    // Score, centred at the top.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`SCORE ${String(state.score).padStart(6, '0')}`, FIELD.width / 2, 12);
    if (state.combo > 1) {
      const frac = state.comboTime / COMBO.window;
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillStyle = PALETTE.core;
      ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 48);
      ctx.fillStyle = '#3a2f10';
      ctx.fillRect(FIELD.width / 2 - 60, 72, 120, 6);
      ctx.fillStyle = PALETTE.core;
      ctx.fillRect(FIELD.width / 2 - 60, 72, 120 * frac, 6);
    }
    // Lives, top left.
    ctx.textAlign = 'left';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SHIPS', 20, 16);
    for (let i = 0; i < state.lives; i += 1) {
      drawShip(ctx, 88 + i * 30, 26, -Math.PI / 2, 11, PALETTE.player);
    }
    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 20, 14);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${best}`, FIELD.width - 20, 42);
  };

  const panel = (w, h) => {
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    ctx.fillStyle = 'rgba(10,14,28,0.82)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#2c3a5e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    return { x, y };
  };

  const drawTitle = (state, best) => {
    drawHud(state, best);
    const { x, y } = panel(640, 340);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.player;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('STAR SALVAGE', FIELD.width / 2, y + 36);
    ctx.fillStyle = PALETTE.core;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('Blast the drones. Grab every core. Chain the combo.', FIELD.width / 2, y + 118);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('WASD / arrows to fly  •  mouse to aim  •  click or Space to fire', FIELD.width / 2, y + 168);
    ctx.fillText('Cores chain your combo — grab them fast.  P pauses, M mutes.', FIELD.width / 2, y + 198);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(best > 0 ? `BEST ${best}` : 'NO SALVAGE YET — FLY, PILOT', FIELD.width / 2, y + 238);
    ctx.fillStyle = PALETTE.good;
    ctx.font = `bold 24px ${FONT}`;
    const blink = Math.sin(state.time * 4) > -0.2;
    if (blink) ctx.fillText('CLICK OR PRESS SPACE TO START', FIELD.width / 2, y + 282);
  };

  const drawPaused = () => {
    ctx.fillStyle = 'rgba(7,10,24,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 48px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 30);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('P or Space to resume', FIELD.width / 2, FIELD.height / 2 + 24);
  };

  const drawOver = (state, best) => {
    drawHud(state, best);
    const { x, y } = panel(560, 360);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, y + 34);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`FINAL SCORE  ${state.score}`, FIELD.width / 2, y + 116);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Wave ${state.wave}  •  ${state.kills} drones destroyed`, FIELD.width / 2, y + 164);
    ctx.fillStyle = state.score >= best && state.score > 0 ? PALETTE.good : PALETTE.muted;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(state.score >= best && state.score > 0 ? 'NEW BEST!' : `BEST  ${best}`, FIELD.width / 2, y + 204);
    ctx.fillStyle = PALETTE.good;
    ctx.font = `bold 22px ${FONT}`;
    const blink = Math.sin(state.time * 4) > -0.2;
    if (blink) ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', FIELD.width / 2, y + 258);
  };

  /** Paint one frame: the world, the HUD and the current screen's overlay. */
  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 22;
      const ox = Math.sin(state.time * 91) * mag;
      const oy = Math.cos(state.time * 113) * mag;
      ctx.translate(ox, oy);
    }
    drawBackground(state.time);
    drawCores(state);
    drawDrones(state);
    drawBullets(state);
    drawPlayer(state, screen);
    drawParticles(state);
    drawTexts(state);
    ctx.restore();
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PLAY) drawHud(state, best);
    else if (screen === SCREEN_PAUSED) {
      drawHud(state, best);
      drawPaused();
    } else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
