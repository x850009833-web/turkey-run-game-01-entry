// The simulation: one turkey, one farmer, and everything the farm throws at
// them. Fixed 1/60 s steps, seeded spawns, no wall clock — the same seed and
// the same inputs always play the same run.

import {
  CORN, ESCAPE_DISTANCE, FARMER, FIELD, LIVES, OBSTACLE, POOL_SIZE,
  PX_PER_METRE, SPEED, SPAWN, STAGES, STEP, TURKEY,
} from './config.js';
import { ACTION_DASH, ACTION_JUMP, ACTION_SLIDE } from './input.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_WIN = 8;
export const EVENT_STAGE = 16;
export const EVENT_KNIFE = 32;
export const EVENT_DASH = 64;
export const EVENT_SHIELD = 128;
export const EVENT_GOLDEN = 256;

const KIND_CORN = 'corn';
const KIND_GOLDEN = 'golden';
const KIND_FEATHER = 'feather';

function stageIndexFor(distance) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distance >= STAGES[i].from) return i;
  }
  return 0;
}

function obstacleTable(stage) {
  if (stage === 0) return ['fence', 'bale', 'pumpkin', 'branch', 'puddle', 'corn'];
  if (stage === 1) return ['fence', 'bale', 'pumpkin', 'branch', 'puddle', 'knife', 'corn'];
  return ['oven', 'knife', 'fence', 'puddle', 'knife', 'corn', 'branch'];
}

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    corn: 0,
    lives: LIVES,
    gap: FARMER.startGap,
    speed: SPEED.base,
    slowTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerable: 0,
    shield: false,
    stage: 0,
    banner: 0,
    bannerText: STAGES[0].name,
    over: null,
    overReason: '',
    shake: 0,
    flash: 0,
    scrollX: 0,
    spawnTimer: 1.0,
    cornTimer: 1.8,
    combo: 0,
    bestCombo: 0,
    dodged: 0,
    turkey: { y: FIELD.groundY, vy: 0, jumps: 0, sliding: false, onGround: true, runPhase: 0 },
    obstacles: [],
    pickups: [],
    warnings: [],
    particles: [],
    floats: [],
  };

  function addFloat(x, y, text, colour) {
    if (state.floats.length > 12) state.floats.shift();
    state.floats.push({ x, y, text, colour, life: 1 });
  }

  function burst(x, y, colour, n, speed) {
    for (let i = 0; i < n; i += 1) {
      if (state.particles.length >= POOL_SIZE) return;
      const a = random.range(0, Math.PI * 2);
      const v = random.range(speed * 0.4, speed);
      state.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
        life: random.range(0.4, 0.8), max: 0.8, size: random.range(3, 7), colour,
      });
    }
  }

  function spawnObstacle(kind, x) {
    const def = OBSTACLE[kind];
    // A low branch hangs with its bottom above a sliding turkey's head, so
    // sliding clears it while standing runs into it.
    const bottom = def.hangBottom !== undefined ? FIELD.groundY - def.hangBottom : FIELD.groundY;
    const y = bottom - def.h;
    state.obstacles.push({
      kind, x, y, w: def.w, h: def.h, hit: false, passed: false,
      roll: def.rolls ? 0 : null, fade: 0,
    });
  }

  function spawnCornArc(x, height) {
    const n = 4;
    for (let i = 0; i < n; i += 1) {
      const golden = random.chance(CORN.goldenChance);
      state.pickups.push({
        kind: golden ? KIND_GOLDEN : KIND_CORN, x: x + i * 44,
        y: FIELD.groundY - height - Math.sin((i / (n - 1)) * Math.PI) * 70,
        taken: false, bob: random.range(0, Math.PI * 2),
      });
    }
  }

  function spawnFeather(x) {
    state.pickups.push({ kind: KIND_FEATHER, x, y: FIELD.groundY - 170, taken: false, bob: 0 });
  }

  function scheduleKnife() {
    // The blade lands ahead of the turkey, never on it: the warning gives the
    // player time, and the stuck blade is then jumped like any obstacle.
    const targetX = TURKEY.x + random.range(150, 330);
    state.warnings.push({ x: targetX, t: 0.55, max: 0.55 });
    return true;
  }

  function spawnGroup() {
    const table = obstacleTable(state.stage);
    const pick = random.pick(table);
    const x = FIELD.width + 60;
    if (pick === 'corn') {
      spawnCornArc(x, random.chance(0.5) ? 60 : 150);
      return;
    }
    if (pick === 'knife') {
      if (scheduleKnife()) return;
    }
    spawnObstacle(pick, x);
    // Sometimes a corn arc rides over the obstacle, rewarding the jump.
    if (random.chance(0.45)) spawnCornArc(x + 10, 170);
    // Sometimes a second obstacle trails it — always of the same family
    // (jumpable with jumpable, low branch with low branch), so the pair is
    // cleared with one kind of move, and spaced beyond a jump's landing.
    if (random.chance(0.3)) {
      const family = pick === 'branch' ? ['branch'] : table.filter((k) => k !== 'knife' && k !== 'corn' && k !== 'branch');
      const second = random.pick(family);
      spawnObstacle(second, x + Math.max(SPAWN.groupGapPx, state.speed * 0.8));
    }
  }

  function turkeyBox() {
    const t = state.turkey;
    const h = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    return { x: TURKEY.x - TURKEY.width / 2 + 6, y: t.y - h, w: TURKEY.width - 12, h };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function hitTurkey(reason) {
    if (state.invulnerable > 0) return 0;
    if (state.shield) {
      state.shield = false;
      state.invulnerable = 0.8;
      burst(TURKEY.x, state.turkey.y - 40, '#fff3c4', 14, 260);
      addFloat(TURKEY.x, state.turkey.y - 90, 'SHIELD!', '#fff3c4');
      return EVENT_SHIELD;
    }
    state.lives -= 1;
    state.gap = Math.max(0, state.gap - FARMER.hitCost);
    state.invulnerable = TURKEY.invulnerable;
    state.slowTimer = SPEED.hitSlowSeconds;
    state.shake = 0.35;
    state.flash = 0.3;
    state.combo = 0;
    burst(TURKEY.x, state.turkey.y - 40, '#e8a33c', 18, 320);
    burst(TURKEY.x, state.turkey.y - 50, '#ffffff', 10, 240);
    addFloat(TURKEY.x, state.turkey.y - 100, reason, '#ff9a8a');
    return EVENT_HIT;
  }

  function step(dt, actions, staging) {
    if (state.over) {
      updateParticles(dt);
      return 0;
    }
    let events = 0;
    const t = state.turkey;
    state.time += dt;

    // --- speed, distance, score -------------------------------------------
    const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
    let speed = Math.min(SPEED.max, SPEED.base + state.distance * SPEED.perMetre);
    if (state.slowTimer > 0) {
      speed *= SPEED.hitSlow;
      state.slowTimer -= dt;
    }
    if (state.dashTimer > 0) {
      speed += SPEED.dashBoost;
      state.dashTimer -= dt;
    }
    if (state.dashCooldown > 0) state.dashCooldown -= dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;
    if (state.flash > 0) state.flash -= dt;
    if (state.shake > 0) state.shake -= dt;
    state.speed = speed;
    state.distance += (speed * dt) / PX_PER_METRE;
    state.score += (speed * dt) / PX_PER_METRE;
    state.scrollX += speed * dt;

    // --- stage -------------------------------------------------------------
    const stage = stageIndexFor(state.distance);
    if (stage !== state.stage) {
      state.stage = stage;
      state.banner = 2.4;
      state.bannerText = STAGES[stage].name;
      events |= EVENT_STAGE;
    }
    if (state.banner > 0) state.banner -= dt;

    // --- farmer pursuit ----------------------------------------------------
    state.gap = Math.min(100, state.gap + FARMER.regenPerSecond * dt);

    // --- turkey vertical ---------------------------------------------------
    const sliding = (actions & ACTION_SLIDE) !== 0 && t.onGround;
    t.sliding = sliding;
    if ((actions & ACTION_JUMP) !== 0 && (t.onGround || t.jumps < TURKEY.maxJumps)) {
      t.vy = -TURKEY.jumpVelocity;
      t.jumps += 1;
      t.onGround = false;
    }
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= FIELD.groundY) {
      if (!t.onGround && t.vy > 500) burst(TURKEY.x, FIELD.groundY, '#c9a06a', 6, 140);
      t.y = FIELD.groundY;
      t.vy = 0;
      t.jumps = 0;
      t.onGround = true;
    } else {
      t.onGround = false;
    }
    t.runPhase += (speed * dt) / 26;

    // --- dash --------------------------------------------------------------
    if ((actions & ACTION_DASH) !== 0 && state.dashCooldown <= 0) {
      state.dashTimer = SPEED.dashSeconds;
      state.dashCooldown = SPEED.dashCooldown;
      state.gap = Math.min(100, state.gap + FARMER.dashGain);
      burst(TURKEY.x - 30, t.y - 20, '#ffd76a', 10, 300);
      events |= EVENT_DASH;
    }

    // --- spawning ----------------------------------------------------------
    // Groups are spaced by distance, not time, so the gap stays fair as the
    // run speeds up: at least a jump's landing plus a beat to react.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnGroup();
      const base = Math.max(0.8, SPAWN.minGapPx / state.speed);
      const interval = base * (1 - 0.15 * progress);
      state.spawnTimer = interval * random.range(0.9, 1.15);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      if (random.chance(CORN.featherChance) && !state.shield) spawnFeather(FIELD.width + 60);
      else spawnCornArc(FIELD.width + 60, random.chance(0.5) ? 60 : 150);
      state.cornTimer = SPAWN.cornArcEvery * random.range(0.8, 1.3);
    }

    // --- knife warnings ----------------------------------------------------
    for (let i = state.warnings.length - 1; i >= 0; i -= 1) {
      const w = state.warnings[i];
      w.t -= dt;
      if (w.t <= 0) {
        state.warnings.splice(i, 1);
        state.obstacles.push({
          kind: 'knife', x: w.x - OBSTACLE.knife.w / 2, y: -90, w: OBSTACLE.knife.w,
          h: OBSTACLE.knife.h, hit: false, passed: false, roll: null, fade: 0, falling: true,
        });
        events |= EVENT_KNIFE;
      }
    }

    // --- move everything left ----------------------------------------------
    const box = turkeyBox();
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const o = state.obstacles[i];
      if (o.falling) {
        o.y += 1500 * dt;
        if (o.y >= FIELD.groundY - o.h) {
          o.y = FIELD.groundY - o.h;
          o.falling = false;
          o.stuckTimer = 1.1;
        }
      } else {
        o.x -= speed * dt;
        if (o.roll !== null) o.roll += (speed * dt) / (o.w / 2);
        if (o.stuckTimer !== undefined) {
          o.stuckTimer -= dt;
          if (o.stuckTimer <= 0) o.fade = 1;
        }
      }
      if (o.fade === 1) {
        state.obstacles.splice(i, 1);
        continue;
      }
      if (o.x + o.w < -80) {
        state.obstacles.splice(i, 1);
        continue;
      }
      // Passed cleanly: points for the dodge.
      if (!o.passed && o.x + o.w < TURKEY.x - TURKEY.width / 2) {
        o.passed = true;
        const def = OBSTACLE[o.kind];
        state.score += def.points;
        state.dodged += 1;
        state.combo += 1;
        state.bestCombo = Math.max(state.bestCombo, state.combo);
      }
      // Collision.
      if (!o.hit && overlaps(box, { x: o.x + 4, y: o.y + 4, w: o.w - 8, h: o.h - 4 })) {
        if (o.kind === 'puddle') {
          if (!o.hit) {
            o.hit = true;
            state.slowTimer = Math.max(state.slowTimer, 0.5);
            state.gap = Math.max(0, state.gap - FARMER.puddleCost);
            state.combo = 0;
            addFloat(o.x + o.w / 2, FIELD.groundY - 40, 'SPLASH!', '#9fd8ff');
          }
        } else {
          o.hit = true;
          events |= hitTurkey(o.kind === 'knife' ? 'OUCH! KNIFE!' : 'BONK!');
        }
      }
    }
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const p = state.pickups[i];
      p.x -= speed * dt;
      p.bob += dt * 4;
      if (p.x < -60) {
        state.pickups.splice(i, 1);
        continue;
      }
      if (!p.taken) {
        const py = p.y + Math.sin(p.bob) * 4;
        if (overlaps(box, { x: p.x - 16, y: py - 16, w: 32, h: 32 })) {
          p.taken = true;
          state.pickups.splice(i, 1);
          state.corn += 1;
          state.combo += 1;
          state.bestCombo = Math.max(state.bestCombo, state.combo);
          if (p.kind === KIND_GOLDEN) {
            state.score += CORN.goldenPoints;
            addFloat(p.x, py - 20, `+${CORN.goldenPoints}`, '#ffd700');
            burst(p.x, py, '#ffd700', 10, 220);
            events |= EVENT_GOLDEN;
          } else if (p.kind === KIND_FEATHER) {
            state.shield = true;
            addFloat(p.x, py - 20, 'FEATHER SHIELD!', '#fff3c4');
            burst(p.x, py, '#fff3c4', 12, 240);
            events |= EVENT_PICKUP;
          } else {
            state.score += CORN.points;
            addFloat(p.x, py - 20, `+${CORN.points}`, '#f2c94c');
            events |= EVENT_PICKUP;
          }
        }
      }
    }

    // --- running dust ------------------------------------------------------
    if (t.onGround && random.chance(0.25)) {
      state.particles.push({
        x: TURKEY.x - 26, y: FIELD.groundY - 2, vx: -random.range(20, 70), vy: -random.range(20, 60),
        life: 0.4, max: 0.4, size: random.range(3, 6), colour: '#d8c49a',
      });
    }
    updateParticles(dt);
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.y -= 34 * dt;
      f.life -= dt * 0.9;
      if (f.life <= 0) state.floats.splice(i, 1);
    }

    // --- caught or escaped ---------------------------------------------------
    if (!staging) {
      if (state.lives <= 0 || state.gap <= 0) {
        state.over = 'caught';
        state.overReason = state.lives <= 0 ? 'The farmer finally got you.' : 'The farmer caught up with you.';
        events |= EVENT_OVER;
      } else if (state.distance >= ESCAPE_DISTANCE) {
        state.over = 'escaped';
        state.overReason = 'You made it to the forest — free at last!';
        events |= EVENT_WIN | EVENT_OVER;
      }
    }
    return events;
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y > FIELD.groundY + 4) state.particles.splice(i, 1);
    }
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.corn = 0;
    state.lives = LIVES;
    state.gap = FARMER.startGap;
    state.speed = SPEED.base;
    state.slowTimer = 0;
    state.dashTimer = 0;
    state.dashCooldown = 0;
    state.invulnerable = 0;
    state.shield = false;
    state.stage = 0;
    state.banner = 0;
    state.bannerText = STAGES[0].name;
    state.over = null;
    state.overReason = '';
    state.shake = 0;
    state.flash = 0;
    state.scrollX = 0;
    state.spawnTimer = 1.1;
    state.cornTimer = 1.6;
    state.combo = 0;
    state.bestCombo = 0;
    state.dodged = 0;
    state.turkey.y = FIELD.groundY;
    state.turkey.vy = 0;
    state.turkey.jumps = 0;
    state.turkey.sliding = false;
    state.turkey.onGround = true;
    state.turkey.runPhase = 0;
    state.obstacles.length = 0;
    state.pickups.length = 0;
    state.warnings.length = 0;
    state.particles.length = 0;
    state.floats.length = 0;
  }

  return { state, step, reset };
}
