// Starlight Salvage — deterministic staged scenes for the screenshots.
// `?shot=start|play|end&seed=1` renders a fixed tableau built from the
// seed alone: the same URL always paints the same frame, so the
// screenshots the maker took match what any browser shows.

import { VIEW, SHIP, SHARDS } from './config.js';
import { createWorld, waveForScore } from './world.js';
import { range } from './random.js';

function scatterRocks(world, count, yMin, yMax) {
  for (let i = 0; i < count; i++) {
    const radius = range(world.rng, 12, 26);
    world.rocks.push({
      x: range(world.rng, 40, VIEW.width - 40),
      y: range(world.rng, yMin, yMax),
      vx: 0,
      vy: 0,
      radius,
      angle: range(world.rng, 0, Math.PI * 2),
      spin: 0,
      bumps: [0.86, 1.0, 0.92, 1.06, 0.88],
    });
  }
}

function scatterShards(world, count, yMin, yMax) {
  for (let i = 0; i < count; i++) {
    world.shards.push({
      x: range(world.rng, 40, VIEW.width - 40),
      y: range(world.rng, yMin, yMax),
      vy: 0,
      swayPhase: range(world.rng, 0, Math.PI * 2),
      swaySpeed: 0,
      radius: SHARDS.radius,
      spin: 0,
      angle: range(world.rng, 0, Math.PI),
    });
  }
}

// Build the world for one named shot. Every placement comes from the
// seeded RNG, in a fixed order, so the layout never drifts.
export function buildShotWorld(shot, seed) {
  const world = createWorld(seed);
  if (shot === 'start') {
    world.screen = 'start';
    world.time = 2.4; // past the title's first blink, mid-twinkle
    scatterRocks(world, 3, 60, 200);
    scatterShards(world, 4, 90, 260);
    world.ship.x = VIEW.width / 2;
    world.ship.y = VIEW.height - 42; // parked at the bottom, clear of the hints
    return world;
  }
  if (shot === 'play') {
    world.screen = 'play';
    world.time = 14.5;
    world.score = 240;
    world.combo = 3;
    world.comboTimer = SHARDS.comboWindow;
    world.bestCombo = 3;
    world.lives = 2;
    world.wave = waveForScore(world.score);
    world.ship.x = VIEW.width / 2 + 60;
    world.ship.y = VIEW.height - 150;
    world.ship.vx = 90;
    world.ship.tilt = 0.12;
    scatterRocks(world, 7, 40, 320);
    scatterShards(world, 5, 60, 300);
    // A comet mid-crossing, tail sweeping left to right.
    world.comet = { x: 300, y: 120, vx: 520, vy: 26, ridden: false };
    return world;
  }
  // 'end'
  world.screen = 'end';
  world.time = 1.2;
  world.score = 480;
  world.bestCombo = 5;
  world.wave = waveForScore(world.score);
  world.lives = 0;
  scatterRocks(world, 4, 60, 240);
  scatterShards(world, 2, 80, 200);
  return world;
}
