// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and game over (caught or escaped).
//
// ?seed=N fixes the spawn pattern. ?shot=title|farm|kitchen|escaped (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  EVENT_DASH, EVENT_GOLDEN, EVENT_HIT, EVENT_KNIFE, EVENT_OVER, EVENT_PICKUP,
  EVENT_SHIELD, EVENT_STAGE, EVENT_WIN, createWorld,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_DASH, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE,
  ACTION_RESTART, createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = 0;
  let muted = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.gobble();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Three lives. Run for the forest.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = Math.floor(world.state.score);
    if (score > best) best = score;
    announce(world.state.over === 'escaped'
      ? `Escaped! Score ${score}. Best ${best}.`
      : `Caught. Score ${score}. Best ${best}.`);
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    // Space / click (jump) also starts the game from the title and end
    // screens, as those screens promise.
    if ((actions & (ACTION_CONFIRM | ACTION_JUMP)) && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function playSounds(events) {
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_GOLDEN) audio.golden();
    else if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_SHIELD) audio.feather();
    if (events & EVENT_STAGE) audio.stage();
    if (events & EVENT_KNIFE) audio.knife();
    if (events & EVENT_DASH) audio.dash();
    if (events & EVENT_WIN) audio.win();
    else if (events & EVENT_OVER) audio.lose();
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      // Attract mode: the farm scrolls by and the turkey runs in place.
      world.state.time += STEP;
      world.state.scrollX += 220 * STEP;
      world.state.turkey.runPhase += STEP * 9;
      return;
    }
    if (actions & ACTION_JUMP) {
      const t = world.state.turkey;
      if (t.onGround || t.jumps < 2) audio.jump();
    }
    const events = world.step(STEP, actions, false);
    playSounds(events);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) {
      announce(world.state.lives === 1 ? 'Hit. One life left — and the farmer is close!' : `Hit. ${world.state.lives} lives left.`);
    } else if (events & EVENT_STAGE) {
      announce(`Now entering ${world.state.bannerText}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & (ACTION_CONFIRM | ACTION_MUTE)) audio.unlock();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(actions);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, muted);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
