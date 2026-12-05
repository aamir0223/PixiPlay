// Block Fit rules. No phone code here, so it can be tested with plain Node.
//
// The board is an 8×8 grid: grid[row][col] is -1 when empty, or a color number.
// The player gets 3 pieces at a time and places them anywhere they fit. A full
// row or column is cleared. A round lasts ROUND_SECONDS; when none of the
// pieces fits, the player gets new ones and loses STUCK_PENALTY seconds.

export const SIZE = 8;
export const COLORS = 7;
// A grey block already on the board at the start of a level.
export const STONE = 7;
export const ROUND_SECONDS = 120;
export const STUCK_PENALTY = 5;
// Scores for 1, 2 and 3 stars (tuned with simulated games: a slow player
// makes about 50, a quick one about 130).
export const STAR_SCORES = [50, 100, 150];
export const starsForScore = (score, targets = STAR_SCORES) =>
  targets.filter(s => score >= s).length;

// Each shape is a list of [row, col] cells.
export const SHAPES = {
  dot: [[0, 0]],
  h2: [
    [0, 0],
    [0, 1],
  ],
  v2: [
    [0, 0],
    [1, 0],
  ],
  h3: [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  v3: [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  h4: [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
  ],
  v4: [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ],
  h5: [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
  ],
  v5: [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [4, 0],
  ],
  sq2: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ],
  sq3: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 1],
    [1, 2],
    [2, 0],
    [2, 1],
    [2, 2],
  ],
  c1: [
    [0, 0],
    [1, 0],
    [1, 1],
  ],
  c2: [
    [0, 0],
    [0, 1],
    [1, 0],
  ],
  c3: [
    [0, 0],
    [0, 1],
    [1, 1],
  ],
  c4: [
    [0, 1],
    [1, 0],
    [1, 1],
  ],
  l1: [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ],
  l2: [
    [0, 1],
    [1, 1],
    [2, 1],
    [2, 0],
  ],
  l3: [
    [0, 0],
    [0, 1],
    [1, 0],
    [2, 0],
  ],
  l4: [
    [0, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ],
  t1: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
  ],
  t2: [
    [1, 0],
    [1, 1],
    [1, 2],
    [0, 1],
  ],
  s1: [
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 1],
  ],
  s2: [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ],
};
const SHAPE_KEYS = Object.keys(SHAPES);

// Pieces of the same kind share a color, so the board looks tidy.
const KIND_COLOR = { dot: 6, h: 1, v: 1, sq: 2, c: 3, l: 4, t: 5, s: 0 };
export const colorOf = shape => KIND_COLOR[shape.replace(/\d/g, '')];

// Width and height of a shape, in cells.
export function sizeOf(shape) {
  const cells = SHAPES[shape];
  return {
    rows: Math.max(...cells.map(([r]) => r)) + 1,
    cols: Math.max(...cells.map(([, c]) => c)) + 1,
  };
}

export const emptyGrid = () =>
  Array.from({ length: SIZE }, () => Array(SIZE).fill(-1));

// Can `shape` go with its top-left corner at (row, col)?
export function canPlace(grid, shape, row, col) {
  return SHAPES[shape].every(([r, c]) => {
    const y = row + r;
    const x = col + c;
    return y >= 0 && y < SIZE && x >= 0 && x < SIZE && grid[y][x] === -1;
  });
}

export function fitsAnywhere(grid, shape) {
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) if (canPlace(grid, shape, r, c)) return true;
  return false;
}

// Points come only from clearing: 10 / 30 / 60 / 100 … for 1 / 2 / 3 / 4 …
// lines at once. Placing a shape alone scores nothing.
export const pointsFor = lines => (10 * lines * (lines + 1)) / 2;

