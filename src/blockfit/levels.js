// Block Fit levels: each has star targets, a clock and grey "stone" blocks
// already on the board. Stones sit in the same squares every time a level is
// played (the shapes dealt are still random). No phone code here.
import { makeRandom, seedFromKey } from '../logic.js';
import { SIZE, STONE, dealPieces, emptyGrid } from './logic.js';

// Targets, seconds and stones for level `n` (1, 2, 3 …).
export function levelGoal(n) {
  if (n <= 3) return { targets: [30, 60, 90], seconds: 120, stones: 0 };
  if (n <= 6)
    return { targets: [40, 80, 120], seconds: 120, stones: 6 + 2 * (n - 4) };
  if (n <= 10)
    return { targets: [50, 90, 130], seconds: 105, stones: 10 + (n - 7) };
  // From level 11 the targets keep rising slowly (up to a limit) and the board gets busier.
  const k = n - 10;
  return {
    targets: [
      Math.min(50 + 2 * k, 80),
      Math.min(90 + 3 * k, 130),
      Math.min(130 + 4 * k, 180),
    ],
    seconds: Math.max(90, 105 - k),
    stones: Math.min(13 + k, 20),
  };
}

// The starting board: stones scattered so no row or column is nearly full.
export function levelGrid(n) {
  const grid = emptyGrid();
  const { stones } = levelGoal(n);
  const rand = makeRandom(seedFromKey(`blockfit-level:${n}`));
  const rows = Array(SIZE).fill(0);
  const cols = Array(SIZE).fill(0);
  let placed = 0;
  for (let tries = 0; placed < stones && tries < 500; tries++) {
    const r = Math.floor(rand() * SIZE);
    const c = Math.floor(rand() * SIZE);
    if (grid[r][c] !== -1 || rows[r] >= 4 || cols[c] >= 4) continue;
    grid[r][c] = STONE;
    rows[r]++;
    cols[c]++;
    placed++;
  }
  return grid;
}

// A fresh round of level `n`.
export function newLevelGame(n, rand = Math.random) {
  const grid = levelGrid(n);
  return {
    level: n,
    grid,
    pieces: dealPieces(grid, rand),
    score: 0,
    timeLeft: levelGoal(n).seconds,
    started: false,
  };
}
