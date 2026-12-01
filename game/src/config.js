// Starlight Salvage — tuning constants. One place for every number the
// designers (and the balance pass) touch, so the rest of the game reads
// as intent instead of magic numbers.

export const VIEW = {
  width: 960,
  height: 540,
};

export const SHIP = {
  radius: 14,
  accel: 1500, // px/s^2 while a direction key is held
  maxSpeed: 360, // px/s
  drag: 0.88, // velocity kept each frame when no key is held (per 60fps step)
  mouseSteer: 420, // px/s toward the pointer when the mouse is steering
  invulnerableSeconds: 2.0,
  boostMultiplier: 1.45, // comet-ride speed boost
  boostSeconds: 3.0,
};

export const ROCKS = {
  baseInterval: 1.05, // seconds between spawns at wave 1
  intervalStep: 0.09, // seconds shaved off per wave
  minInterval: 0.32,
  baseFall: 95, // px/s at wave 1
  fallStep: 16, // extra px/s per wave
  maxFall: 320,
  minRadius: 11,
  maxRadius: 26,
  spin: 1.6, // rad/s at most
};

export const SHARDS = {
  baseInterval: 0.9, // seconds between spawns
  fall: 46, // px/s, slow drift
  sway: 26, // px/s sideways sway amplitude
  radius: 10,
  basePoints: 10,
  maxCombo: 8, // combo multiplier caps at x8
  comboWindow: 4.0, // seconds without a pickup before the combo dies
};

export const COMET = {
  everySeconds: 13, // time between comet crossings
  speed: 520, // px/s across the screen
  tailLength: 210, // px of glowing tail behind the head
  tailWidth: 34, // px wide band that counts as "riding the tail"
  bonusPoints: 50,
};

export const GAMEPLAY = {
  startLives: 3,
  pointsPerWave: 150, // score needed to climb one wave
  starCount: 110, // background stars
};

export const COLORS = {
  spaceTop: '#070b1e',
  spaceBottom: '#131a3a',
  star: '#dfe8ff',
  shipHull: '#8fd8ff',
  shipTrim: '#ffd166',
  shipFlame: '#ff9f43',
  rock: '#8a8f9e',
  rockDark: '#5c6170',
  shard: '#ffd94d',
  shardGlow: '#fff3b0',
  cometHead: '#bfe9ff',
  cometTail: '#6fb7ff',
  hud: '#eaf2ff',
  hudDim: '#9fb0d8',
  danger: '#ff5d6c',
};
