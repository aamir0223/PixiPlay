// Tile Slide rules. No phone code here, so it can be tested with plain Node.
//
// A board of size N is a list of N×N numbers read row by row: 1 … N²-1 are
// tiles and 0 is the gap. It is solved when the tiles are in order with the
// gap last. Tapping a tile in the gap's row or column slides it (and any
// tiles between it and the gap) one step toward the gap; each tile moved
// counts as one move.
import { makeRandom, seedFromKey } from '../logic.js';

export const solvedTiles = size => [
  ...Array.from({ length: size * size - 1 }, (_, i) => i + 1),
  0,
];

export const isSolved = tiles =>
  tiles.every((v, i) => (i === tiles.length - 1 ? v === 0 : v === i + 1));

// Slides toward the gap from square `index`. Returns { tiles, moved } or
// null when `index` is not in the gap's row or column.
export function slide(tiles, size, index) {
  const gap = tiles.indexOf(0);
  if (index === gap) return null;
  const [r, c] = [Math.floor(index / size), index % size];
  const [gr, gc] = [Math.floor(gap / size), gap % size];
  let step;
  if (r === gr) step = c < gc ? -1 : 1;
  else if (c === gc) step = r < gr ? -size : size;
  else return null;
  const t = tiles.slice();
  let at = gap;
  let moved = 0;
  while (at !== index) {
    t[at] = t[at + step];
    at += step;
    moved++;
  }
  t[index] = 0;
  return { tiles: t, moved };
}

// A swipe on the tile at `index` (finger moved dx, dy): true when it points
// toward the gap along the tile's row or column, so the tile should slide.
export function swipeSlides(tiles, size, index, dx, dy) {
  const gap = tiles.indexOf(0);
  const [r, c] = [Math.floor(index / size), index % size];
  const [gr, gc] = [Math.floor(gap / size), gap % size];
  if (Math.abs(dx) >= Math.abs(dy))
    return r === gr && Math.sign(gc - c) === Math.sign(dx) && dx !== 0;
  return c === gc && Math.sign(gr - r) === Math.sign(dy) && dy !== 0;
}

// The squares next to the gap (one-tile moves).
function neighbours(gap, size) {
  const r = Math.floor(gap / size);
  const c = gap % size;
  const out = [];
  if (r > 0) out.push(gap - size);
  if (r < size - 1) out.push(gap + size);
  if (c > 0) out.push(gap - 1);
  if (c < size - 1) out.push(gap + 1);
  return out;
}

// How far every tile is from home, plus a penalty for tiles that are in their
// home row (or column) but in the wrong order. Never more than the true
// number of moves left.
function estimate(tiles, size) {
  let d = 0;
  for (let i = 0; i < tiles.length; i++) {
    const v = tiles[i];
    if (!v) continue;
    d +=
      Math.abs(Math.floor(i / size) - Math.floor((v - 1) / size)) +
      Math.abs((i % size) - ((v - 1) % size));
  }
  for (let line = 0; line < size; line++) {
    for (let a = 0; a < size; a++) {
      for (let b = a + 1; b < size; b++) {
        const ra = tiles[line * size + a];
        const rb = tiles[line * size + b];
        if (
          ra &&
          rb &&
          Math.floor((ra - 1) / size) === line &&
          Math.floor((rb - 1) / size) === line &&
          ra > rb
        )
          d += 2;
        const ca = tiles[a * size + line];
        const cb = tiles[b * size + line];
        if (
          ca &&
          cb &&
          (ca - 1) % size === line &&
          (cb - 1) % size === line &&
          ca > cb
        )
          d += 2;
      }
    }
  }
  return d;
}

// Small binary heap ordered by f.
function makeHeap() {
  const a = [];
  return {
    get size() {
      return a.length;
    },
    push(x) {
      a.push(x);
      let i = a.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (a[p].f <= a[i].f) break;
        [a[p], a[i]] = [a[i], a[p]];
        i = p;
      }
    },
    pop() {
      const top = a[0];
      const last = a.pop();
      if (a.length) {
        a[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1;
          const r = l + 1;
          let m = i;
          if (l < a.length && a[l].f < a[m].f) m = l;
          if (r < a.length && a[r].f < a[m].f) m = r;
          if (m === i) break;
          [a[m], a[i]] = [a[i], a[m]];
          i = m;
        }
      }
      return top;
    },
  };
}