// Places a piece (it must fit) and clears full rows and columns.
// Returns { grid, cleared: [{ r, c, color }], lines, points }.
export function place(grid, piece, row, col) {
  const g = grid.map(r => r.slice());
  for (const [r, c] of SHAPES[piece.shape]) g[row + r][col + c] = piece.color;
  const fullRows = [];
  const fullCols = [];
  for (let i = 0; i < SIZE; i++) {
    if (g[i].every(v => v !== -1)) fullRows.push(i);
    if (g.every(r => r[i] !== -1)) fullCols.push(i);
  }
  const cleared = [];
  const seen = new Set();
  const clear = (r, c) => {
    if (seen.has(r * SIZE + c)) return;
    seen.add(r * SIZE + c);
    cleared.push({ r, c, color: g[r][c] });
  };
  for (const r of fullRows) for (let c = 0; c < SIZE; c++) clear(r, c);
  for (const c of fullCols) for (let r = 0; r < SIZE; r++) clear(r, c);
  for (const { r, c } of cleared) g[r][c] = -1;
  const lines = fullRows.length + fullCols.length;
  return { grid: g, cleared, lines, points: pointsFor(lines) };
}

// Three new pieces. Tries to give at least one that fits, so a game rarely
// ends on a fresh deal with room still on the board.
export function dealPieces(grid, rand = Math.random) {
  let pieces;
  for (let tries = 0; tries < 30; tries++) {
    pieces = Array.from({ length: 3 }, () => {
      const shape = SHAPE_KEYS[Math.floor(rand() * SHAPE_KEYS.length)];
      return { shape, color: colorOf(shape) };
    });
    if (pieces.some(p => fitsAnywhere(grid, p.shape))) return pieces;
  }
  // Still nothing fits: a single square fits anywhere there is room.
  pieces[0] = { shape: 'dot', color: colorOf('dot') };
  return pieces;
}

// True when none of the pieces still in the tray fits.
export const isStuck = (grid, pieces) =>
  !pieces.some(p => p && fitsAnywhere(grid, p.shape));

// When stuck: three new pieces, and the round loses STUCK_PENALTY seconds.
export function unstick(game, rand = Math.random) {
  return {
    ...game,
    pieces: dealPieces(game.grid, rand),
    timeLeft: Math.max(0, game.timeLeft - STUCK_PENALTY),
  };
}

// Coins at the end of a game: 1 for every 10 points (one per line cleared).
export const coinsForScore = score => Math.floor(score / 10);

// A fresh endless round (level 0). The clock starts with the first move (`started`).
// Level rounds are made by newLevelGame in levels.js.
export function newGame(rand = Math.random) {
  const grid = emptyGrid();
  return {
    level: 0,
    grid,
    pieces: dealPieces(grid, rand),
    score: 0,
    timeLeft: ROUND_SECONDS,
    started: false,
  };
}

// Checks a saved game, so damaged data can't crash the app.
export function validGame(game) {
  if (!game || typeof game !== 'object') return false;
  const { grid, pieces, score } = game;
  const cellOk = v => Number.isInteger(v) && v >= -1 && v <= STONE;
  if (!Array.isArray(grid) || grid.length !== SIZE) return false;
  if (
    !grid.every(r => Array.isArray(r) && r.length === SIZE && r.every(cellOk))
  )
    return false;
  if (!Array.isArray(pieces) || pieces.length !== 3) return false;
  const pieceOk = p =>
    p === null ||
    (p &&
      SHAPE_KEYS.includes(p.shape) &&
      Number.isInteger(p.color) &&
      p.color >= 0 &&
      p.color < COLORS);
  if (!pieces.every(pieceOk) || pieces.every(p => p === null)) return false;
  if (!Number.isInteger(score) || score < 0) return false;
  if (
    game.level !== undefined &&
    !(Number.isInteger(game.level) && game.level >= 0)
  )
    return false;
  return (
    Number.isInteger(game.timeLeft) &&
    game.timeLeft >= 0 &&
    game.timeLeft <= ROUND_SECONDS &&
    typeof game.started === 'boolean'
  );
}
