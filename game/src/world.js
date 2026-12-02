// Starlight Salvage — world state and update logic. Everything that
// changes while the game runs lives here; rendering only reads it.

import { VIEW, SHIP, ROCKS, SHARDS, COMET, GAMEPLAY } from './config.js';
import { makeRng, range } from './random.js';

// A fresh world. `seed` drives the starfield and every spawn so the
// staged screenshots can rebuild the exact same scene.
export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < GAMEPLAY.starCount; i++) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
      depth: 0.3 + rng() * 0.7,
    });
  }
  return {
    rng,
    seed,
    stars,
    time: 0,
    screen: 'start', // 'start' | 'play' | 'end'
    ship: {
      x: VIEW.width / 2,
      y: VIEW.height - 90,
      vx: 0,
      vy: 0,
      radius: SHIP.radius,
      tilt: 0,
      invulnerableUntil: 0,
      boostUntil: 0,
    },
    rocks: [],
    shards: [],
    comet: null, // { x, y, vx, vy, ridden } while one crosses the sky
    cometTimer: COMET.everySeconds,
    rockTimer: 0.6,
    shardTimer: 0.4,
    score: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    lives: GAMEPLAY.startLives,
    wave: 1,
    flash: 0, // red vignette timer after a hit
    message: '', // short floating notice ("COMET RIDE +50")
    messageTimer: 0,
  };
}

export function waveForScore(score) {
  return 1 + Math.floor(score / GAMEPLAY.pointsPerWave);
}

function rockInterval(wave) {
  return Math.max(
    ROCKS.minInterval,
    ROCKS.baseInterval - (wave - 1) * ROCKS.intervalStep,
  );
}

function rockFallSpeed(world) {
  const speed = ROCKS.baseFall + (world.wave - 1) * ROCKS.fallStep;
  return Math.min(ROCKS.maxFall, speed) * range(world.rng, 0.85, 1.2);
}

function spawnRock(world) {
  const radius = range(world.rng, ROCKS.minRadius, ROCKS.maxRadius);
  world.rocks.push({
    x: range(world.rng, radius, VIEW.width - radius),
    y: -radius - 8,
    vx: range(world.rng, -28, 28),
    vy: rockFallSpeed(world),
    radius,
    angle: world.rng() * Math.PI * 2,
    spin: range(world.rng, -ROCKS.spin, ROCKS.spin),
    // A lumpy silhouette: five radii the renderer joins into a rock.
    bumps: [0.82, 1.0, 0.9, 1.08, 0.86].map((b) => b * range(world.rng, 0.92, 1.06)),
  });
}

function spawnShard(world) {
  world.shards.push({
    x: range(world.rng, 30, VIEW.width - 30),
    y: -16,
    vy: SHARDS.fall * range(world.rng, 0.85, 1.25),
    swayPhase: world.rng() * Math.PI * 2,
    swaySpeed: range(world.rng, 0.8, 1.6),
    radius: SHARDS.radius,
    spin: range(world.rng, -1.2, 1.2),
    angle: 0,
  });
}

function spawnComet(world) {
  const fromLeft = world.rng() < 0.5;
  const y = range(world.rng, 70, VIEW.height * 0.45);
  world.comet = {
    x: fromLeft ? -40 : VIEW.width + 40,
    y,
    vx: (fromLeft ? 1 : -1) * COMET.speed,
    vy: range(world.rng, 18, 46) * (world.rng() < 0.5 ? 1 : -1),
    ridden: false,
  };
}

function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function addScore(world, points, label) {
  world.score += points;
  world.wave = waveForScore(world.score);
  if (label) {
    world.message = label;
    world.messageTimer = 1.4;
  }
}

// One hit: lose a life, clear the combo, brief invulnerability. The
// ship is knocked upward so the player can see exactly why they died.
export function hitShip(world) {
  const now = world.time;
  if (now < world.ship.invulnerableUntil) return false;
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.flash = 0.45;
  world.ship.invulnerableUntil = now + SHIP.invulnerableSeconds;
  world.ship.vy = -260;
  world.ship.y = Math.max(60, world.ship.y - 24);
  if (world.lives <= 0) {
    world.screen = 'end';
  }
  return true;
}

function collectShard(world, shard) {
  world.combo = Math.min(world.combo + 1, SHARDS.maxCombo);
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  world.comboTimer = SHARDS.comboWindow;
  const points = SHARDS.basePoints * world.combo;
  addScore(world, points, world.combo > 1 ? `COMBO x${world.combo}  +${points}` : '');
  return 'pickup';
}

function rideComet(world) {
  if (!world.comet || world.comet.ridden) return null;
  const ship = world.ship;
  // The tail trails behind the head: the ship earns the bonus by
  // crossing the glowing band, not by touching the head.
  const tailX = world.comet.x - Math.sign(world.comet.vx) * COMET.tailLength * 0.5;
  const tailY = world.comet.y - (world.comet.vy / Math.abs(world.comet.vx)) * COMET.tailLength * 0.5;
  if (dist(ship.x, ship.y, tailX, tailY) < COMET.tailLength * 0.5 + COMET.tailWidth) {
    world.comet.ridden = true;
    world.ship.boostUntil = world.time + SHIP.boostSeconds;
    addScore(world, COMET.bonusPoints, `COMET RIDE  +${COMET.bonusPoints}`);
    return 'comet';
  }
  return null;
}

