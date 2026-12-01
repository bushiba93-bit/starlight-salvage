// Starlight Salvage — main loop and screen switching. Boots the canvas,
// runs the fixed-step update, and honours the `?shot=` staging URLs
// the screenshots were taken from.

import { VIEW } from './config.js';
import { createWorld, updateWorld, startRun } from './world.js';
import { render } from './render.js';
import { createInput, consumeActions } from './input.js';
import { createAudio } from './audio.js';
import { buildShotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '') || (Date.now() % 2147483647);

// A staged shot renders one frozen frame and stops; the live game runs.
const staged = shot === 'start' || shot === 'play' || shot === 'end';
const world = staged ? buildShotWorld(shot, seed) : createWorld(seed);

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const width = Math.floor(VIEW.width * scale);
  const height = Math.floor(VIEW.height * scale);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - width) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - height) / 2)}px`;
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  if (status) status.textContent = text;
}

function playSound(name) {
  if (name === 'pickup') audio.pickup();
  else if (name === 'hit') audio.hit();
  else if (name === 'comet') audio.comet();
}

if (staged) {
  // One deterministic frame: draw it once and never advance.
  render(ctx, world);
  announce(`Starlight Salvage, ${shot} screen.`);
} else {
  let last = performance.now();
  let announcedScreen = world.screen;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const actions = consumeActions(input);
    if (actions.mute) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (world.screen === 'start' && actions.start) {
      startRun(world);
      announce('Playing. Dodge the rocks, catch the starlight.');
    } else if (world.screen === 'end' && (actions.restart || actions.start)) {
      startRun(world);
      announce('Playing. Dodge the rocks, catch the starlight.');
    }

    const sounds = updateWorld(world, input, dt);
    for (const sound of sounds) playSound(sound);
    render(ctx, world);

    if (world.screen !== announcedScreen) {
      announcedScreen = world.screen;
      if (world.screen === 'end') {
        announce(`Game over. Final score ${world.score}. Press R to fly again.`);
      }
    }
    requestAnimationFrame(frame);
  }
  render(ctx, world);
  announce('Starlight Salvage. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}
