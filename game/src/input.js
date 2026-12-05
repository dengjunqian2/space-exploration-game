// Keyboard and mouse state. The game loop consumes the actions pressed
// since the last frame; held keys are read directly each frame.
// Clicks on the canvas are reported as a world-space point the game
// turns into an autopilot destination, and as button presses on menus.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_DOCK = 8;
export const ACTION_LOG = 16;
export const ACTION_CONTRACTS = 32;
export const ACTION_UPGRADES = 64;
export const ACTION_HELP = 128;
export const ACTION_MUTE = 256;
export const ACTION_RESTART = 512;
export const ACTION_CANCEL = 1024;

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  Space: ACTION_SCAN,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyE: ACTION_DOCK,
  KeyL: ACTION_LOG,
  KeyC: ACTION_CONTRACTS,
  KeyU: ACTION_UPGRADES,
  KeyH: ACTION_HELP,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
  KeyQ: ACTION_CANCEL,
};

export function createInput(canvas) {
  const held = new Set();
  let pressed = 0;
  let click = null;
  let clickConsumed = true;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action !== undefined) {
      pressed |= action;
      event.preventDefault();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    clickConsumed = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    // Thrust direction from held keys, as a unit-ish vector.
    thrust() {
      let x = 0;
      let y = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
      if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
      if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    boosting() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    scanning() {
      return held.has('Space');
    },
    takeActions() {
      const actions = pressed;
      pressed = 0;
      return actions;
    },
    // The latest canvas click not yet consumed, or null.
    takeClick() {
      if (click === null || clickConsumed) return null;
      clickConsumed = true;
      return click;
    },
    clearClick() {
      clickConsumed = true;
    },
  };
}