// Advance the world by `dt` seconds. `input` is the frame's control
// state (see input.js). Returns an array of sound events: 'pickup',
// 'hit' or 'comet'.
export function updateWorld(world, input, dt) {
  const sounds = [];
  world.time += dt;
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
  if (world.messageTimer > 0) world.messageTimer = Math.max(0, world.messageTimer - dt);

  if (world.screen !== 'play') {
    // Title and game-over screens still twinkle and drift.
    for (const star of world.stars) star.twinkle += dt * 1.4;
    return sounds;
  }

  const ship = world.ship;
  const boost = world.time < ship.boostUntil ? SHIP.boostMultiplier : 1;
  const maxSpeed = SHIP.maxSpeed * boost;

  // Keyboard thrust, with a little banking tilt for feel.
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.sqrt(ax * ax + ay * ay);
    ship.vx += (ax / len) * SHIP.accel * dt;
    ship.vy += (ay / len) * SHIP.accel * dt;
  } else if (input.pointerActive) {
    // The mouse steers: glide toward the pointer, easing to a stop.
    const dx = input.pointerX - ship.x;
    const dy = input.pointerY - ship.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > 6) {
      const speed = Math.min(SHIP.mouseSteer * boost, d * 6);
      ship.vx = (dx / d) * speed;
      ship.vy = (dy / d) * speed;
    } else {
      ship.vx *= 0.8;
      ship.vy *= 0.8;
    }
  } else {
    ship.vx *= Math.pow(SHIP.drag, dt * 60);
    ship.vy *= Math.pow(SHIP.drag, dt * 60);
  }
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x = Math.max(SHIP.radius, Math.min(VIEW.width - SHIP.radius, ship.x + ship.vx * dt));
  ship.y = Math.max(SHIP.radius + 24, Math.min(VIEW.height - SHIP.radius, ship.y + ship.vy * dt));
  ship.tilt += ((ship.vx / maxSpeed) * 0.35 - ship.tilt) * Math.min(1, dt * 10);

  // Combo starves: a few seconds with no shard and the chain breaks.
  if (world.combo > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.comboTimer = 0;
    }
  }

  // Spawners, paced by the wave.
  world.rockTimer -= dt;
  if (world.rockTimer <= 0) {
    spawnRock(world);
    world.rockTimer = rockInterval(world.wave) * range(world.rng, 0.8, 1.2);
  }
  world.shardTimer -= dt;
  if (world.shardTimer <= 0) {
    spawnShard(world);
    world.shardTimer = SHARDS.baseInterval * range(world.rng, 0.8, 1.3);
  }
  world.cometTimer -= dt;
  if (world.cometTimer <= 0 && !world.comet) {
    spawnComet(world);
    world.cometTimer = COMET.everySeconds;
  }

  // Rocks fall, spin and drift; off the bottom they are gone.
  for (let i = world.rocks.length - 1; i >= 0; i--) {
    const rock = world.rocks[i];
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < -40) rock.x = -40;
    if (rock.x > VIEW.width + 40) rock.x = VIEW.width + 40;
    if (rock.y - rock.radius > VIEW.height + 20) world.rocks.splice(i, 1);
  }

  // Shards drift down with a slow sway.
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const shard = world.shards[i];
    shard.swayPhase += shard.swaySpeed * dt;
    shard.y += shard.vy * dt;
    shard.x += Math.sin(shard.swayPhase) * SHARDS.sway * dt;
    shard.angle += shard.spin * dt;
    if (shard.y - shard.radius > VIEW.height + 20) world.shards.splice(i, 1);
  }

  // The comet crosses and leaves.
  if (world.comet) {
    world.comet.x += world.comet.vx * dt;
    world.comet.y += world.comet.vy * dt;
    if (world.comet.x < -260 || world.comet.x > VIEW.width + 260) world.comet = null;
  }

  // Pickups first: a shard under the ship is worth more than a dodge.
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const shard = world.shards[i];
    if (dist(ship.x, ship.y, shard.x, shard.y) < ship.radius + shard.radius + 2) {
      world.shards.splice(i, 1);
      if (collectShard(world, shard) === 'pickup') sounds.push('pickup');
    }
  }

  // Comet ride, then rock hits.
  if (rideComet(world) === 'comet') sounds.push('comet');
  if (world.time >= ship.invulnerableUntil) {
    for (let i = world.rocks.length - 1; i >= 0; i--) {
      const rock = world.rocks[i];
      if (dist(ship.x, ship.y, rock.x, rock.y) < ship.radius * 0.8 + rock.radius * 0.85) {
        world.rocks.splice(i, 1);
        if (hitShip(world)) sounds.push('hit');
        break;
      }
    }
  }

  for (const star of world.stars) star.twinkle += dt * 1.4;
  return sounds;
}

// Start a run from the title screen, keeping the same starfield.
export function startRun(world) {
  world.screen = 'play';
  world.time = 0;
  world.score = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.bestCombo = 0;
  world.lives = GAMEPLAY.startLives;
  world.wave = 1;
  world.rocks = [];
  world.shards = [];
  world.comet = null;
  world.cometTimer = COMET.everySeconds;
  world.rockTimer = 0.6;
  world.shardTimer = 0.4;
  world.flash = 0;
  world.message = '';
  world.messageTimer = 0;
  world.ship.x = VIEW.width / 2;
  world.ship.y = VIEW.height - 90;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.tilt = 0;
  world.ship.invulnerableUntil = 0;
  world.ship.boostUntil = 0;
}
