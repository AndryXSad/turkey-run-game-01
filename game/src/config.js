// Turkey Run — Great Thanksgiving Escape: tuning constants.
// One clear job: every number the game balances on lives here, so the
// difficulty curve can be read (and tweaked) without touching the logic.

export const VIEW = { width: 960, height: 540 };

export const GROUND_Y = 452; // y of the dirt the turkey runs on
export const TURKEY_X = 210; // fixed horizontal spot of the player
export const ESCAPE_DISTANCE_M = 1500; // reach this and the turkey is free

export const PHYSICS = {
  gravity: 0.75,
  jumpVelocity: -14.5,
  doubleJumpVelocity: -12.5,
  slideTimeMs: 520,
  invulnerableMs: 1400,
};

export const RUN = {
  startSpeed: 250, // px per second
  maxSpeed: 540,
  speedPer100m: 9, // px/s added for every 100 m travelled
  gapStartPx: 270, // farmer starts this far behind the turkey
  gapCatchPx: 0, // farmer touches the turkey: caught
  gapHitPenaltyPx: 95, // how much closer the farmer gets on a hit
  gapRecoverPerSec: 10, // breathing room the turkey slowly regains
  gapCornBonusPx: 14,
  gapFeatherBonusPx: 26,
};

export const SCORING = {
  corn: 25,
  feather: 100,
  perMetre: 1,
  escapeBonus: 500,
};

export const SPAWN = {
  firstObstacleAtM: 60,
  minGapPx: 300,
  maxGapPx: 560,
  cornChance: 0.55,
  featherChance: 0.1,
  knifeMinM: 260, // flying knives only appear once the run is warmed up
  ovenMinM: 420, // ovens (the tall jump) arrive later still
};

// Warm autumn palette, sampled from a Thanksgiving farm at dusk.
export const PALETTE = {
  skyTop: ['#ffd9a0', '#ffb36b', '#ff9d5c'],
  skyMid: ['#ff9e57', '#f97b4a', '#e85d3d'],
  skyBottom: ['#ffe9c4', '#ffd2a0', '#f7c489'],
  sun: '#fff3c4',
  hillFar: '#c98a4b',
  hillNear: '#a86f35',
  ground: '#8a5a2b',
  groundTop: '#b07a3e',
  fence: '#7c4a21',
  barn: '#a63d2f',
  barnRoof: '#7e2a20',
  leaf: ['#e07840', '#d9a441', '#b8502e', '#e8b64c'],
};
