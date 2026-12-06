// Seesaw Balance rules. No phone code here, so it can be tested with plain Node.
//
// A seesaw has spots on both sides of the middle, numbered by how far they are
// from it: −1, −2 … on the left and 1, 2 … on the right. A weight pulls its
// side down by weight × distance. The seesaw balances when the left side and
// the right side pull the same. Some weights are fixed; the player places the
// rest from the tray. Levels are made by rule, from a balanced seesaw with
// some weights taken out, so every level can be solved.
//
// A round is { level, placed, tries }: `placed` maps a spot to the number of
// the tray weight on it; `tries` counts times every weight was down but the
// seesaw was not balanced.
import { makeRandom, seedFromKey } from '../logic.js';

// Half-length of the seesaw, biggest weight, fixed weights and tray weights.
export function levelSettings(n) {
  return {
    half: n <= 2 ? 3 : n <= 5 ? 4 : n <= 9 ? 5 : 6,
    maxWeight: n <= 3 ? 4 : n <= 8 ? 6 : 9,
    fixedCount: n <= 2 ? 1 : n <= 6 ? 2 : 3,
    trayCount: Math.min(1 + Math.floor((n - 1) / 2), 5),
  };
}

const cache = new Map();

// Level n as { half, fixed: [{ spot, weight }], tray: [weights], solution }.
// `solution` maps a spot to a tray number: one way to balance it.
export function makeLevel(n) {
  if (cache.has(n)) return cache.get(n);
  const { half, maxWeight, fixedCount, trayCount } = levelSettings(n);
  const rand = makeRandom(seedFromKey(`seesaw-${n}`));
  const spots = [];
  for (let s = -half; s <= half; s++) if (s !== 0) spots.push(s);
  const weight = () => 1 + Math.floor(rand() * maxWeight);

  for (let attempt = 0; attempt < 5000; attempt++) {
    const free = [...spots];
    for (let k = free.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1));
      [free[k], free[j]] = [free[j], free[k]];
    }
    const fixed = [];
    const tray = [];
    let pull = 0; // positive: the right side is heavier
    for (let k = 0; k < fixedCount; k++) {
      const item = { spot: free.pop(), weight: weight() };
      fixed.push(item);
      pull += item.spot * item.weight;
    }
    for (let k = 0; k < trayCount - 1; k++) {
      const item = { spot: free.pop(), weight: weight() };
      tray.push(item);
      pull += item.spot * item.weight;
    }
    // The last weight has to cancel what is left over.
    const fits = [];
    for (const spot of free)
      for (let w = 1; w <= maxWeight; w++)
        if (spot * w === -pull) fits.push({ spot, weight: w });
    if (!fits.length) continue;
    tray.push(fits[Math.floor(rand() * fits.length)]);
    tray.sort((a, b) => a.weight - b.weight || a.spot - b.spot);
    const solution = {};
    tray.forEach((t, i) => (solution[t.spot] = i));
    const level = { half, fixed, tray: tray.map(t => t.weight), solution };
    cache.set(n, level);
    return level;
  }
  throw new Error(`Seesaw level ${n} could not be made`);
}

export const newRound = n => ({ level: n, placed: {}, tries: 0 });

// How hard each side pulls: { left, right }.
export function pulls(puzzle, placed) {
  let left = 0;
  let right = 0;
  const add = (spot, w) => {
    if (spot < 0) left += -spot * w;
    else right += spot * w;
  };
  puzzle.fixed.forEach(f => add(f.spot, f.weight));
  for (const [spot, i] of Object.entries(placed))
    add(Number(spot), puzzle.tray[i]);
  return { left, right };
}

export const allPlaced = (puzzle, round) =>
  Object.keys(round.placed).length === puzzle.tray.length;

export function isBalanced(puzzle, round) {
  const { left, right } = pulls(puzzle, round.placed);
  return allPlaced(puzzle, round) && left === right;
}

// Tray weights not on the seesaw yet, as tray numbers.
export function inTray(puzzle, round) {
  const used = new Set(Object.values(round.placed));
  return puzzle.tray.map((_, i) => i).filter(i => !used.has(i));
}

const isFixed = (puzzle, spot) => puzzle.fixed.some(f => f.spot === spot);

// Puts tray weight `i` on `spot` (taking it off its old spot first).
// Returns null when the spot is fixed, taken or not on the seesaw.
// Otherwise { round, wrong }: `wrong` is true when this was the last weight
// down and the seesaw is still not balanced (counted as a try).
export function place(puzzle, round, i, spot) {
  if (
    !Number.isInteger(spot) ||
    spot === 0 ||
    Math.abs(spot) > puzzle.half ||
    isFixed(puzzle, spot) ||
    round.placed[spot] !== undefined ||
    !(i >= 0 && i < puzzle.tray.length)
  )
    return null;
  const placed = {};
  for (const [s, k] of Object.entries(round.placed)) if (k !== i) placed[s] = k;
  placed[spot] = i;
  const next = { ...round, placed };
  const wrong = allPlaced(puzzle, next) && !isBalanced(puzzle, next);
  return { round: wrong ? { ...next, tries: next.tries + 1 } : next, wrong };
}

// Takes the weight off `spot`. Returns { round, weight } or null.
export function pickUp(round, spot) {
  if (round.placed[spot] === undefined) return null;
  const placed = { ...round.placed };
  const weight = placed[spot];
  delete placed[spot];
  return { round: { ...round, placed }, weight };
}

// A hint moves one weight to its place in the known solution (and takes off
// anything standing there). Returns null when everything is already there.
export function hint(puzzle, round) {
  for (const [spotText, i] of Object.entries(puzzle.solution)) {
    if (round.placed[spotText] === i) continue;
    const placed = {};
    for (const [s, k] of Object.entries(round.placed))
      if (k !== i && s !== spotText) placed[s] = k;
    placed[spotText] = i;
    return { ...round, placed };
  }
  return null;
}

// Stars by wrong tries: one or none → 3, up to four → 2, more → 1.
export const starsFor = tries => (tries <= 1 ? 3 : tries <= 4 ? 2 : 1);

// Checks a saved round, so damaged data can't crash the app.
export function validRound(round) {
  if (!round || typeof round !== 'object') return false;
  const { level, placed, tries } = round;
  if (
    !Number.isInteger(level) ||
    level < 1 ||
    !Number.isInteger(tries) ||
    tries < 0 ||
    !placed ||
    typeof placed !== 'object' ||
    Array.isArray(placed)
  )
    return false;
  const puzzle = makeLevel(level);
  const used = new Set();
  for (const [s, i] of Object.entries(placed)) {
    const spot = Number(s);
    if (
      !Number.isInteger(spot) ||
      spot === 0 ||
      Math.abs(spot) > puzzle.half ||
      isFixed(puzzle, spot) ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= puzzle.tray.length ||
      used.has(i)
    )
      return false;
    used.add(i);
  }
  return true;
}