// Fewest one-tile moves to solve (weight 1), or a quick good answer
// (weight > 1). Returns the number of moves, or null if over budget.
export function solveLength(
  tiles,
  size,
  { weight = 1, maxStates = 200000 } = {},
) {
  if (isSolved(tiles)) return 0;
  const heap = makeHeap();
  const best = new Map();
  const key = t => t.join(',');
  heap.push({
    t: tiles,
    g: 0,
    f: weight * estimate(tiles, size),
    gap: tiles.indexOf(0),
    prev: -1,
  });
  best.set(key(tiles), 0);
  let seen = 0;
  while (heap.size) {
    const n = heap.pop();
    if (isSolved(n.t)) return n.g;
    if (++seen > maxStates) return null;
    for (const nb of neighbours(n.gap, size)) {
      if (nb === n.prev) continue;
      const t = n.t.slice();
      t[n.gap] = t[nb];
      t[nb] = 0;
      const k = key(t);
      const g = n.g + 1;
      if (best.has(k) && best.get(k) <= g) continue;
      best.set(k, g);
      heap.push({
        t,
        g,
        f: g + weight * estimate(t, size),
        gap: nb,
        prev: n.gap,
      });
    }
  }
  return null;
}

// Board size and the moves level `n` should need (roughly, for 3 stars).
export function levelSettings(n) {
  if (n <= 8) return { size: 3, want: 8 + 2 * n }; // 10 … 24 moves
  if (n <= 20) return { size: 4, want: 20 + 3 * (n - 9) }; // 20 … 53
  return { size: 5, want: Math.min(40 + 4 * (n - 21), 120) };
}

// A board slid around at random from solved, `mix` steps, never undoing the
// last step. Every such board can be solved.
function mixed(size, mix, rand) {
  const tiles = solvedTiles(size);
  let gap = tiles.length - 1;
  let prev = -1;
  for (let i = 0; i < mix; i++) {
    const options = neighbours(gap, size).filter(x => x !== prev);
    const next = options[Math.floor(rand() * options.length)];
    tiles[gap] = tiles[next];
    tiles[next] = 0;
    prev = gap;
    gap = next;
  }
  return tiles;
}

// Moves for 3 stars: the fewest possible on 3×3; on bigger boards a good
// quick solution (players can sometimes beat it).
function targetFor(tiles, size, mix) {
  if (size === 3) return solveLength(tiles, size);
  const quick = solveLength(tiles, size, {
    weight: size === 4 ? 1.5 : 3,
    maxStates: 40000,
  });
  return Math.min(quick ?? mix, mix);
}

// Level `n`: always the same board. Tries a few mixes and keeps the first
// that needs at least the moves this level should, so levels get steadily harder.
export function makeLevel(n) {
  const { size, want } = levelSettings(n);
  const rand = makeRandom(seedFromKey(`tileslide:${n}`));
  let best = null;
  for (let tries = 0; tries < 12; tries++) {
    const mix = Math.round(want * (1.3 + tries * 0.15));
    const tiles = mixed(size, mix, rand);
    if (isSolved(tiles)) continue;
    const target = targetFor(tiles, size, mix);
    if (!best || Math.abs(target - want) < Math.abs(best.target - want))
      best = { tiles, target };
    if (target >= want) break;
  }
  return {
    level: n,
    size,
    tiles: best.tiles,
    target: best.target,
    exact: size === 3,
  };
}

// Stars for finishing in `moves`: 3 at the target, 2 within half again, else 1.
export function starsFor(moves, target) {
  if (moves <= target) return 3;
  if (moves <= target + Math.max(4, Math.round(target * 0.5))) return 2;
  return 1;
}

// Checks a saved round, so damaged data can't crash the app.
export function validRound(round) {
  if (!round || typeof round !== 'object') return false;
  const { level, tiles, moves } = round;
  if (
    !Number.isInteger(level) ||
    level < 1 ||
    !Number.isInteger(moves) ||
    moves < 0 ||
    !Array.isArray(tiles)
  )
    return false;
  const { size } = levelSettings(level);
  if (tiles.length !== size * size) return false;
  const sorted = tiles.slice().sort((a, b) => a - b);
  return sorted.every((v, i) => v === i);
}
