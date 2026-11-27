// Turkey Run — Great Thanksgiving Escape: the game loop and its states.
// Title -> playing -> caught / escaped, with restart. HUD, scoring and the
// farmer's chase live here; the world and the drawing live in their files.

import { ESCAPE_DISTANCE_M, GROUND_Y, PHYSICS, RUN, SCORING, TURKEY_X, VIEW } from './config.js';
import { isMuted, sfx, toggleMute } from './audio.js';
import { createInput } from './input.js';
import {
  burstFeathers, checkObstacleHit, collectPickups, createWorld, dustPuff,
  makeRng, updateWorld,
} from './world.js';
import {
  drawFarmer, drawLeaves, drawObstacle, drawParticles, drawPickup,
  drawScenery, drawSky, drawTurkey,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

// ?shot=title|play|action|caught|escaped renders a fixed scene for the
// screenshots: same code, same drawing, just a preset state.
const shot = new URLSearchParams(window.location.search).get('shot');

const rng = makeRng(20261127);
let world = createWorld(rng);

const turkey = {
  x: TURKEY_X,
  y: GROUND_Y,
  vy: 0,
  jumps: 0,
  onGround: true,
  sliding: false,
  slideUntil: 0,
  invulnerableUntil: 0,
};

const game = {
  state: 'title', // title | playing | paused | caught | escaped
  score: 0,
  bonus: 0,
  cornCount: 0,
  hearts: 3,
  best: 0,
  time: 0,
  startedAt: 0,
  endStats: null,
  flash: 0,
};

try {
  game.best = Number(window.localStorage.getItem('turkey-run-best') || 0) || 0;
} catch (err) {
  game.best = 0;
}

function saveBest() {
  try {
    window.localStorage.setItem('turkey-run-best', String(game.best));
  } catch (err) {
    /* storage unavailable (private mode): best score just doesn't persist */
  }
}

function resetRun() {
  world = createWorld(makeRng((Math.random() * 1e9) | 0));
  turkey.y = GROUND_Y;
  turkey.vy = 0;
  turkey.jumps = 0;
  turkey.onGround = true;
  turkey.sliding = false;
  turkey.slideUntil = 0;
  turkey.invulnerableUntil = 0;
  game.score = 0;
  game.bonus = 0;
  game.cornCount = 0;
  game.hearts = 3;
  game.state = 'playing';
  game.startedAt = game.time;
  game.endStats = null;
  game.flash = 0;
}

function startRun() {
  sfx.gobble();
  resetRun();
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  const distance = Math.floor(world.distanceM);
  if (escaped) game.score += SCORING.escapeBonus;
  game.endStats = {
    score: game.score,
    distance,
    corn: game.cornCount,
    escaped,
  };
  if (game.score > game.best) {
    game.best = game.score;
    saveBest();
  }
  if (escaped) sfx.escaped();
  else sfx.caught();
}

function doJump() {
  if (turkey.onGround) {
    turkey.vy = PHYSICS.jumpVelocity;
    turkey.onGround = false;
    turkey.jumps = 1;
    sfx.jump();
  } else if (turkey.jumps < 2) {
    // One mid-air flap: a second chance over a tall oven.
    turkey.vy = PHYSICS.doubleJumpVelocity;
    turkey.jumps = 2;
    sfx.flap();
    burstFeathers(world, turkey.x, turkey.y - 20, '#e8dcc0', 5, Math.random);
  }
}

function doSlide(now) {
  if (!turkey.onGround) return;
  turkey.sliding = true;
  turkey.slideUntil = now + PHYSICS.slideTimeMs;
}

function takeHit(obstacle) {
  const now = game.time;
  if (now < turkey.invulnerableUntil) return;
  game.hearts -= 1;
  game.flash = 220;
  world.gapPx = Math.max(0, world.gapPx - RUN.gapHitPenaltyPx);
  turkey.invulnerableUntil = now + PHYSICS.invulnerableMs;
  burstFeathers(world, turkey.x, turkey.y - 40, '#8a5a2b', 14, Math.random);
  burstFeathers(world, turkey.x, turkey.y - 40, '#c96a2e', 8, Math.random);
  obstacle.passed = true;
  sfx.hit();
  if (game.hearts <= 0 || world.gapPx <= RUN.gapCatchPx) {
    endRun(false);
  }
}

function update(dt) {
  game.time += dt;
  if (game.flash > 0) game.flash -= dt;

  // Consume every queued intent, in order.
  for (const action of input.drain()) {
    if (action === 'mute') {
      toggleMute();
      continue;
    }
    if (action === 'pause' && (game.state === 'playing' || game.state === 'paused')) {
      game.state = game.state === 'playing' ? 'paused' : 'playing';
      continue;
    }
    if (action === 'restart' && (game.state === 'caught' || game.state === 'escaped' || game.state === 'paused')) {
      startRun();
      continue;
    }
    if (game.state === 'title') {
      if (action === 'jump' || (action && action.type === 'tap')) startRun();
      continue;
    }
    if (game.state === 'caught' || game.state === 'escaped') {
      if (action === 'jump' || (action && action.type === 'tap')) {
        // Taps on the end screen restart, unless they hit the mute button.
        if (action && action.type === 'tap' && action.x > 880 && action.y < 50) continue;
        startRun();
      }
      continue;
    }
    if (game.state !== 'playing') continue;
    if (action === 'jump') doJump();
    else if (action === 'slide') doSlide(game.time);
    else if (action && action.type === 'tap') {
      // Tap high = jump, tap low = slide. The whole screen is a control.
      if (action.y < 380) doJump();
      else doSlide(game.time);
    }
  }

  if (game.state === 'title') {
    // The title scene idles: leaves drift, the turkey bobs on the spot.
    updateWorld(world, dt, rng);
    return;
  }
  if (game.state !== 'playing') return;

  // Slide is timed, but holding Down keeps it going.
  turkey.sliding = game.time < turkey.slideUntil || input.isSliding();

  // Vertical physics.
  turkey.vy += PHYSICS.gravity;
  turkey.y += turkey.vy;
  if (turkey.y >= GROUND_Y) {
    if (!turkey.onGround && turkey.vy > 6) dustPuff(world, turkey.x + 10, GROUND_Y, Math.random);
    turkey.y = GROUND_Y;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.jumps = 0;
  } else {
    turkey.onGround = false;
  }

  updateWorld(world, dt, rng);
  game.score = Math.floor(world.distanceM) * SCORING.perMetre + game.bonus;

  const hit = checkObstacleHit(world, turkey);
  if (hit) takeHit(hit);

  for (const kind of collectPickups(world, turkey)) {
    if (kind === 'corn') {
      game.bonus += SCORING.corn;
      world.gapPx = Math.min(RUN.gapStartPx + 40, world.gapPx + RUN.gapCornBonusPx);
      game.cornCount += 1;
      sfx.corn();
    } else {
      game.bonus += SCORING.feather;
      game.hearts = Math.min(3, game.hearts + 1);
      world.gapPx = Math.min(RUN.gapStartPx + 40, world.gapPx + RUN.gapFeatherBonusPx);
      sfx.feather();
      burstFeathers(world, turkey.x, turkey.y - 60, '#ffd23e', 10, Math.random);
    }
  }

  if (world.distanceM >= ESCAPE_DISTANCE_M) {
    endRun(true);
  }
}

// --- HUD and screens -------------------------------------------------------

function drawHeart(x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = filled ? '#e23b3b' : 'rgba(255,255,255,0.35)';
  ctx.strokeStyle = '#7c1d1d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -4, -7, -13, 0, -6);
  ctx.bezierCurveTo(7, -13, 12, -4, 0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHud() {
  const progress = Math.min(1, world.distanceM / ESCAPE_DISTANCE_M);
  // Top bar.
  ctx.fillStyle = 'rgba(40, 20, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${game.score}`, 16, 33);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(world.distanceM)} m`, 250, 33);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`BEST ${game.best}`, 400, 32);

  for (let i = 0; i < 3; i += 1) drawHeart(560 + i * 30, 26, i < game.hearts);

  // Progress to the woods: turkey marker vs farmer marker.
  const barX = 660; const barW = 220; const barY = 18;
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(barX, barY, barW, 10);
  ctx.fillStyle = '#5d8a3c';
  ctx.fillRect(barX, barY, barW * progress, 10);
  ctx.fillStyle = '#2e5d1e';
  ctx.beginPath();
  ctx.arc(barX + barW, barY + 5, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ed957';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WOODS', barX + barW, barY + 30);
  ctx.fillStyle = '#e8b06a';
  ctx.beginPath();
  ctx.arc(barX + barW * progress, barY + 5, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.fillText('YOU', barX + barW * progress, barY - 4);

  // Speed + mute.
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(world.speed * 0.09)} km/h`, 950, 74);
  ctx.fillText(isMuted() ? 'M: sound OFF' : 'M: sound ON', 950, 94);
  ctx.textAlign = 'left';

  if (game.state === 'paused') {
    ctx.fillStyle = 'rgba(30, 15, 5, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, 250);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press P to keep running', VIEW.width / 2, 292);
    ctx.textAlign = 'left';
  }
}

function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(46, 24, 8, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTitle() {
  panel(180, 62, 600, 380);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TURKEY RUN', 480, 140);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('The Great Thanksgiving Escape', 480, 178);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#ffcf9e';
  ctx.fillText('The farmer wants you for dinner. Run for the woods!', 480, 216);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('SPACE / CLICK — jump (twice = flap)      DOWN — slide under knives', 480, 258);
  ctx.fillText('Grab corn & golden feathers. Dodge ovens, fences & hay bales.', 480, 286);
  ctx.fillText('Reach 1,500 m to escape — don\'t let the farmer catch you!', 480, 314);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const blink = Math.floor(game.time / 450) % 2 === 0;
  if (blink) ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN  ◀', 480, 366);
  if (game.best > 0) {
    ctx.fillStyle = '#ffe9c4';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Best score so far: ${game.best}`, 480, 402);
  }
  ctx.textAlign = 'left';
}

function drawEnd(escaped) {
  const s = game.endStats || { score: 0, distance: 0, corn: 0 };
  panel(230, 96, 500, 330);
  ctx.textAlign = 'center';
  if (escaped) {
    ctx.fillStyle = '#7ed957';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('ESCAPED!', 480, 168);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = '21px system-ui, sans-serif';
    ctx.fillText('You made it to the woods. No dinner tonight!', 480, 206);
  } else {
    ctx.fillStyle = '#ff7a5c';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('CAUGHT!', 480, 168);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('The farmer got you! Better luck next year.', 480, 206);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`Score  ${s.score}      Distance  ${s.distance} m      Corn  ${s.corn}`, 480, 262);
  ctx.fillStyle = '#ffd23e';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`Best score: ${game.best}`, 480, 296);
  const blink = Math.floor(game.time / 450) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press R / SPACE or click to run again', 480, 344);
  }
  ctx.textAlign = 'left';
}

