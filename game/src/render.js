// Starlight Salvage — canvas drawing. Every shape is drawn from code:
// no images, no fonts from the network, just the canvas and the palette
// in config.js.

import { VIEW, SHIP, ROCKS, SHARDS, COMET, COLORS, GAMEPLAY } from './config.js';

// Fill the playfield with a vertical gradient and twinkling stars.
export function drawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLORS.spaceTop);
  grad.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const star of world.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle)) * star.depth;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

// A four-point star: the shard the player collects.
function drawStarShape(ctx, x, y, radius, angle, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.38;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.beginPath();
  for (let i = 0; i < rock.bumps.length; i++) {
    const a = (i / rock.bumps.length) * Math.PI * 2;
    const r = rock.radius * rock.bumps[i];
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = COLORS.rock;
  ctx.fill();
  ctx.strokeStyle = COLORS.rockDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // A couple of darker pits so the grey reads as rock, not a blob.
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.3, -rock.radius * 0.2, rock.radius * 0.22, 0, Math.PI * 2);
  ctx.arc(rock.radius * 0.35, rock.radius * 0.3, rock.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.shadowColor = COLORS.shardGlow;
  ctx.shadowBlur = 14;
  drawStarShape(ctx, shard.x, shard.y, shard.radius + 3, shard.angle, COLORS.shardGlow);
  ctx.shadowBlur = 0;
  drawStarShape(ctx, shard.x, shard.y, shard.radius, shard.angle, COLORS.shard);
  ctx.restore();
}

function drawComet(ctx, comet) {
  const tailX = comet.x - Math.sign(comet.vx) * COMET.tailLength;
  const tailY = comet.y - (comet.vy / Math.abs(comet.vx)) * COMET.tailLength;
  const grad = ctx.createLinearGradient(comet.x, comet.y, tailX, tailY);
  grad.addColorStop(0, 'rgba(191, 233, 255, 0.9)');
  grad.addColorStop(0.35, 'rgba(111, 183, 255, 0.45)');
  grad.addColorStop(1, 'rgba(111, 183, 255, 0)');
  ctx.save();
  ctx.strokeStyle = grad;
  ctx.lineWidth = COMET.tailWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(comet.x, comet.y);
  ctx.lineTo(tailX, tailY);
  ctx.stroke();
  ctx.shadowColor = COLORS.cometHead;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.cometHead;
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, ship, time) {
  const blink = time < ship.invulnerableUntil && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.tilt);
  if (blink) ctx.globalAlpha = 0.35;
  // Engine flame, flickering.
  const flame = 12 + Math.sin(time * 34) * 4;
  ctx.fillStyle = COLORS.shipFlame;
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(0, 12 + flame);
  ctx.lineTo(6, 12);
  ctx.closePath();
  ctx.fill();
  // Hull: a little dart with swept wings.
  ctx.fillStyle = COLORS.shipHull;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 10);
  ctx.lineTo(4, 7);
  ctx.lineTo(0, 12);
  ctx.lineTo(-4, 7);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fill();
  // Cockpit and gold trim.
  ctx.fillStyle = COLORS.shipTrim;
  ctx.beginPath();
  ctx.arc(0, -5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-11, 8, 22, 2);
  ctx.restore();
}

// A small ship icon, reused for the lives counter.
function drawShipIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = COLORS.shipHull;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 5);
  ctx.lineTo(0, 3);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.textBaseline = 'top';
  // Score, centred at the top.
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 12);
  // Lives, top left, as little ships.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LIVES', 16, 14);
  for (let i = 0; i < GAMEPLAY.startLives; i++) {
    const x = 78 + i * 26;
    ctx.globalAlpha = i < world.lives ? 1 : 0.22;
    drawShipIcon(ctx, x, 26, 1);
  }
  ctx.globalAlpha = 1;
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hud;
  ctx.fillText(`WAVE ${world.wave}`, VIEW.width - 16, 12);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('WAVE', VIEW.width - 16, 36);
  // Combo, under the score while it lives.
  if (world.combo > 1) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = COLORS.shard;
    const pulse = 1 + 0.08 * Math.sin(world.time * 10);
    ctx.save();
    ctx.translate(VIEW.width / 2, 48);
    ctx.scale(pulse, pulse);
    ctx.fillText(`COMBO x${world.combo}`, 0, 0);
    ctx.restore();
  }
  // Floating notice (comet ride, big combo).
  if (world.messageTimer > 0 && world.message) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, world.messageTimer);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = COLORS.shardGlow;
    ctx.fillText(world.message, VIEW.width / 2, 96);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.shadowColor = COLORS.cometTail;
  ctx.shadowBlur = 26;
  ctx.fillText('STARLIGHT', VIEW.width / 2, 120);
  ctx.fillText('SALVAGE', VIEW.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Dodge the rocks. Catch the falling starlight.', VIEW.width / 2, 276);
  ctx.fillText('Ride a comet tail for +50 and a speed boost.', VIEW.width / 2, 306);
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = COLORS.shard;
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 372);
  }
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Move: Arrow keys / WASD / mouse      M: mute      R: restart', VIEW.width / 2, 424);
  ctx.fillText('3 lives — a rock costs one. Chain shards to raise your combo.', VIEW.width / 2, 450);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', VIEW.width / 2, 130);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score}`, VIEW.width / 2, 224);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`Wave reached: ${world.wave}    Best combo: x${world.bestCombo}`, VIEW.width / 2, 272);
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = COLORS.shard;
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW.width / 2, 330);
  }
  ctx.restore();
}

// Draw one frame of the given world onto the canvas context.
export function render(ctx, world) {
  drawBackground(ctx, world);
  if (world.comet) drawComet(ctx, world.comet);
  for (const shard of world.shards) drawShard(ctx, shard);
  for (const rock of world.rocks) drawRock(ctx, rock);
  if (world.screen === 'start') {
    // A parked ship under the title, so the cover shows the hero.
    // It sits at the very bottom, clear of the control hints above it.
    drawShip(ctx, { ...world.ship, x: VIEW.width / 2, y: VIEW.height - 42, invulnerableUntil: 0 }, world.time);
    drawTitle(ctx, world);
  } else if (world.screen === 'end') {
    drawGameOver(ctx, world);
  } else {
    drawShip(ctx, world.ship, world.time);
    drawHud(ctx, world);
  }
  // A red flash at the edges when the ship is hit.
  if (world.flash > 0) {
    ctx.save();
    ctx.globalAlpha = world.flash * 1.4;
    ctx.strokeStyle = COLORS.danger;
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }
}
