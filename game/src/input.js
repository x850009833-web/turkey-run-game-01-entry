// Keyboard, mouse and touch input. The game reads actions, never raw keys:
// jump, slide, dash, confirm, pause and mute. Holding slide keeps the turkey
// low; jump and dash are edge-triggered.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_DASH = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;
export const ACTION_RESTART = 64;

const KEY_ACTIONS = {
  Space: ACTION_JUMP,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  ArrowDown: ACTION_SLIDE,
  KeyS: ACTION_SLIDE,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
  KeyJ: ACTION_DASH,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas) {
  let queued = 0;
  let slideHeld = false;
  const held = new Set();

  function press(action) {
    if (action === ACTION_SLIDE) slideHeld = true;
    else queued |= action;
  }

  function release(action) {
    if (action === ACTION_SLIDE) slideHeld = false;
  }

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.code];
    if (action === undefined) return;
    if (event.repeat) return;
    event.preventDefault();
    if (!held.has(event.code)) {
      held.add(event.code);
      press(action);
    }
  }

  function onKeyUp(event) {
    const action = KEY_ACTIONS[event.code];
    held.delete(event.code);
    if (action !== undefined) release(action);
  }

  function onPointerDown(event) {
    event.preventDefault();
    press(ACTION_JUMP);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Edge-triggered actions since the last call, plus the held slide bit. */
    takeActions() {
      const actions = queued | (slideHeld ? ACTION_SLIDE : 0);
      queued = 0;
      return actions;
    },
    /** True while the slide key or pointer is held. */
    slideHeld() {
      return slideHeld;
    },
  };
}
