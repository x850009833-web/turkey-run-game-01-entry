// Screenshot scenes behind ?shot=title|farm|kitchen|escaped. Each one plays the
// real rules forward from a fresh world for a fixed time, steered by a simple
// autopilot (jump the next obstacle, slide under low branches, dash when the
// farmer closes in), so the frame is what a real game looks like and the same
// seed always gives the same frame. Staging mode keeps the turkey alive while
// fast-forwarding to a later stage; the final seconds play for real.

import { ESCAPE_DISTANCE, FARMER, FIELD, LIVES, STEP, TURKEY } from './config.js';
import { ACTION_DASH, ACTION_JUMP, ACTION_SLIDE } from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
const FARM_SECONDS = 18;
const KITCHEN_REACH = 1500;
const KITCHEN_SECONDS = 9;
const ESCAPE_REACH = 2180;
const MAX_STAGE_SECONDS = 300;
const MAX_END_SECONDS = 40;

/** Every threat ahead of the turkey, nearest first. */
function threatsAhead(state) {
  const list = [];
  for (const o of state.obstacles) {
    if (o.x + o.w < TURKEY.x - 30) continue;
    if (o.kind === 'puddle' && o.hit) continue;
    list.push(o);
  }
  for (const w of state.warnings) {
    if (w.x < TURKEY.x - 30) continue;
    list.push({ kind: 'knife-warning', x: w.x, w: 26 });
  }
  list.sort((a, b) => a.x - b.x);
  return list;
}

/**
 * One step of autopilot: look at every threat ahead and the farmer, and
 * answer with the same action bits the keyboard produces. One move at a
 * time: slide under a low branch when one is near, else jump the next
 * jumpable obstacle, double-jumping while falling onto another. A branch
 * close behind a fence is jumped, not slid under, so the turkey never lands
 * on it.
 */
export function autopilot(state) {
  const t = state.turkey;
  let actions = 0;
  const threats = threatsAhead(state);
  const reach = state.speed * 0.36;
  let branchNear = false;
  let jumpNow = false;
  let doubleJump = false;
  for (const threat of threats) {
    const gap = threat.x - TURKEY.x;
    if (threat.kind === 'branch') {
      if (gap < 300) branchNear = true;
      continue;
    }
    if (threat.kind === 'knife-warning') {
      // The blade lands ahead; be airborne as it sticks, then clear it.
      if (gap < 150 && t.onGround) jumpNow = true;
      continue;
    }
    if (gap < reach) {
      if (t.onGround) jumpNow = true;
      // Double-jump while still high over one obstacle to clear the next.
      else if (t.jumps < 2 && t.vy > -100 && gap < 180) doubleJump = true;
    }
  }
  if (branchNear && !jumpNow && !doubleJump) {
    actions |= ACTION_SLIDE;
  } else if (jumpNow || doubleJump) {
    actions |= ACTION_JUMP;
  }
  if (state.gap < 32 && state.dashCooldown <= 0) actions |= ACTION_DASH;
  return actions;
}

function attract(state, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    state.time += STEP;
    state.scrollX += 220 * STEP;
    state.turkey.runPhase += STEP * 9;
  }
}

/** Run the autopilot forward; stop early when `until` is true. Returns seconds run. */
function runPilot(world, seconds, staging, until) {
  let ran = 0;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world.state), staging);
    ran += STEP;
    if (until && until(world.state)) break;
    if (world.state.over) break;
  }
  return ran;
}

/** A staged scene shows the turkey at its best: full lives, a safe lead. */
function restore(state) {
  state.lives = LIVES;
  state.gap = FARMER.startGap;
  state.invulnerable = 0;
  state.flash = 0;
  state.shake = 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'farm') {
    runPilot(world, FARM_SECONDS, true);
    restore(state);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'kitchen') {
    runPilot(world, MAX_STAGE_SECONDS, true, (s) => s.distance >= KITCHEN_REACH);
    runPilot(world, KITCHEN_SECONDS, true);
    restore(state);
    return { screen: SCREEN_PLAY, best: Math.floor(state.score) };
  }
  if (name === 'escaped') {
    runPilot(world, MAX_STAGE_SECONDS, true, (s) => s.distance >= ESCAPE_REACH);
    restore(state);
    runPilot(world, MAX_END_SECONDS, false, (s) => s.over !== null);
    restore(state);
    if (state.over !== 'escaped') {
      // The pilot was caught on the last stretch: stage the win screen from
      // the real end-of-run state instead of showing a caught turkey.
      state.distance = ESCAPE_DISTANCE;
      state.stage = 2;
      state.banner = 0;
      restore(state);
      state.over = 'escaped';
      state.overReason = 'You made it to the forest — free at last!';
    }
    return { screen: SCREEN_OVER, best: Math.floor(state.score) };
  }
  attract(state, 4);
  return { screen: SCREEN_TITLE, best: 0 };
}
