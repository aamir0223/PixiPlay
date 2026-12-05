// Pure game logic for Color Sort: no React, so it can be tested with plain Node.

export const CAPACITY = 4;
export const EMPTY_TUBES = 2;
// true: liquid can be poured onto any color (only a full tube blocks a pour).
// false: classic rule, only onto the same color or into an empty tube.
export const ALLOW_ANY_COLOR = true;

// Small seeded random number generator (mulberry32).
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// "2026-12-05" style key for a date, in the phone's local time.
export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function seedFromKey(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function topColor(tube) {
  return tube.length ? tube[tube.length - 1] : null;
}

function isTubeDone(tube) {
  return (
    tube.length === 0 ||
    (tube.length === CAPACITY && tube.every(c => c === tube[0]))
  );
}

export function isSolved(tubes) {
  return tubes.every(isTubeDone);
}

// How many layers would move from tube `from` to tube `to` (0 = not allowed).
export function pourAmount(tubes, from, to) {
  if (from === to) return 0;
  const src = tubes[from];
  const dst = tubes[to];
  if (!src.length || dst.length >= CAPACITY) return 0;
  const color = topColor(src);
  if (!ALLOW_ANY_COLOR && dst.length && topColor(dst) !== color) return 0;
  let run = 0;
  for (let i = src.length - 1; i >= 0 && src[i] === color; i--) run++;
  return Math.min(run, CAPACITY - dst.length);
}

// Why a pour is not allowed, as a short message for the player ('' if it is allowed).
export function pourBlockedReason(tubes, from, to) {
  if (pourAmount(tubes, from, to)) return '';
  if (!tubes[from].length) return 'That bottle is empty';
  if (tubes[to].length >= CAPACITY) return 'That bottle is full';
  return `Colors don't match: you can only pour onto the same color or into an empty tube`;
}

export function canPour(tubes, from, to) {
  return pourAmount(tubes, from, to) > 0;
}

// Returns a new tubes array after the pour (the input is not changed).
export function pour(tubes, from, to) {
  const n = pourAmount(tubes, from, to);
  if (!n) return tubes;
  const next = tubes.map(t => t.slice());
  const color = topColor(next[from]);
  next[from].length -= n;
  for (let i = 0; i < n; i++) next[to].push(color);
  return next;
}

function stateKey(tubes) {
  // Tube order doesn't matter for solving, so sort for a smaller search.
  return tubes
    .map(t => t.join(''))
    .sort()
    .join('|');
}

// Moves that are never useful: pouring a finished tube, or moving a whole
// single-color tube into an empty tube.
function usefulMove(tubes, from, to) {
  const src = tubes[from];
  if (!canPour(tubes, from, to)) return false;
  if (isTubeDone(src)) return false;
  if (tubes[to].length === 0 && src.every(c => c === src[0])) return false;
  return true;
}

function colorCount(tubes) {
  let layers = 0;
  for (const t of tubes) layers += t.length;
  return layers / CAPACITY;
}

// Lower bound on moves left: every color block beyond one per color must be
// joined to another, and one pour joins at most one pair of blocks.
function movesLeftEstimate(tubes) {
  let blocks = 0;
  for (const t of tubes)
    for (let i = 0; i < t.length; i++)
      if (i === 0 || t[i] !== t[i - 1]) blocks++;
  return blocks - colorCount(tubes);
}

// Min-heap keyed by node.f, for the A* search below.
function heapPush(h, n) {
  h.push(n);
  for (let i = h.length - 1; i > 0; ) {
    const p = (i - 1) >> 1;
    if (h[p].f <= h[i].f) break;
    [h[p], h[i]] = [h[i], h[p]];
    i = p;
  }
}
function heapPop(h) {
  const top = h[0];
  const last = h.pop();
  if (h.length) {
    h[0] = last;
    for (let i = 0; ; ) {
      const l = 2 * i + 1,
        r = l + 1;
      let m = i;
      if (l < h.length && h[l].f < h[m].f) m = l;
      if (r < h.length && h[r].f < h[m].f) m = r;
      if (m === i) break;
      [h[m], h[i]] = [h[i], h[m]];
      i = m;
    }
  }
  return top;
}

// A* search for a solution. Returns a list of [from, to] moves, [] if already
// solved, or null if none was found. With weight 1 the answer is the shortest
// possible; a bigger weight searches faster but may be a little longer.
export function solve(tubes, { maxStates = 150000, weight = 1 } = {}) {
  if (isSolved(tubes)) return [];
  const best = new Map([[stateKey(tubes), 0]]);
  const heap = [];
  heapPush(heap, {
    tubes,
    g: 0,
    f: weight * movesLeftEstimate(tubes),
    parent: null,
    move: null,
  });
  while (heap.length) {
    const node = heapPop(heap);
    if (isSolved(node.tubes)) {
      const path = [];
      for (let n = node; n.parent; n = n.parent) path.push(n.move);
      return path.reverse();
    }
    for (let f = 0; f < node.tubes.length; f++) {
      for (let t = 0; t < node.tubes.length; t++) {
        if (!usefulMove(node.tubes, f, t)) continue;
        const after = pour(node.tubes, f, t);
        const key = stateKey(after);
        const g = node.g + 1;
        if (best.has(key) && best.get(key) <= g) continue;
        best.set(key, g);
        if (best.size > maxStates) return null;
        heapPush(heap, {
          tubes: after,
          g,
          f: g + weight * movesLeftEstimate(after),
          parent: node,
          move: [f, t],
        });
      }
    }
  }
  return null;
}

// Shortest solution if it can be found quickly, otherwise a fast good one.
// Budgets are small so a hint never freezes the phone for long.
function solveFast(tubes) {
  return (
    solve(tubes, { maxStates: 8000 }) ||
    solve(tubes, { weight: 3, maxStates: 15000 }) ||
    solve(tubes, { weight: 8, maxStates: 40000 })
  );
}

// Next move toward a solution, or null when stuck (player should undo/restart).
export function hint(tubes) {
  const path = solveFast(tubes);
  return path && path.length ? path[0] : null;
}

// How hard each level is. Every few levels adds one more color (and bottle),
// and the shortest solution must be longer.
export function levelSettings(levelNumber) {
  const colors =
    levelNumber <= 1
      ? 3
      : levelNumber <= 3
      ? 4
      : levelNumber <= 6
      ? 5
      : levelNumber <= 10
      ? 6
      : 7;
  return { colors, empty: EMPTY_TUBES, minMoves: Math.round(colors * 2.2) };
}

// Builds a level from its number and the date. Same day + same level number =
// same board for everyone. Rejects boards that are partly sorted or too short.
// par is the fewest moves found; parIsBest says whether it is truly the minimum.
export function makeLevel(levelNumber = 1, key = dateKey()) {
  return buildLevel(levelSettings(levelNumber), `${key}#${levelNumber}`, {
    levelNumber,
    key,
  });
}

// Today's daily puzzle: the same board for every player on that date,
// medium difficulty (5 colors), separate from the numbered levels.
export const DAILY_DIFFICULTY = 5;
export function makeDailyLevel(key = dateKey()) {
  return buildLevel(levelSettings(DAILY_DIFFICULTY), `daily:${key}`, {
    levelNumber: 0,
    key,
    daily: true,
  });
}

function buildLevel({ colors, empty, minMoves }, seedText, info) {
  const rand = makeRandom(seedFromKey(seedText));
  let fallback = null;
  for (let attempt = 0; attempt < 200; attempt++) {
    const pool = [];
    for (let c = 0; c < colors; c++)
      for (let i = 0; i < CAPACITY; i++) pool.push(c);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const tubes = [];
    for (let c = 0; c < colors; c++)
      tubes.push(pool.slice(c * CAPACITY, (c + 1) * CAPACITY));
    for (let e = 0; e < empty; e++) tubes.push([]);

    // No bottle may start with 3+ layers of one color.
    if (tubes.some(t => t.length && new Set(t).size < 3)) continue;
    const exact = solve(tubes, { maxStates: 60000 });
    const solution = exact || solve(tubes, { weight: 3, maxStates: 60000 });
    if (!solution) continue;
    const level = {
      ...info,
      colors,
      tubes,
      par: solution.length,
      parIsBest: !!exact,
    };
    if (solution.length >= minMoves) return level;
    if (!fallback || solution.length > fallback.par) fallback = level;
  }
  if (fallback) return fallback;
  throw new Error(`Could not build level ${seedText}`);
}

// Stars for a win: 3 for matching the fewest moves (par), 2 for a few moves
// over, 1 for any other win.
export function starsFor(moves, par) {
  if (moves <= par) return 3;
  if (moves <= par + Math.max(2, Math.round(par * 0.25))) return 2;
  return 1;
}
