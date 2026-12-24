// Space Dodge rules. No phone code here, so it can be tested with plain Node.
//
// Sizes and places are in screen widths: x goes from 0 (left) to 1 (right),
// y from 0 (top) to H (bottom), where H = screen height / width. The ship sits
// near the bottom and moves left and right; rocks and crystals fall from the
// top. Time is in seconds.
import { makeRandom, seedFromKey } from '../logic.js';

export const SHIP_R = 0.045; // the ship's hit circle (a little smaller than it looks)
export const SHIELDS = 3;
export const HIT_PAUSE = 1.2; // seconds the ship can't be hit again after a hit
export const CRYSTAL_R = 0.035;
export const LASER_WAIT = 2.5; // seconds the laser needs before the next shot
export const BEAM_TIME = 0.18; // seconds a shot stays on screen

// How hard level n is.
export function levelSettings(n) {
  const k = Math.min(n, 40) - 1; // stops getting harder after level 40
  return {
    seconds: Math.min(20 + k, 60), // 20, 21 … 59
    every: Math.max(0.42, 0.85 - k * 0.012), // seconds between rocks
    speed: Math.min(0.35 + k * 0.014, 0.85), // fall speed (screen widths per second)
    bigRock: Math.min(0.1 + k * 0.0012, 0.14), // largest rock radius
    drift: n >= 6 ? Math.min(0.05 + (n - 6) * 0.004, 0.15) : 0, // sideways speed of some rocks
    crystalEvery: 3.5, // seconds between crystals
  };
}

// A new game of level n on a screen H widths tall. `rand` is kept outside the
// world (it is a function), so the same level always throws the same rocks.
export function newWorld(n, H) {
  return {
    level: n,
    H,
    t: 0,
    shipX: 0.5,
    shipY: H - 0.16,
    rocks: [],
    crystals: [],
    nextRock: 0.6,
    nextCrystal: 2,
    shields: SHIELDS,
    safeUntil: 0,
    crystalsTaken: 0,
    laserReady: 0, // the time the laser can fire again
    beam: null, // the last shot: { x, y, r, until }; r is 0 for a miss
    nextId: 1,
    over: null, // 'won' or 'crashed' once the level ends
  };
}

export const makeRand = n => makeRandom(seedFromKey(`space:${n}`));

// Moves the ship to x (kept on screen).
export const moveShip = (world, x) => ({
  ...world,
  shipX: Math.min(1 - SHIP_R, Math.max(SHIP_R, x)),
});

const touches = (ax, ay, ar, bx, by, br) =>
  (ax - bx) ** 2 + (ay - by) ** 2 < (ar + br) ** 2;

// Moves the world on by dt seconds. Returns { world, events } where events
// lists what happened: 'hit', 'crystal', 'won', 'crashed'.
export function step(world, dt, rand) {
  if (world.over) return { world, events: [] };
  const s = levelSettings(world.level);
  const w = {
    ...world,
    rocks: world.rocks.slice(),
    crystals: world.crystals.slice(),
  };
  const events = [];
  w.t += dt;
  // Rocks fall a little faster as the level goes on (up to 30% faster).
  const speedUp = 1 + 0.3 * Math.min(1, w.t / s.seconds);

  // New rocks and crystals.
  w.nextRock -= dt;
  while (w.nextRock <= 0) {
    const r = 0.05 + rand() * (s.bigRock - 0.05);
    const drifting = s.drift && rand() < 0.35;
    w.rocks.push({
      id: w.nextId++,
      x: r + rand() * (1 - 2 * r),
      y: -r,
      r,
      vy: s.speed * (0.8 + rand() * 0.4),
      vx: drifting ? (rand() < 0.5 ? -1 : 1) * s.drift : 0,
      spin: rand() * 360,
    });
    w.nextRock += s.every * (0.7 + rand() * 0.6);
  }
  w.nextCrystal -= dt;
  if (w.nextCrystal <= 0) {
    w.crystals.push({
      id: w.nextId++,
      x: 0.1 + rand() * 0.8,
      y: -CRYSTAL_R,
      vy: s.speed * 0.7,
    });
    w.nextCrystal = s.crystalEvery * (0.8 + rand() * 0.4);
  }

  // Move everything; drop what fell off the bottom.
  w.rocks = w.rocks
    .map(r => {
      let x = r.x + r.vx * dt;
      let vx = r.vx;
      if (x < r.r || x > 1 - r.r) {
        vx = -vx; // bounce off the sides
        x = Math.min(1 - r.r, Math.max(r.r, x));
      }
      return { ...r, x, vx, y: r.y + r.vy * speedUp * dt };
    })
    .filter(r => r.y - r.r < w.H);
  w.crystals = w.crystals
    .map(c => ({ ...c, y: c.y + c.vy * dt }))
    .filter(c => c.y - CRYSTAL_R < w.H);

  // Crystals the ship touches are collected.
  const kept = [];
  for (const c of w.crystals) {
    if (touches(c.x, c.y, CRYSTAL_R, w.shipX, w.shipY, SHIP_R + 0.01)) {
      w.crystalsTaken++;
      events.push('crystal');
    } else kept.push(c);
  }
  w.crystals = kept;

  // A rock that touches the ship breaks a shield (then the ship is safe for a moment).
  if (w.t >= w.safeUntil) {
    const hit = w.rocks.find(r =>
      touches(r.x, r.y, r.r * 0.85, w.shipX, w.shipY, SHIP_R),
    );
    if (hit) {
      w.rocks = w.rocks.filter(r => r !== hit);
      w.shields--;
      w.safeUntil = w.t + HIT_PAUSE;
      events.push('hit');
      if (w.shields <= 0) {
        w.over = 'crashed';
        events.push('crashed');
        return { world: w, events };
      }
    }
  }

  if (w.t >= s.seconds) {
    w.over = 'won';
    events.push('won');
  }
  return { world: w, events };
}

// The rock the laser would break: the lowest one straight above the ship.
export function laserTarget(world) {
  let best = null;
  for (const r of world.rocks) {
    const above = r.y < world.shipY && r.y + r.r > 0;
    if (!above || Math.abs(r.x - world.shipX) > r.r + 0.02) continue;
    if (!best || r.y > best.y) best = r;
  }
  return best;
}

// Fires straight up. A miss still has to recharge, so aim first.
export function fireLaser(world) {
  if (world.over || world.t < world.laserReady) return { world, events: [] };
  const hit = laserTarget(world);
  return {
    world: {
      ...world,
      rocks: hit ? world.rocks.filter(r => r !== hit) : world.rocks,
      laserReady: world.t + LASER_WAIT,
      beam: {
        x: world.shipX,
        y: hit ? hit.y : 0,
        r: hit ? hit.r : 0,
        until: world.t + BEAM_TIME,
      },
    },
    events: hit ? ['laser', 'zap'] : ['laser'],
  };
}

// Stars for a finished level: one per shield left.
export const starsFor = shields => Math.max(1, Math.min(3, shields));
