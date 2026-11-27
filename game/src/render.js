// Turkey Run: everything the player sees, drawn on one canvas with plain
// shapes — no image files, so the game stays a handful of static files.

import { GROUND_Y, PALETTE, VIEW } from './config.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexLerp(h1, h2, t) {
  const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const a = p(h1); const b = p(h2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

// The sky deepens from golden morning to violet dusk as the run goes on.
export function skyColors(progress) {
  const top = hexLerp(PALETTE.skyTop[0], '#7a5a8f', progress * 0.55);
  const mid = hexLerp(PALETTE.skyMid[0], '#c65a6e', progress * 0.55);
  const bot = hexLerp(PALETTE.skyBottom[0], '#f2a35e', progress * 0.4);
  return { top, mid, bot };
}

export function drawSky(ctx, world, progress) {
  const { top, mid, bot } = skyColors(progress);
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

  // Low autumn sun, sinking as the turkey runs.
  const sunX = 780 - progress * 260;
  const sunY = 92 + progress * 90;
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 244, 224, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 280 + world.time * 0.008) % 1150) - 90;
    const cy = 56 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBarn(ctx, x, y, s) {
  ctx.fillStyle = PALETTE.barn;
  ctx.fillRect(x, y, 120 * s, 78 * s);
  ctx.fillStyle = PALETTE.barnRoof;
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y);
  ctx.lineTo(x + 60 * s, y - 42 * s);
  ctx.lineTo(x + 128 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff2d8';
  ctx.lineWidth = 3 * s;
  ctx.strokeRect(x + 42 * s, y + 30 * s, 36 * s, 48 * s);
  ctx.beginPath();
  ctx.moveTo(x + 42 * s, y + 30 * s);
  ctx.lineTo(x + 78 * s, y + 78 * s);
  ctx.moveTo(x + 78 * s, y + 30 * s);
  ctx.lineTo(x + 42 * s, y + 78 * s);
  ctx.stroke();
  ctx.fillStyle = '#fff2d8';
  ctx.fillRect(x + 14 * s, y + 16 * s, 18 * s, 18 * s);
  ctx.fillRect(x + 88 * s, y + 16 * s, 18 * s, 18 * s);
}

function drawTree(ctx, x, y, s, hue) {
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - 5 * s, y, 10 * s, 34 * s);
  ctx.fillStyle = hue;
  ctx.beginPath();
  ctx.arc(x, y - 18 * s, 34 * s, 0, Math.PI * 2);
  ctx.arc(x - 24 * s, y - 2 * s, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 24 * s, y - 2 * s, 22 * s, 0, Math.PI * 2);
  ctx.fill();
}

