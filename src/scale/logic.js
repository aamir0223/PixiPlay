// Balance Scale rules. No phone code here, so it can be tested with plain Node.
//
// A scale has two pans. The player puts weights from the tray on either pan
// until both pans weigh the same, then presses Check. Each level asks for at
// least `need` of the tray weights. Some levels start with locked weights
// already on a pan. Levels are made by rule, so every one can be solved.
//
// A round is { level, placed, tries }: `placed` maps a tray number to 'L' or
// 'R'; `tries` counts wrong checks.
import { makeRandom, seedFromKey } from '../logic.js';

export function levelSettings(n) {
  return {
    biggest: n <= 6 ? 5 : n <= 14 ? 7 : 9, // biggest tray weight
    need: n === 1 ? 3 : n <= 3 ? 4 : n <= 5 ? 3 : n <= 11 ? 4 : 5,
    locked: n <= 2 ? 0 : n <= 9 ? 1 : 2,
  };
}

const shuffled = (list, rand) => {
  const out = [...list];
  for (let k = out.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [out[k], out[j]] = [out[j], out[k]];
  }
  return out;
};
const sum = list => list.reduce((a, b) => a + b, 0);

// Every way to balance with at least `need` tray weights, the smallest first.
export function solutions(tray, locked, need) {
  const found = [];
  for (let code = 0; code < 3 ** tray.length; code++) {
    const placed = {};
    let rest = code;
    for (let i = 0; i < tray.length; i++, rest = Math.floor(rest / 3))
      if (rest % 3) placed[i] = rest % 3 === 1 ? 'L' : 'R';
    const t = totals({ tray, locked }, placed);
    if (Object.keys(placed).length >= need && t.left === t.right && t.left > 0)
      found.push(placed);
  }
  return found.sort((a, b) => Object.keys(a).length - Object.keys(b).length);
}

// How much each pan weighs: { left, right }.
export function totals(puzzle, placed) {
  const side = s =>
    sum(puzzle.locked[s] || []) +
    sum(
      Object.keys(placed)
        .filter(i => placed[i] === s)
        .map(i => puzzle.tray[i]),
    );
  return { left: side('L'), right: side('R') };
}

const cache = new Map();

// Level n as { tray: [weights], locked: { L, R }, need, solution }.
export function makeLevel(n) {
  if (cache.has(n)) return cache.get(n);
  const { biggest, need, locked: count } = levelSettings(n);
  const rand = makeRandom(seedFromKey(`scale-${n}`));
  const numbers = Array.from({ length: biggest }, (_, i) => i + 1);
  for (let attempt = 0; attempt < 500; attempt++) {
    const tray = shuffled(numbers, rand)
      .slice(0, 5)
      .sort((a, b) => a - b);
    const locked = { L: [], R: [] };
    const first = rand() < 0.5 ? 'L' : 'R';
    const sides = [first, first === 'L' ? 'R' : 'L'];
    for (let k = 0; k < count; k++)
      locked[sides[k]].push(1 + Math.floor(rand() * biggest));
    // Two locked weights that already match would be nothing to solve.
    if (count && sum(locked.L) === sum(locked.R)) continue;
    const [solution] = solutions(tray, locked, need);
    if (!solution) continue;
    const level = { tray, locked, need, solution };
    cache.set(n, level);
    return level;
  }
  throw new Error(`Scale level ${n} could not be made`);
}

export const newRound = n => ({ level: n, placed: {}, tries: 0 });

// Puts tray weight `i` on pan `side`, or back in the tray when `side` is null.
export function move(puzzle, round, i, side) {
  if (!(i >= 0 && i < puzzle.tray.length)) return round;
  const placed = { ...round.placed };
  if (side === 'L' || side === 'R') placed[i] = side;
  else delete placed[i];
  return { ...round, placed };
}

// What the Check button finds: 'balanced', 'more' (level pans, but not enough
// weights used) or 'uneven'.
export function judge(puzzle, placed) {
  const { left, right } = totals(puzzle, placed);
  if (left !== right || left === 0) return 'uneven';
  return Object.keys(placed).length >= puzzle.need ? 'balanced' : 'more';
}

// A hint moves one weight to where it is in the known solution. Returns null
// when every weight is already there.
export function hint(puzzle, round) {
  for (let i = 0; i < puzzle.tray.length; i++) {
    const side = puzzle.solution[i] ?? null;
    if ((round.placed[i] ?? null) !== side) return move(puzzle, round, i, side);
  }
  return null;
}

// Stars by wrong checks: none or one → 3, up to four → 2, more → 1.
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
  const { tray } = makeLevel(level);
  return Object.entries(placed).every(
    ([i, side]) =>
      /^\d+$/.test(i) &&
      Number(i) < tray.length &&
      (side === 'L' || side === 'R'),
  );
}
