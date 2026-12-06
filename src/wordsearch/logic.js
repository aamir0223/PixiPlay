// Word Search rules. No phone code here, so it can be tested with plain Node.
//
// A level is a square grid of letters with a few hidden words. Early levels
// hide words only left to right and top to bottom; later ones add diagonals
// and backwards words. The player swipes across the letters of a word.
// Squares are numbered 0 … size×size−1, row by row.
import { makeRandom, seedFromKey } from '../logic.js';
import { THEMES } from './words.js';

const RIGHT = [0, 1];
const DOWN = [1, 0];
const DIAG = [1, 1];
const LEFT = [0, -1];
const UP = [-1, 0];
const DIAG_UP = [-1, 1];
const DIAG_BACK = [1, -1];
const DIAG_UP_BACK = [-1, -1];
const ALL_DIRS = [
  RIGHT,
  DOWN,
  DIAG,
  LEFT,
  UP,
  DIAG_UP,
  DIAG_BACK,
  DIAG_UP_BACK,
];

// Board size, word count and the directions words may run, for level n.
export function levelSettings(n) {
  const size = n <= 3 ? 6 : n <= 7 ? 7 : n <= 12 ? 8 : n <= 20 ? 9 : 10;
  const count = Math.min(3 + Math.floor((n - 1) / 2), 10); // 3, 3, 4, 4, 5 … 10
  const dirs =
    n <= 3
      ? [RIGHT, DOWN]
      : n <= 8
      ? [RIGHT, DOWN, DIAG]
      : n <= 14
      ? [RIGHT, DOWN, DIAG, LEFT, UP]
      : ALL_DIRS;
  return { size, count, dirs };
}

const levelCache = new Map();

// How many times `word` can be read in the grid, going any of 8 ways.
function occurrences(grid, size, word) {
  let found = 0;
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++)
      for (const [dr, dc] of ALL_DIRS) {
        let k = 0;
        while (k < word.length) {
          const rr = r + dr * k;
          const cc = c + dc * k;
          if (
            rr < 0 ||
            cc < 0 ||
            rr >= size ||
            cc >= size ||
            grid[rr * size + cc] !== word[k]
          )
            break;
          k++;
        }
        if (k === word.length) found++;
      }
  return found;
}

// Builds level n. The same n always gives the same puzzle.
// Returns { size, theme, grid, words: [{ word, cells }] } with words in
// alphabetical order and `cells` the squares each word covers.
export function makeLevel(n) {
  if (levelCache.has(n)) return levelCache.get(n);
  const { size, count, dirs } = levelSettings(n);
  const theme = THEMES[(n - 1) % THEMES.length];
  const pool = theme.words.filter(w => w.length <= size);
  const want = Math.min(count, pool.length);
  const rand = makeRandom(seedFromKey(`wordsearch-${n}`));
  const pick = list => list[Math.floor(rand() * list.length)];
  const A = 'A'.charCodeAt(0);

  let result = null;
  for (let attempt = 0; attempt < 300 && !result; attempt++) {
    const words = [...pool];
    for (let k = words.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1));
      [words[k], words[j]] = [words[j], words[k]];
    }
    // Longest words first, so they find room.
    const chosen = words.slice(0, want).sort((a, b) => b.length - a.length);
    const letters = new Array(size * size).fill('');
    const placed = [];
    let ok = true;
    for (const word of chosen) {
      let spot = null;
      for (let t = 0; t < 120 && !spot; t++) {
        const [dr, dc] = pick(dirs);
        const r = Math.floor(rand() * size);
        const c = Math.floor(rand() * size);
        const er = r + dr * (word.length - 1);
        const ec = c + dc * (word.length - 1);
        if (er < 0 || ec < 0 || er >= size || ec >= size) continue;
        const cells = [];
        let fits = true;
        for (let k = 0; k < word.length && fits; k++) {
          const i = (r + dr * k) * size + (c + dc * k);
          if (letters[i] && letters[i] !== word[k]) fits = false;
          cells.push(i);
        }
        if (fits) spot = cells;
      }
      if (!spot) {
        ok = false;
        break;
      }
      spot.forEach((i, k) => (letters[i] = word[k]));
      placed.push({ word, cells: spot });
    }
    if (!ok) continue;
    // Fill the rest with random letters, until no word can be read twice.
    for (let fill = 0; fill < 40 && !result; fill++) {
      const grid = letters
        .map(ch => ch || String.fromCharCode(A + Math.floor(rand() * 26)))
        .join('');
      if (placed.every(p => occurrences(grid, size, p.word) === 1))
        result = {
          size,
          theme: theme.name,
          grid,
          words: [...placed].sort((a, b) => (a.word < b.word ? -1 : 1)),
        };
    }
  }
  if (!result) throw new Error(`Word Search level ${n} could not be built`);
  levelCache.set(n, result);
  return result;
}