export function drawScenery(ctx, world, progress) {
  // Far hill + barn + trees (slow parallax), near hill, fence, ground.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(240, GROUND_Y - 96, 520, GROUND_Y - 34);
  ctx.quadraticCurveTo(760, GROUND_Y + 6, 960, GROUND_Y - 52);
  ctx.lineTo(960, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  const barnX = 700 - ((world.distanceM * 14) % 1400);
  drawBarn(ctx, barnX, GROUND_Y - 118, 0.9);
  drawTree(ctx, barnX - 110, GROUND_Y - 30, 1.0, '#c96a2e');
  drawTree(ctx, barnX + 190, GROUND_Y - 30, 0.8, '#d9a441');

  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(300, GROUND_Y - 44, 640, GROUND_Y - 8);
  ctx.quadraticCurveTo(830, GROUND_Y + 4, 960, GROUND_Y - 26);
  ctx.lineTo(960, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Fence posts scrolling past.
  ctx.fillStyle = PALETTE.fence;
  const off = (world.distanceM * 14) % 90;
  for (let x = -off; x < 960; x += 90) {
    ctx.fillRect(x, GROUND_Y - 46, 8, 46);
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - 52);
    ctx.lineTo(x + 4, GROUND_Y - 58);
    ctx.lineTo(x + 8, GROUND_Y - 52);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(0, GROUND_Y - 40, 960, 6);
  ctx.fillRect(0, GROUND_Y - 24, 960, 6);

  // Dirt ground with tufts of grass.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, 960, VIEW.height - GROUND_Y);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, GROUND_Y, 960, 8);
  ctx.fillStyle = '#7a4a1e';
  const goff = (world.distanceM * 14) % 70;
  for (let x = -goff; x < 960; x += 70) {
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 52, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5d8a3c';
  for (let x = 30 - goff; x < 960; x += 140) {
    ctx.fillRect(x, GROUND_Y + 14, 3, 12);
    ctx.fillRect(x + 5, GROUND_Y + 10, 3, 16);
    ctx.fillRect(x + 10, GROUND_Y + 14, 3, 12);
  }
}

// The turkey: a plump brown bird with a fanned tail, drawn facing right.
// runPhase drives the legs; sliding squashes the body low.
export function drawTurkey(ctx, turkey, time) {
  const x = turkey.x;
  const y = turkey.y; // feet position
  const sliding = turkey.sliding;
  const legSwing = Math.sin(time * 0.028) * (turkey.onGround ? 10 : 4);
  const bob = turkey.onGround ? Math.abs(Math.sin(time * 0.028)) * -3 : 0;

  ctx.save();
  ctx.translate(x, y + bob);
  if (turkey.invulnerableUntil > time && Math.floor(time / 90) % 2 === 0) {
    ctx.globalAlpha = 0.45; // blink while invulnerable
  }

  if (sliding) {
    // Low slide: body stretched flat, tail up behind.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(8, -16, 46, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    drawTail(ctx, -34, -20, 0.8, time);
    drawHead(ctx, 48, -26, sliding);
    ctx.strokeStyle = '#e8a34c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(20, -4);
    ctx.lineTo(44, -2);
    ctx.moveTo(-6, -4);
    ctx.lineTo(18, -2);
    ctx.stroke();
  } else {
    drawTail(ctx, -30, -52, 1, time);
    // Body
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -38, 34, 30, -0.12, 0, Math.PI * 2);
    ctx.fill();
    // Belly
    ctx.fillStyle = '#a9743f';
    ctx.beginPath();
    ctx.ellipse(8, -30, 22, 18, -0.12, 0, Math.PI * 2);
    ctx.fill();
    // Wing
    ctx.fillStyle = '#6e4520';
    ctx.beginPath();
    ctx.ellipse(-2, -36, 20, 13, -0.5 + Math.sin(time * 0.028) * 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.strokeStyle = '#e8a34c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(10, -12);
    ctx.lineTo(10 - legSwing, 0);
    ctx.stroke();
    drawHead(ctx, 26, -62, false);
  }
  ctx.restore();
}

function drawTail(ctx, x, y, s, time) {
  const cols = ['#c96a2e', '#b8502e', '#d9a441', '#e07840', '#8a5a2b'];
  for (let i = 0; i < 5; i += 1) {
    const ang = -2.35 + i * 0.42 + Math.sin(time * 0.004 + i) * 0.03;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.ellipse(0, -26 * s, 11 * s, 30 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 210, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, -48 * s, 4 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHead(ctx, x, y, sliding) {
  // Neck + head + beak + wattle + bright eye.
  ctx.fillStyle = '#c98a4b';
  ctx.fillRect(x - 8, y + 2, 12, 16);
  ctx.fillStyle = '#e8b06a';
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 2);
  ctx.lineTo(x + 26, y + 3);
  ctx.lineTo(x + 10, y + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 12, 4, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20242a';
  ctx.beginPath();
  ctx.arc(x + 4, y - 4, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + 5, y - 5, 1.2, 0, Math.PI * 2);
  ctx.fill();
  if (!sliding) {
    ctx.strokeStyle = '#d43d2a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 12);
    ctx.quadraticCurveTo(x + 2, y - 18, x + 6, y - 12);
    ctx.stroke();
  }
}

// The farmer: straw hat, red plaid shirt, overalls, pitchfork — always
// running in from the left, his gap to the turkey shown by his x.
export function drawFarmer(ctx, gapPx, time, turkeyX) {
  const x = turkeyX - gapPx;
  const y = GROUND_Y;
  const swing = Math.sin(time * 0.032) * 12;
  ctx.save();
  ctx.translate(x, y);
  // Legs
  ctx.strokeStyle = '#3a5a8c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(0, -34);
  ctx.lineTo(6 - swing, 0);
  ctx.stroke();
  // Body: plaid shirt
  ctx.fillStyle = '#b03a2e';
  ctx.fillRect(-14, -72, 30, 40);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -60);
  ctx.lineTo(16, -60);
  ctx.moveTo(-14, -46);
  ctx.lineTo(16, -46);
  ctx.moveTo(-4, -72);
  ctx.lineTo(-4, -32);
  ctx.moveTo(6, -72);
  ctx.lineTo(6, -32);
  ctx.stroke();
  // Overalls straps
  ctx.strokeStyle = '#3a5a8c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-8, -72);
  ctx.lineTo(-8, -58);
  ctx.moveTo(10, -72);
  ctx.lineTo(10, -58);
  ctx.stroke();
  // Head + straw hat
  ctx.fillStyle = '#e8b06a';
  ctx.beginPath();
  ctx.arc(2, -82, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(2, -90, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(2, -94, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pitchfork held high
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, -70);
  ctx.lineTo(30, -108 - Math.sin(time * 0.032) * 4);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 2;
  const px = 30; const py = -108 - Math.sin(time * 0.032) * 4;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px - 4, py - 10);
  ctx.moveTo(px, py);
  ctx.lineTo(px, py - 11);
  ctx.moveTo(px, py);
  ctx.lineTo(px + 4, py - 10);
  ctx.stroke();
  ctx.restore();

  // Shout bubble when he is close — high enough to clear a jumping turkey.
  if (gapPx < 130) {
    ctx.fillStyle = '#fff8e6';
    ctx.strokeStyle = '#7c4a21';
    ctx.lineWidth = 2;
    const bx = x + 34; const by = y - 196;
    ctx.beginPath();
    ctx.roundRect(bx, by, 118, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + 8, by + 34);
    ctx.lineTo(bx + 2, by + 46);
    ctx.lineTo(bx + 20, by + 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Come back here!', bx + 8, by + 22);
  }
}

export function drawObstacle(ctx, o, time) {
  ctx.save();
  if (o.kind === 'haybale') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y - o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b07a3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y - o.h / 2, o.w / 2 - 8, o.h / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(o.x + 8, o.y - o.h / 2);
    ctx.lineTo(o.x + o.w - 8, o.y - o.h / 2);
    ctx.stroke();
  } else if (o.kind === 'fence') {
    ctx.fillStyle = '#7c4a21';
    ctx.fillRect(o.x, o.y - o.h, 8, o.h);
    ctx.fillRect(o.x + o.w - 8, o.y - o.h, 8, o.h);
    ctx.fillRect(o.x, o.y - o.h + 6, o.w, 7);
    ctx.fillRect(o.x, o.y - o.h + 26, o.w, 7);
    ctx.fillStyle = '#fff2d8';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FARM', o.x + o.w / 2, o.y - o.h - 6);
  } else if (o.kind === 'oven') {
    // A wood-fired oven, door glowing, chimney puffing — jump it, don't hug it.
    ctx.fillStyle = '#5d4030';
    ctx.fillRect(o.x, o.y - o.h, o.w, o.h);
    ctx.fillStyle = '#7a5540';
    ctx.fillRect(o.x + 6, o.y - o.h + 6, o.w - 12, o.h - 12);
    ctx.fillStyle = '#2b1a12';
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, o.y - 34, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, o.y - 34, 13 + Math.sin(time * 0.02 + o.wobble) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, o.y - 34, 6 + Math.sin(time * 0.03) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d4030';
    ctx.fillRect(o.x + o.w / 2 - 8, o.y - o.h - 16, 16, 18);
    ctx.fillStyle = 'rgba(200,200,200,0.5)';
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2 + Math.sin(o.wobble) * 4, o.y - o.h - 26 - ((time * 0.02 + o.wobble) % 20), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff2d8';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', o.x + o.w / 2, o.y - o.h - 34);
  } else if (o.kind === 'knife') {
    // A carving knife sailing at head height — slide under it.
    const ky = o.y - o.h / 2 + Math.sin(o.wobble) * 5;
    ctx.translate(o.x + o.w / 2, ky);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#d8dee6';
    ctx.beginPath();
    ctx.moveTo(-32, -5);
    ctx.lineTo(14, -5);
    ctx.lineTo(32, 0);
    ctx.lineTo(14, 5);
    ctx.lineTo(-32, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(-44, -6, 14, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(-28, -4, 38, 2);
    ctx.fillStyle = '#fff2d8';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLIDE!', 0, -14);
  }
  ctx.restore();
}

export function drawPickup(ctx, p, time) {
  const bobY = Math.sin(p.bob) * 4;
  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y + bobY);
  if (p.kind === 'corn') {
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 15, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a41f';
    for (let r = -1; r <= 1; r += 1) {
      ctx.beginPath();
      ctx.ellipse(r * 5, 0, 2, 13, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5d8a3c';
    ctx.beginPath();
    ctx.ellipse(-8, 10, 8, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(8, 10, 8, 4, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Golden feather: rare, worth a heart and 100 points.
    ctx.rotate(Math.sin(time * 0.003 + p.bob) * 0.3);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 16, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(-2, -8, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 1.6));
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawLeaves(ctx, leaves) {
  for (const leaf of leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.spin);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
