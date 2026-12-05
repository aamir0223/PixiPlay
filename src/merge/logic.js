// Merge Numbers rules. No phone code here, so it can be tested with plain Node.
//
// The board is a size×size grid: 0 is empty, STONE is a block that never
// moves, any other number is a tile. A swipe slides every tile as far as it
// can that way (stones and edges stop it); two equal tiles that meet merge
// into one tile of double the value, once per swipe. After a swipe that
// changed the board a new tile (2, or sometimes 4) appears in an empty square.
import { makeRandom, seedFromKey } from '../logic.js';

export const STONE = -1;
export const DIRS = ['left', 'right', 'up', 'down'];

// The squares of every line, in the order tiles travel (first = where they stop).
function lines(size, dir) {
  const out = [];
  for (let a = 0; a < size; a++) {
    const line = [];
    for (let b = 0; b < size; b++) {
      if (dir === 'left') line.push([a, b]);
      if (dir === 'right') line.push([a, size - 1 - b]);
      if (dir === 'up') line.push([b, a]);
      if (dir === 'down') line.push([size - 1 - b, a]);
    }
    out.push(line);
  }
  return out;
}

// Swipes the board. Returns { grid, moved, paths, merged } where paths lists
// where every tile went ({ from: [r, c], to: [r, c] }; two tiles share a `to`
// when they merge) and merged lists the squares that now hold a merged tile.
export function swipe(grid, dir) {
  const size = grid.length;
  const g = grid.map(r => r.slice());
  const paths = [];
  const merged = [];
  for (const line of lines(size, dir)) {
    // Stones split a line into parts; tiles slide within their part.
    let part = [];
    const flush = () => {
      const tiles = part.filter(([r, c]) => grid[r][c] > 0);
      let slot = 0;
      let i = 0;
      while (i < tiles.length) {
        const [r, c] = tiles[i];
        const v = grid[r][c];
        const [tr, tc] = part[slot];
        const next = tiles[i + 1];
        if (next && grid[next[0]][next[1]] === v) {
          g[tr][tc] = v * 2;
          paths.push(
            { from: [r, c], to: [tr, tc] },
            { from: next, to: [tr, tc] },
          );
          merged.push([tr, tc]);
          i += 2;
        } else {
          g[tr][tc] = v;
          paths.push({ from: [r, c], to: [tr, tc] });
          i += 1;
        }
        slot++;
      }
      for (; slot < part.length; slot++) g[part[slot][0]][part[slot][1]] = 0;
      part = [];
    };
    for (const [r, c] of line) {
      if (grid[r][c] === STONE) flush();
      else part.push([r, c]);
    }
    flush();
  }
  const moved = g.some((row, r) => row.some((v, c) => v !== grid[r][c]));
  return { grid: g, moved, paths, merged };
}

export const canMove = grid => DIRS.some(d => swipe(grid, d).moved);
export const biggest = grid => Math.max(0, ...grid.flat());

// The new tile after swipe number `count` of level `level`: always the same
// for the same level and swipe, so a level plays fair every time.
export function spawn(grid, level, count) {
  const empty = [];
  grid.forEach((row, r) =>
    row.forEach((v, c) => v === 0 && empty.push([r, c])),
  );
  if (!empty.length) return { grid, at: null };
  const rand = makeRandom(seedFromKey(`merge:${level}:${count}`));
  const [r, c] = empty[Math.floor(rand() * empty.length)];
  const g = grid.map(row => row.slice());
  g[r][c] = rand() < 0.1 ? 4 : 2;
  return { grid: g, at: [r, c] };
}

// Goal, board size, stones and move limits for level `n`.
// Numbers tuned with simulated players (a careful corner player and a casual one).
export function levelGoal(n) {
  const table = [
    { size: 4, target: 32, stones: 0 },
    { size: 4, target: 64, stones: 0 },
    { size: 4, target: 128, stones: 0 },
    { size: 5, target: 128, stones: 2 },
    { size: 4, target: 256, stones: 0 },
    { size: 5, target: 256, stones: 3 },
    { size: 5, target: 256, stones: 3 },
    { size: 5, target: 512, stones: 2 },
  ];
  // After level 8: 5×5 boards with more stones and goals of 256 or 512, and
  // stone-free 4×4 boards to 256; the move limit slowly gets tighter.
  const base =
    table[n - 1] ??
    (n % 2
      ? n % 3 === 0
        ? { size: 5, target: 512, stones: 2 }
        : { size: 5, target: 256, stones: 3 }
      : { size: 4, target: 256, stones: 0 });
  const tight = n <= 8 ? 0 : Math.min(0.1, 0.01 * (n - 8));
  return { ...base, ...movesFor(base, tight) };
}

// Moves for 3 stars (par) and the most moves allowed (limit). Just making a
// tile of value T takes about T/2 moves (every new tile is worth about 2), so
// par leaves a little room and the limit a lot more.
function movesFor({ target, stones }, tight) {
  const par = Math.round(target * 0.55) + stones * 3;
  const limit = Math.round(target * (0.9 - tight)) + stones * 6;
  return { par, limit };
}

// The starting board of level `n`: stones and two tiles, always the same.
export function levelBoard(n) {
  const { size, stones } = levelGoal(n);
  const rand = makeRandom(seedFromKey(`merge-board:${n}`));
  let grid = Array.from({ length: size }, () => Array(size).fill(0));
  // Stones keep away from the corners, so every board has a good corner to build in.
  const spots = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const corner = (r === 0 || r === size - 1) && (c === 0 || c === size - 1);
      if (!corner) spots.push([r, c]);
    }
  }
  for (let i = 0; i < stones; i++) {
    const [r, c] = spots.splice(Math.floor(rand() * spots.length), 1)[0];
    grid[r][c] = STONE;
  }
  grid = spawn(grid, n, -1).grid;
  grid = spawn(grid, n, -2).grid;
  return grid;
}

// Stars for reaching the goal in `moves`: 3 within par, 2 within half again, 1 otherwise.
export function starsFor(moves, par) {
  if (moves <= par) return 3;
  if (moves <= Math.round(par * 1.25)) return 2;
  return 1;
}

// A fresh round of level `n`.
export const newRound = n => ({ level: n, grid: levelBoard(n), moves: 0 });

// Checks a saved round, so damaged data can't crash the app.
export function validRound(round) {
  if (!round || typeof round !== 'object') return false;
  const { level, grid, moves } = round;
  if (
    !Number.isInteger(level) ||
    level < 1 ||
    !Number.isInteger(moves) ||
    moves < 0
  )
    return false;
  const { size } = levelGoal(level);
  const ok = v =>
    v === 0 ||
    v === STONE ||
    (Number.isInteger(v) && v >= 2 && (v & (v - 1)) === 0);
  return (
    Array.isArray(grid) &&
    grid.length === size &&
    grid.every(r => Array.isArray(r) && r.length === size && r.every(ok))
  );
}
