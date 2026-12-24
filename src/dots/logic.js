// Dots and Boxes rules, for 2 or 3 players on one phone or against the computer. No phone code here.
//
// A board of n×n boxes has (n+1)×(n+1) dots. Lines between dots:
//   across (kind 'h'): rows 0..n, columns 0..n-1, at index r*n + c
//   down   (kind 'v'): rows 0..n-1, columns 0..n, at index r*(n+1) + c
// Each line and box holds 0 (empty) or the player (1, 2 or 3) who took it.
// Drawing the 4th side of a box wins it, and that player goes again.

export const SIZES = [
  { n: 3, name: 'Small' },
  { n: 4, name: 'Medium' },
  { n: 5, name: 'Big' },
];

/**
 * cpu: null for people only, or 'easy' / 'medium' / 'hard' when player 2
 * is the computer.
 * @param {number} n
 * @param {string | null} [cpu]
 * @param {number} [players] 2 or 3 (the computer only plays with 2)
 */
export function newGame(n, cpu = null, players = 2) {
  return {
    n,
    cpu,
    players: cpu ? 2 : players,
    h: Array((n + 1) * n).fill(0),
    v: Array(n * (n + 1)).fill(0),
    boxes: Array(n * n).fill(0),
    turn: 1,
    last: null, // { kind, r, c } the line drawn last
  };
}

const hIdx = (n, r, c) => r * n + c;
const vIdx = (n, r, c) => r * (n + 1) + c;

// Is box (r, c) closed on all 4 sides?
function closed(g, h, v, r, c) {
  const n = g.n;
  return (
    h[hIdx(n, r, c)] &&
    h[hIdx(n, r + 1, c)] &&
    v[vIdx(n, r, c)] &&
    v[vIdx(n, r, c + 1)]
  );
}

// The boxes next to a line.
function sides(n, kind, r, c) {
  const out = [];
  if (kind === 'h') {
    if (r > 0) out.push([r - 1, c]);
    if (r < n) out.push([r, c]);
  } else {
    if (c > 0) out.push([r, c - 1]);
    if (c < n) out.push([r, c]);
  }
  return out;
}

// Draws a line for the player whose turn it is. Returns { game, won } where
// won is how many boxes it closed, or null if the line was already drawn.
export function draw(g, kind, r, c) {
  const n = g.n;
  const i = kind === 'h' ? hIdx(n, r, c) : vIdx(n, r, c);
  const list = kind === 'h' ? g.h : g.v;
  if (list[i] || isOver(g)) return null;
  const h = kind === 'h' ? g.h.slice() : g.h;
  const v = kind === 'v' ? g.v.slice() : g.v;
  (kind === 'h' ? h : v)[i] = g.turn;
  const boxes = g.boxes.slice();
  let won = 0;
  for (const [br, bc] of sides(n, kind, r, c)) {
    if (!boxes[br * n + bc] && closed(g, h, v, br, bc)) {
      boxes[br * n + bc] = g.turn;
      won++;
    }
  }
  return {
    game: {
      ...g,
      h,
      v,
      boxes,
      turn: won ? g.turn : (g.turn % playersOf(g)) + 1,
      last: { kind, r, c },
    },
    won,
  };
}

// Games saved before there were 3 players have no count.
export const playersOf = g => g.players ?? 2;

export const score = g =>
  Array.from(
    { length: playersOf(g) },
    (_, i) => g.boxes.filter(b => b === i + 1).length,
  );
export const isOver = g => g.boxes.every(b => b !== 0);

// The winner's number, 0 for a draw at the top, null while playing.
export function winner(g) {
  if (!isOver(g)) return null;
  const all = score(g);
  const best = Math.max(...all);
  return all.filter(x => x === best).length === 1 ? all.indexOf(best) + 1 : 0;
}

// Is this saved game still a valid one?
export function validGame(g) {
  if (!g || typeof g !== 'object' || !SIZES.some(s => s.n === g.n))
    return false;
  const players = playersOf(g);
  if (players !== 2 && !(players === 3 && g.cpu == null)) return false;
  const ok = (a, len) =>
    Array.isArray(a) &&
    a.length === len &&
    a.every(x => Number.isInteger(x) && x >= 0 && x <= players);
  return (
    ok(g.h, (g.n + 1) * g.n) &&
    ok(g.v, g.n * (g.n + 1)) &&
    ok(g.boxes, g.n * g.n) &&
    Number.isInteger(g.turn) &&
    g.turn >= 1 &&
    g.turn <= players &&
    (g.cpu == null || CPU_LEVELS.some(l => l.key === g.cpu))
  );
}

// ---- The computer player ---------------------------------------------------

export const CPU_LEVELS = [
  { key: 'easy', name: 'Easy', coins: 5 },
  { key: 'medium', name: 'Medium', coins: 10 },
  { key: 'hard', name: 'Hard', coins: 20 },
];

// Every line not drawn yet, as [kind, r, c].
export function freeLines(g) {
  const n = g.n;
  const out = [];
  for (let r = 0; r <= n; r++)
    for (let c = 0; c < n; c++) if (!g.h[hIdx(n, r, c)]) out.push(['h', r, c]);
  for (let r = 0; r < n; r++)
    for (let c = 0; c <= n; c++) if (!g.v[vIdx(n, r, c)]) out.push(['v', r, c]);
  return out;
}

// How many sides of box (r, c) are drawn.
function sidesDrawn(g, r, c) {
  const n = g.n;
  return (
    (g.h[hIdx(n, r, c)] ? 1 : 0) +
    (g.h[hIdx(n, r + 1, c)] ? 1 : 0) +
    (g.v[vIdx(n, r, c)] ? 1 : 0) +
    (g.v[vIdx(n, r, c + 1)] ? 1 : 0)
  );
}

// Lines that close a box right now.
const takers = g =>
  freeLines(g).filter(([k, r, c]) =>
    sides(g.n, k, r, c).some(([br, bc]) => sidesDrawn(g, br, bc) === 3),
  );
// Lines that don't draw the 3rd side of any box.
const safe = g =>
  freeLines(g).filter(([k, r, c]) =>
    sides(g.n, k, r, c).every(([br, bc]) => sidesDrawn(g, br, bc) < 2),
  );

// How many boxes the other player gets if they keep taking every box they
// can after this line is drawn.
function giveaway(g, line) {
  let res = draw(g, ...line);
  if (!res) return Infinity;
  let x = res.game;
  let given = 0;
  for (;;) {
    const t = takers(x);
    if (!t.length) break;
    const step = draw(x, ...t[0]);
    given += step.won;
    x = step.game;
  }
  return given;
}

// The computer's next line. `rand` returns numbers from 0 up to 1.
export function cpuMove(g, level, rand = Math.random) {
  const pick = list => list[Math.floor(rand() * list.length)];
  const free = freeLines(g);
  if (!free.length) return null;
  const take = takers(g);
  if (level === 'easy') {
    // Takes a box only half the time and otherwise plays anywhere.
    if (take.length && rand() < 0.5) return pick(take);
    return pick(free);
  }
  if (take.length) return pick(take);
  const ok = safe(g);
  if (ok.length) return pick(ok);
  if (level === 'medium') return pick(free);
  // Hard: give away as few boxes as possible.
  let best = [];
  let least = Infinity;
  for (const line of free) {
    const k = giveaway(g, line);
    if (k < least) {
      least = k;
      best = [line];
    } else if (k === least) best.push(line);
  }
  return pick(best);
}
