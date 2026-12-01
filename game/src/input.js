// Starlight Salvage — keyboard and mouse input. The world reads one
// plain object each frame; this module owns the listeners and the
// edge-triggered actions (start, restart, mute).

import { VIEW } from './config.js';

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
};

export function createInput(canvas) {
  const state = {
    left: false,
    right: false,
    up: false,
    down: false,
    pointerActive: false,
    pointerX: VIEW.width / 2,
    pointerY: VIEW.height - 120,
    // Edge-triggered actions, consumed by main.js each frame.
    pressedStart: false,
    pressedRestart: false,
    pressedMute: false,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) {
      state[dir] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      state.pressedStart = true;
      event.preventDefault();
    } else if (event.code === 'KeyR') {
      state.pressedRestart = true;
    } else if (event.code === 'KeyM') {
      state.pressedMute = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) state[dir] = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(event);
    state.pointerX = point.x;
    state.pointerY = point.y;
    state.pointerActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    state.pointerX = point.x;
    state.pointerY = point.y;
    state.pointerActive = true;
    state.pressedStart = true;
  });
  window.addEventListener('blur', () => {
    state.left = state.right = state.up = state.down = false;
  });

  return state;
}

// Clear the one-shot flags after main.js has read them.
export function consumeActions(state) {
  const actions = {
    start: state.pressedStart,
    restart: state.pressedRestart,
    mute: state.pressedMute,
  };
  state.pressedStart = false;
  state.pressedRestart = false;
  state.pressedMute = false;
  return actions;
}
