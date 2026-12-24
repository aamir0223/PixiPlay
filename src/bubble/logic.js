// Bubble Shooter rules. No phone code here, so it can be tested with plain Node.
//
// Bubbles sit in rows that hang from the top; every other row is shifted
// half a bubble. Sizes are in bubble widths: the board is COLS wide, rows are
// ROW_H apart. Shoot a bubble; when it touches others (or the top) it sticks.
// 3 or more of one color touching pop, and bubbles no longer hanging from the
// top fall. Every few shots that pop nothing, a new row pushes in from the
// top. Clear every bubble to win; a bubble reaching the bottom line loses.
import { makeRandom, seedFromKey } from '../logic.js';

export const COLS = 9;
export const ROWS = 12; // rows 0..11; a bubble in the last row loses
export const LOSE_ROW = ROWS - 1;
export const ROW_H = Math.sqrt(3) / 2;
export const SHOOTER = { x: COLS / 2, y: 0.5 + ROWS * ROW_H + 0.7 };
export const BUBBLE_COLORS = [
  '#f7256f',
  '#29b6f6',
  '#ffcb12',
  '#43cc4f',
  '#9d5cf5',
  '#ff8420',
];

// How hard level n is.
export function levelSettings(n) {
  return {
    colors: n <= 3 ? 3 : n <= 10 ? 4 : n <= 20 ? 5 : 6,
    rows: Math.min(4 + Math.floor(n / 4), 8), // rows of bubbles at the start
    missLimit: n <= 5 ? 7 : n <= 12 ? 6 : n <= 20 ? 5 : 4, // shots that pop nothing before a new row
  };
}

// Row r is shifted half a bubble when (r + shift) is odd; a shifted row holds one bubble less.
export const offset = (b, r) => (r + b.shift) % 2;
export const rowLen = (b, r) => (offset(b, r) ? COLS - 1 : COLS);
export const center = (b, r, c) => ({
  x: c + 0.5 + offset(b, r) * 0.5,
  y: 0.5 + r * ROW_H,
});

export function neighbors(b, r, c) {
  const o = offset(b, r);
  const out = [
    [r, c - 1],
    [r, c + 1],
    [r - 1, c - 1 + o],
    [r - 1, c + o],
    [r + 1, c - 1 + o],
    [r + 1, c + o],
  ];
  return out.filter(
    ([rr, cc]) => rr >= 0 && rr < ROWS && cc >= 0 && cc < rowLen(b, rr),
  );
}

const emptyRow = () => Array(COLS).fill(-1);

export const makeRand = n =>
  makeRandom(seedFromKey(`bubble:${n}:${Date.now()}`));

// Colors that are still on the board.
export function colorsLeft(b) {
  const set = new Set();
  b.cells.forEach(row => row.forEach(v => v >= 0 && set.add(v)));
  return [...set];
}

function pickColor(b, rand, count) {
  const left = colorsLeft(b);
  const list = left.length ? left : Array.from({ length: count }, (_, i) => i);
  return list[Math.floor(rand() * list.length)];
}

// A row of bubbles in clumps: each bubble often copies its left neighbor's color.
function randomRow(b, r, colors, rand) {
  const row = emptyRow();
  for (let c = 0; c < rowLen(b, r); c++) {
    row[c] = c > 0 && rand() < 0.45 ? row[c - 1] : Math.floor(rand() * colors);
  }
  return row;
}

export function newBoard(n, rand) {
  const s = levelSettings(n);
  const b = {
    level: n,
    shift: 0,
    cells: [],
    misses: 0,
    rowsAdded: 0,
    shots: 0,
    over: null,
  };
  for (let r = 0; r < ROWS; r++) b.cells.push(emptyRow());
  for (let r = 0; r < s.rows; r++) b.cells[r] = randomRow(b, r, s.colors, rand);
  b.current = pickColor(b, rand, s.colors);
  b.next = pickColor(b, rand, s.colors);
  return b;
}

export const swap = b => ({ ...b, current: b.next, next: b.current });

// The flight of a bubble shot at `angle` (radians, 0 = right, π/2 = straight
// up): a list of points, bouncing off the side walls, ending where it stops.
export function flight(b, angle) {
  let { x, y } = SHOOTER;
  let dx = Math.cos(angle);
  const dy = -Math.sin(angle);
  const points = [{ x, y }];
  const STEP = 0.1;
  for (let i = 0; i < 2000; i++) {
    x += dx * STEP;
    y += dy * STEP;
    if (x < 0.5) {
      x = 1 - x;
      dx = -dx;
      points.push({ x: 0.5, y });
    } else if (x > COLS - 0.5) {
      x = 2 * (COLS - 0.5) - x;
      dx = -dx;
      points.push({ x: COLS - 0.5, y });
    }
    if (y <= 0.5) {
      points.push({ x, y: 0.5 });
      break;
    }
    let hit = false;
    for (let r = 0; r < ROWS && !hit; r++)
      for (let c = 0; c < rowLen(b, r) && !hit; c++)
        if (b.cells[r][c] >= 0) {
          const p = center(b, r, c);
          if ((p.x - x) ** 2 + (p.y - y) ** 2 < 0.8 * 0.8) hit = true;
        }
    if (hit) {
      points.push({ x, y });
      break;
    }
  }
  return points;
}

