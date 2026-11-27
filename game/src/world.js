// Turkey Run: the world the turkey runs through — obstacles, pickups and
// the farmer's chase. Spawning is distance-driven so the run gets harder
// the further the turkey gets from the dinner table.

import { GROUND_Y, RUN, SCORING, SPAWN } from './config.js';

// Seeded RNG (mulberry32) so screenshot states are reproducible.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OBSTACLE_DEFS = {
  haybale: { w: 62, h: 52, y: GROUND_Y, jump: true, label: 'hay bale' },
  fence: { w: 46, h: 58, y: GROUND_Y, jump: true, label: 'fence' },
  oven: { w: 74, h: 108, y: GROUND_Y, jump: true, label: 'oven' },
  knife: { w: 66, h: 20, y: GROUND_Y - 62, jump: false, label: 'carving knife' },
};

export function createWorld(rng) {
  const world = {
    obstacles: [],
    pickups: [],
    particles: [],
    leaves: [],
    distanceM: 0,
    speed: 250,
    gapPx: RUN.gapStartPx,
    nextSpawnX: 1100,
    spawnedFirst: false,
    time: 0,
  };

  for (let i = 0; i < 26; i += 1) {
    world.leaves.push({
      x: rng() * 960, y: rng() * 300, size: 5 + rng() * 7,
      drift: 12 + rng() * 22, fall: 14 + rng() * 26,
      spin: rng() * Math.PI * 2, spinSpeed: (rng() - 0.5) * 2.4,
      color: ['#e07840', '#d9a441', '#b8502e', '#e8b64c'][Math.floor(rng() * 4)],
    });
  }

  return world;
}

function pickObstacleKind(world, rng) {
  const m = world.distanceM;
  const kinds = ['haybale', 'haybale', 'fence', 'fence'];
  if (m >= SPAWN.knifeMinM) kinds.push('knife', 'knife');
  if (m >= SPAWN.ovenMinM) kinds.push('oven');
  if (m >= 700) kinds.push('oven', 'knife');
  return kinds[Math.floor(rng() * kinds.length)];
}

function spawnObstacle(world, rng) {
  const kind = pickObstacleKind(world, rng);
  const def = OBSTACLE_DEFS[kind];
  const x = world.nextSpawnX;
  world.obstacles.push({
    kind, x, y: def.y, w: def.w, h: def.h,
    passed: false, wobble: rng() * Math.PI * 2,
  });
  // A corn trail sometimes arcs over a jumpable obstacle as a hint.
  if (def.jump && rng() < SPAWN.cornChance) {
    const baseY = GROUND_Y - 150;
    for (let i = 0; i < 3; i += 1) {
      // A little arc over the obstacle: the middle cob floats highest.
      world.pickups.push({
        kind: 'corn', x: x - 30 + i * 34, y: baseY + (i === 1 ? -26 : 22),
        w: 30, h: 30, bob: rng() * Math.PI * 2, taken: false,
      });
    }
  } else if (rng() < SPAWN.featherChance) {
    world.pickups.push({
      kind: 'feather', x: x + 130, y: GROUND_Y - 170,
      w: 34, h: 34, bob: rng() * Math.PI * 2, taken: false,
    });
  }
  const gap = SPAWN.minGapPx + rng() * (SPAWN.maxGapPx - SPAWN.minGapPx);
  world.nextSpawnX = x + def.w + gap;
}

export function updateWorld(world, dt, rng) {
  world.time += dt;
  const dx = (world.speed * dt) / 1000;
  world.distanceM += dx / 14; // ~14 px on screen per metre of farm
  // The run gets faster with distance: +9 px/s per 100 m, capped at 540.
  world.speed = Math.min(250 + Math.floor(world.distanceM / 100) * 9, 540);

  if (!world.spawnedFirst && world.distanceM >= SPAWN.firstObstacleAtM) {
    world.spawnedFirst = true;
    world.nextSpawnX = 1000;
  }
  if (world.spawnedFirst) {
    // Spawn ahead: keep the next obstacle just off the right edge.
    while (world.nextSpawnX < 960 + 420) spawnObstacle(world, rng);
  }

  for (const o of world.obstacles) {
    o.x -= dx;
    o.wobble += dt * 0.004;
  }
  world.obstacles = world.obstacles.filter((o) => o.x + o.w > -80);

  for (const p of world.pickups) {
    p.x -= dx;
    p.bob += dt * 0.005;
  }
  world.pickups = world.pickups.filter((p) => !p.taken && p.x + p.w > -60);

  for (const leaf of world.leaves) {
    leaf.x -= (world.speed * 0.12 + leaf.drift) * (dt / 1000);
    leaf.y += leaf.fall * (dt / 1000);
    leaf.spin += leaf.spinSpeed * (dt / 1000);
    if (leaf.y > 540 || leaf.x < -20) {
      leaf.x = 960 + 10 + rng() * 60;
      leaf.y = -10 - rng() * 60;
    }
  }

  for (const pt of world.particles) {
    pt.x += pt.vx * (dt / 1000);
    pt.y += pt.vy * (dt / 1000);
    pt.vy += 500 * (dt / 1000);
    pt.life -= dt / 1000;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);

  // The farmer slowly gains when the turkey dawdles, and loses ground
  // when the turkey runs clean — the gap is the real health bar.
  world.gapPx = Math.min(RUN.gapStartPx + 40, world.gapPx + RUN.gapRecoverPerSec * (dt / 1000));
}

// The turkey's hitbox, shrunk a little from its drawn body so near-misses
// feel fair. turkey.y is the FEET, so the box extends UP from it.
// Sliding halves the height.
export function turkeyHitbox(turkey) {
  const sliding = turkey.sliding;
  return {
    x: turkey.x + 14,
    y: turkey.y - (sliding ? 32 : 62),
    w: 52,
    h: sliding ? 32 : 62,
  };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Returns { hit } for the first obstacle touched, or null.
export function checkObstacleHit(world, turkey) {
  const box = turkeyHitbox(turkey);
  for (const o of world.obstacles) {
    if (o.passed) continue;
    const ob = { x: o.x + 6, y: o.y - o.h, w: o.w - 12, h: o.h };
    if (rectsOverlap(box, ob)) return o;
  }
  return null;
}

export function collectPickups(world, turkey) {
  const box = turkeyHitbox(turkey);
  const got = [];
  for (const p of world.pickups) {
    if (p.taken) continue;
    const pb = { x: p.x, y: p.y - p.h / 2, w: p.w, h: p.h };
    if (rectsOverlap(box, pb)) {
      p.taken = true;
      got.push(p.kind);
    }
  }
  return got;
}

export function burstFeathers(world, x, y, color, n, rng) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      x, y,
      vx: (rng() - 0.5) * 320, vy: -60 - rng() * 200,
      life: 0.5 + rng() * 0.7, size: 4 + rng() * 6, color,
    });
  }
}

export function dustPuff(world, x, y, rng) {
  world.particles.push({
    x, y, vx: -40 - rng() * 60, vy: -20 - rng() * 30,
    life: 0.35 + rng() * 0.25, size: 5 + rng() * 5, color: '#d9b380',
  });
}

export { SCORING };