function draw() {
  const progress = Math.min(1, world.distanceM / ESCAPE_DISTANCE_M);
  drawSky(ctx, world, progress);
  drawScenery(ctx, world, progress);
  drawLeaves(ctx, world.leaves);
  for (const p of world.pickups) drawPickup(ctx, p, game.time);
  for (const o of world.obstacles) drawObstacle(ctx, o, game.time);
  drawParticles(ctx, world.particles);
  drawTurkey(ctx, turkey, game.time);
  // The farmer draws after the turkey so his shout bubble stays readable
  // when he is right on the turkey's tail feathers.
  drawFarmer(ctx, world.gapPx, game.time, TURKEY_X);

  if (game.state === 'title') drawTitle();
  else if (game.state === 'caught') drawEnd(false);
  else if (game.state === 'escaped') drawEnd(true);
  else drawHud();

  if (game.flash > 0) {
    ctx.fillStyle = `rgba(220, 40, 20, ${Math.min(0.35, game.flash / 600)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  // Footer credit, small and out of the way.
  ctx.fillStyle = 'rgba(255, 233, 196, 0.75)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Turkey Run — an original game for make.fun', 952, 530);
  ctx.textAlign = 'left';
}

// --- Screenshot presets ----------------------------------------------------
// Deterministic scenes for screenshots/: the same render code, a fixed state.
function applyShotPreset() {
  if (!shot) return;
  if (shot === 'title') {
    game.state = 'title';
    return;
  }
  if (shot === 'play' || shot === 'action') {
    game.state = 'playing';
    world.distanceM = shot === 'play' ? 320 : 880;
    world.speed = shot === 'play' ? 320 : 430;
    world.gapPx = shot === 'play' ? 250 : 78;
    game.score = Math.floor(world.distanceM) + 175;
    game.bonus = 175;
    game.cornCount = 7;
    game.hearts = shot === 'play' ? 3 : 1;
    game.best = 1240;
    // Fixed obstacles on screen so the shot reads at a glance.
    const srng = makeRng(99);
    world.obstacles = [
      { kind: 'haybale', x: 520, y: GROUND_Y, w: 62, h: 52, passed: false, wobble: 0.4 },
      { kind: 'oven', x: 780, y: GROUND_Y, w: 74, h: 108, passed: false, wobble: 1.2 },
    ];
    if (shot === 'action') {
      world.obstacles.push({ kind: 'knife', x: 430, y: GROUND_Y - 62, w: 66, h: 20, passed: false, wobble: 2.1 });
      world.obstacles.push({ kind: 'fence', x: 640, y: GROUND_Y, w: 46, h: 58, passed: false, wobble: 0.9 });
    }
    world.pickups = [
      { kind: 'corn', x: 470, y: GROUND_Y - 150, w: 30, h: 30, bob: 0.5, taken: false },
      { kind: 'corn', x: 504, y: GROUND_Y - 176, w: 30, h: 30, bob: 1.1, taken: false },
      { kind: 'feather', x: 700, y: GROUND_Y - 170, w: 34, h: 34, bob: 0.2, taken: false },
    ];
    turkey.y = shot === 'action' ? GROUND_Y - 90 : GROUND_Y;
    turkey.vy = shot === 'action' ? -4 : 0;
    turkey.onGround = shot !== 'action';
    turkey.sliding = false;
    return;
  }
  if (shot === 'caught' || shot === 'escaped') {
    game.state = shot;
    game.score = shot === 'escaped' ? 2125 : 640;
    game.best = 2125;
    game.endStats = { score: game.score, distance: shot === 'escaped' ? 1500 : 640, corn: shot === 'escaped' ? 21 : 9, escaped: shot === 'escaped' };
    world.distanceM = shot === 'escaped' ? 1500 : 640;
    world.gapPx = shot === 'escaped' ? 270 : 0;
    game.hearts = shot === 'escaped' ? 2 : 0;
    return;
  }
}

applyShotPreset();

// Expose a tiny read-only handle so automated play-tests can check state.
// world is a getter: resetRun replaces the object, the handle must follow.
window.__turkeyRun = {
  game, turkey,
  get world() { return world; },
  start: startRun,
  state() { return game.state; },
};

// --- Main loop -------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  if (shot) {
    // A screenshot scene: hold the preset still and only let the clock
    // tick (so prompts blink). The world does not advance, so the scene
    // the screenshot shows is exactly the scene that was set up.
    game.time += dt;
  } else {
    update(dt);
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