// The empty square nearest to (x, y) where a bubble can stick: in the top row
// or touching another bubble.
export function landing(b, x, y) {
  let best = null;
  let bestD = Infinity;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < rowLen(b, r); c++) {
      if (b.cells[r][c] >= 0) continue;
      if (r > 0 && !neighbors(b, r, c).some(([rr, cc]) => b.cells[rr][cc] >= 0))
        continue;
      const p = center(b, r, c);
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = [r, c];
      }
    }
  return best;
}

// Shoots the current bubble at `angle`. Returns { board, path, at, popped,
// dropped, newRow } where popped/dropped list the [r, c, color] removed.
export function shoot(b, angle, rand) {
  if (b.over) return null;
  const s = levelSettings(b.level);
  const path = flight(b, angle);
  const end = path[path.length - 1];
  const at = landing(b, end.x, end.y);
  if (!at) return null;
  const cells = b.cells.map(row => row.slice());
  const color = b.current;
  cells[at[0]][at[1]] = color;
  let nb = { ...b, cells, shots: b.shots + 1 };

  // Pop the group of one color, if 3 or more.
  const group = [at];
  const seen = new Set([at.join()]);
  for (let i = 0; i < group.length; i++)
    for (const [r, c] of neighbors(nb, ...group[i]))
      if (!seen.has(`${r},${c}`) && cells[r][c] === color) {
        seen.add(`${r},${c}`);
        group.push([r, c]);
      }
  const popped = [];
  const dropped = [];
  if (group.length >= 3) {
    for (const [r, c] of group) {
      popped.push([r, c, color]);
      cells[r][c] = -1;
    }
    // Bubbles no longer hanging from the top fall.
    const hung = new Set();
    const stack = [];
    for (let c = 0; c < rowLen(nb, 0); c++)
      if (cells[0][c] >= 0) {
        hung.add(`0,${c}`);
        stack.push([0, c]);
      }
    while (stack.length) {
      const [r, c] = stack.pop();
      for (const [rr, cc] of neighbors(nb, r, c))
        if (cells[rr][cc] >= 0 && !hung.has(`${rr},${cc}`)) {
          hung.add(`${rr},${cc}`);
          stack.push([rr, cc]);
        }
    }
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (cells[r][c] >= 0 && !hung.has(`${r},${c}`)) {
          dropped.push([r, c, cells[r][c]]);
          cells[r][c] = -1;
        }
    nb.misses = 0;
  } else nb.misses = b.misses + 1;

  // Too many misses: a new row pushes in from the top.
  let newRow = false;
  if (!popped.length && nb.misses >= s.missLimit && colorsLeft(nb).length) {
    newRow = true;
    const shifted = { ...nb, shift: nb.shift ^ 1 };
    const pool = colorsLeft(nb);
    const top = randomRow(shifted, 0, pool.length, rand).map(v =>
      v >= 0 ? pool[v] : -1,
    );
    nb = {
      ...shifted,
      cells: [top, ...cells.slice(0, ROWS - 1)],
      misses: 0,
      rowsAdded: nb.rowsAdded + 1,
    };
    // A bubble pushed off the bottom also loses.
    if (cells[ROWS - 1].some(v => v >= 0)) nb.over = 'lost';
  }

  if (!colorsLeft(nb).length) nb.over = 'won';
  else if (nb.cells[LOSE_ROW].some(v => v >= 0)) nb.over = 'lost';
  nb.current = nb.next;
  if (!colorsLeft(nb).includes(nb.current))
    nb.current = pickColor(nb, rand, s.colors);
  nb.next = pickColor(nb, rand, s.colors);
  return { board: nb, path, at, popped, dropped, newRow };
}

// Stars: 3 if no new row came in, 2 for one or two, else 1.
export const starsFor = rowsAdded =>
  rowsAdded === 0 ? 3 : rowsAdded <= 2 ? 2 : 1;

// Keeps an aim angle between 10° and 170°.
export const clampAngle = a => Math.min(Math.PI - 0.17, Math.max(0.17, a));