// The squares along the straight line from square a towards square p,
// snapped to the nearest of the 8 directions and kept inside the board.
export function lineTo(size, a, p) {
  const ra = Math.floor(a / size);
  const ca = a % size;
  const dr = Math.floor(p / size) - ra;
  const dc = (p % size) - ca;
  if (dr === 0 && dc === 0) return [a];
  const turn = Math.round(Math.atan2(dr, dc) / (Math.PI / 4));
  const sr = Math.round(Math.sin((turn * Math.PI) / 4));
  const sc = Math.round(Math.cos((turn * Math.PI) / 4));
  const len =
    sr !== 0 && sc !== 0
      ? Math.round((Math.abs(dr) + Math.abs(dc)) / 2)
      : Math.max(Math.abs(dr), Math.abs(dc));
  const cells = [];
  for (let k = 0; k <= len; k++) {
    const r = ra + sr * k;
    const c = ca + sc * k;
    if (r < 0 || c < 0 || r >= size || c >= size) break;
    cells.push(r * size + c);
  }
  return cells;
}

export const spell = (grid, cells) => cells.map(i => grid[i]).join('');

// Stars by wrong tries: up to 2 → 3, up to 5 → 2, more → 1.
export const starsFor = mistakes => (mistakes <= 2 ? 3 : mistakes <= 5 ? 2 : 1);

export const newRound = n => ({ level: n, found: [], mistakes: 0, hints: [] });

export const isDone = (round, puzzle) =>
  round.found.length === puzzle.words.length;

// The player swiped over `cells`. Returns the new round and what happened:
// 'found' (a new word, with its number in `word`), 'again' (a word that was
// already found), 'wrong' (counts as a mistake) or 'none' (just one square).
export function select(round, puzzle, cells) {
  if (cells.length < 2) return { round, result: 'none' };
  const text = spell(puzzle.grid, cells);
  const back = [...text].reverse().join('');
  const hit = puzzle.words.findIndex(w => w.word === text || w.word === back);
  if (hit < 0) {
    return {
      round: { ...round, mistakes: round.mistakes + 1 },
      result: 'wrong',
    };
  }
  if (round.found.includes(hit)) return { round, result: 'again', word: hit };
  return {
    round: { ...round, found: [...round.found, hit] },
    result: 'found',
    word: hit,
  };
}

// A hint points at the first square of a word that is still hidden.
// Returns null when every word is found or already has a hint.
export function hint(round, puzzle) {
  const w = puzzle.words.findIndex(
    (_, i) => !round.found.includes(i) && !round.hints.includes(i),
  );
  if (w < 0) return null;
  return { round: { ...round, hints: [...round.hints, w] }, word: w };
}

const validIndexes = (list, max) =>
  Array.isArray(list) &&
  list.every(i => Number.isInteger(i) && i >= 0 && i < max) &&
  new Set(list).size === list.length;

// Checks a saved round, so damaged data can't crash the app.
export function validRound(round) {
  if (!round || typeof round !== 'object') return false;
  const { level, found, mistakes, hints } = round;
  if (
    !Number.isInteger(level) ||
    level < 1 ||
    !Number.isInteger(mistakes) ||
    mistakes < 0
  )
    return false;
  const max = makeLevel(level).words.length;
  return validIndexes(found, max) && validIndexes(hints, max);
}
