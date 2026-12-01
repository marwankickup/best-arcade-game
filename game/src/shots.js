// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot, so the frame is what a short game really looks like and the
// same seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** The nearest drone to the ship, or null when the field is empty. */
function nearestDrone(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const d of state.drones) {
    if (!d.active) continue;
    const dx = d.x - p.x;
    const dy = d.y - p.y;
    const dist = dx * dx + dy * dy;
    if (dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  return best;
}

/** The nearest core to the ship, or null when none is on the field. */
function nearestCore(state) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const c of state.cores) {
    if (!c.active) continue;
    const dx = c.x - p.x;
    const dy = c.y - p.y;
    const dist = dx * dx + dy * dy;
    if (dist < bestD) {
      bestD = dist;
      best = c;
    }
  }
  return best;
}

/**
 * The play scene's pilot: run from the nearest drone when one is close, chase
 * the nearest core otherwise, and always shoot at the nearest drone.
 */
function autopilotPlay(state) {
  const p = state.player;
  const drone = nearestDrone(state);
  let move = { x: 0, y: 0 };
  if (drone !== null) {
    const dx = p.x - drone.x;
    const dy = p.y - drone.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 200) {
      move = { x: dx / dist, y: dy / dist };
    }
  }
  if (move.x === 0 && move.y === 0) {
    const core = nearestCore(state);
    const target = core === null ? { x: FIELD.width / 2, y: FIELD.height / 2 } : core;
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > 12) move = { x: dx / dist, y: dy / dist };
  }
  const aim = drone === null ? { x: p.x, y: p.y - 100 } : { x: drone.x, y: drone.y };
  return { move, aim, firing: drone !== null };
}

/** The end scene's pilot: it chases cores and shoots in short bursts, but never
 *  dodges, so the drones still catch it — it just scores something first. */
function autopilotEnd(state) {
  const p = state.player;
  const core = nearestCore(state);
  const target = core === null ? { x: FIELD.width / 2, y: FIELD.height / 2 } : core;
  const dx = target.x - p.x;
  const dy = target.y - p.y;
  const dist = Math.hypot(dx, dy) || 1;
  const move = dist > 12 ? { x: dx / dist, y: dy / dist } : { x: 0, y: 0 };
  const drone = nearestDrone(state);
  const aim = drone === null ? { x: p.x, y: p.y - 100 } : { x: drone.x, y: drone.y };
  const burst = Math.floor(state.time * 2) % 3 === 0;
  return { move, aim, firing: drone !== null && burst };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0, y: 0 }, { x: 640, y: 360 }, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const pilot = name === 'end' ? autopilotEnd : autopilotPlay;
  if (name === 'play') {
    // The play scene is the frame that shows the game at its busiest: run
    // the whole scene once, remember the step with the most on the field
    // (drones, cores and bullets), then play it again to exactly that step.
    // The autopilot clears waves fast, so a fixed time can land in a lull.
    const actionOf = (state) => {
      const count = (list) => list.reduce((n, i) => n + (i.active ? 1 : 0), 0);
      return 2 * count(state.drones) + count(state.cores) + count(state.bullets);
    };
    let bestStep = 0;
    let bestAction = -1;
    for (let index = 0; index < limit / STEP; index += 1) {
      const { move, aim, firing } = pilot(world.state);
      if (world.step(STEP, move, aim, firing, false) & EVENT_OVER) break;
      const action = actionOf(world.state);
      if (action >= bestAction) {
        bestAction = action;
        bestStep = index + 1;
      }
    }
    world.reseed();
    world.reset();
    for (let index = 0; index < bestStep; index += 1) {
      const { move, aim, firing } = pilot(world.state);
      if (world.step(STEP, move, aim, firing, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  for (let index = 0; index < limit / STEP; index += 1) {
    const { move, aim, firing } = pilot(world.state);
    if (world.step(STEP, move, aim, firing, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
