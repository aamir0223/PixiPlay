// Time Twin rules. No phone code here, so it can be tested with plain Node.
//
// You walk a small room one step at a time. Press "Make ghost" and the walk
// you just made is saved: from then on a ghost repeats it, step for step, and
// stands still on its last square. You start again from the beginning, with
// all your ghosts. Plates open doors of the same letter, but only while every
// plate of that letter has someone (you or a ghost) standing on it.
// Squares are numbered row by row. A round is { level, ghosts, path }:
// `ghosts` are the saved walks, `path` is the squares of your current walk
// (its first square is the start, so path.length − 1 steps have been made).
import { LEVELS } from './levels.js';

const MOVES = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1], W: [0, 0] };

// Levels after the last drawn one come back flipped, so there are always more.
const FLIPS = 4; // as drawn, mirrored, upside down, turned round
export const DRAWN = LEVELS.length;

// Draws level n's rows with flip number `flip` applied.
export function flipRows(rows, flip) {
  let out = rows;
  if (flip === 1 || flip === 3) out = out.map(r => [...r].reverse().join(''));
  if (flip === 2 || flip === 3) out = [...out].reverse();
  return out;
}

// The same flip, for a string of moves (used to check the flipped levels).
export function flipMoves(moves, flip) {
  const swap = { L: 'R', R: 'L', U: 'D', D: 'U' };
  return [...moves]
    .map(m =>
      (flip === 1 || flip === 3) && (m === 'L' || m === 'R')
        ? swap[m]
        : (flip === 2 || flip === 3) && (m === 'U' || m === 'D')
        ? swap[m]
        : m,
    )
    .join('');
}

const cache = new Map();

// Level n (1, 2, 3 …) as { w, h, cells, start, exit, plates, par, maxGhosts }.
// `plates` maps a letter (a, b, c) to the squares that have that plate.
export function makeLevel(n) {
  if (cache.has(n)) return cache.get(n);
  const base = LEVELS[(n - 1) % DRAWN];
  const flip = Math.floor((n - 1) / DRAWN) % FLIPS;
  const rows = flipRows(base.rows, flip);
  const w = rows[0].length;
  const h = rows.length;
  const cells = rows.join('').split('');
  const plates = {};
  cells.forEach((ch, i) => {
    if (ch >= 'a' && ch <= 'z') (plates[ch] = plates[ch] || []).push(i);
  });
  const puzzle = {
    w,
    h,
    cells,
    start: cells.indexOf('S'),
    exit: cells.indexOf('E'),
    plates,
    par: base.par,
    maxGhosts: Math.min(base.par + 2, 4),
    flip,
    solution: base.solution.map(run => flipMoves(run, flip)),
  };
  cache.set(n, puzzle);
  return puzzle;
}

export const newRound = n => ({
  level: n,
  ghosts: [],
  path: [makeLevel(n).start],
});

// Where a saved walk is after t steps: it stays on its last square.
export const ghostAt = (walk, t) => walk[Math.min(t, walk.length - 1)];

// The squares with someone on them after t steps, if you are on `you`.
export function occupied(round, t, you) {
  const set = new Set(round.ghosts.map(g => ghostAt(g, t)));
  if (you !== undefined) set.add(you);
  return set;
}

// A door is open when every plate with its letter is occupied.
export function doorOpen(puzzle, door, occ) {
  const list = puzzle.plates[door.toLowerCase()];
  return !!list && list.length > 0 && list.every(i => occ.has(i));
}

const isDoor = ch => ch >= 'A' && ch <= 'Z' && ch !== 'S' && ch !== 'E';

// Which doors are open right now, as a set of letters (A, B, C).
export function openDoors(puzzle, round) {
  const t = round.path.length - 1;
  const occ = occupied(round, t, round.path[t]);
  return new Set(
    puzzle.cells.filter(isDoor).filter(d => doorOpen(puzzle, d, occ)),
  );
}

export const isWon = (puzzle, round) =>
  round.path[round.path.length - 1] === puzzle.exit;

// One step (dir is U, D, L, R or W for wait). Returns the new round and what
// happened: 'moved', 'wall' (nothing there to walk on), 'door' (it is shut),
// or 'won'. A step that is not allowed changes nothing and costs nothing.
export function move(puzzle, round, dir) {
  if (isWon(puzzle, round)) return { round, result: 'done' };
  const here = round.path[round.path.length - 1];
  const [dr, dc] = MOVES[dir];
  const r = Math.floor(here / puzzle.w) + dr;
  const c = (here % puzzle.w) + dc;
  if (r < 0 || c < 0 || r >= puzzle.h || c >= puzzle.w)
    return { round, result: 'wall' };
  const to = r * puzzle.w + c;
  const ch = puzzle.cells[to];
  if (ch === '#') return { round, result: 'wall' };
  if (isDoor(ch)) {
    const occ = occupied(round, round.path.length, to);
    if (!doorOpen(puzzle, ch, occ)) return { round, result: 'door' };
  }
  const next = { ...round, path: [...round.path, to] };
  return { round: next, result: to === puzzle.exit ? 'won' : 'moved' };
}

// Saves the current walk as a ghost and starts again. Needs at least one step
// and a free ghost. Returns null if not allowed.
export function makeGhost(puzzle, round) {
  if (round.path.length < 2 || round.ghosts.length >= puzzle.maxGhosts)
    return null;
  return {
    ...round,
    ghosts: [...round.ghosts, round.path],
    path: [puzzle.start],
  };
}

// Takes back the last step; with no steps to take back, brings back the last
// ghost so you can walk it differently.
export function undo(round) {
  if (round.path.length > 1) return { ...round, path: round.path.slice(0, -1) };
  if (round.ghosts.length) {
    const last = round.ghosts[round.ghosts.length - 1];
    return { ...round, ghosts: round.ghosts.slice(0, -1), path: last };
  }
  return round;
}

// 3 stars with the goal number of ghosts or fewer, 2 with one more, else 1.
export const starsFor = (ghosts, par) =>
  ghosts <= par ? 3 : ghosts === par + 1 ? 2 : 1;

// Plays a whole solution: one string of moves per run. Every run but the last
// is saved as a ghost. Returns { round, won, failedAt } (failedAt is the run
// and step that was refused, or null). Used by the tests.
export function play(puzzle, runs, n = 1) {
  let round = newRound(n);
  for (let k = 0; k < runs.length; k++) {
    for (let s = 0; s < runs[k].length; s++) {
      const res = move(puzzle, round, runs[k][s]);
      if (res.result === 'wall' || res.result === 'door')
        return { round, won: false, failedAt: [k, s] };
      round = res.round;
    }
    if (k < runs.length - 1) {
      const next = makeGhost(puzzle, round);
      if (!next) return { round, won: false, failedAt: [k, runs[k].length] };
      round = next;
    }
  }
  return { round, won: isWon(puzzle, round), failedAt: null };
}

const validWalk = (puzzle, walk) =>
  Array.isArray(walk) &&
  walk.length >= 1 &&
  walk[0] === puzzle.start &&
  walk.every((i, k) => {
    if (!Number.isInteger(i) || i < 0 || i >= puzzle.cells.length) return false;
    if (puzzle.cells[i] === '#') return false;
    if (k === 0) return true;
    const a = walk[k - 1];
    return (
      Math.abs(Math.floor(a / puzzle.w) - Math.floor(i / puzzle.w)) +
        Math.abs((a % puzzle.w) - (i % puzzle.w)) <=
      1
    );
  });

// Checks a saved round, so damaged data can't crash the app.
export function validRound(round) {
  if (!round || typeof round !== 'object') return false;
  const { level, ghosts, path } = round;
  if (!Number.isInteger(level) || level < 1) return false;
  const puzzle = makeLevel(level);
  return (
    Array.isArray(ghosts) &&
    ghosts.length <= puzzle.maxGhosts &&
    ghosts.every(g => validWalk(puzzle, g) && g.length >= 2) &&
    validWalk(puzzle, path)
  );
}
