// Pixel Logic rules. No phone code here, so it can be tested with plain Node.
//
// A picture is a size×size grid of filled (#) and empty (.) squares. Each row
// and column has a clue: the lengths of its runs of filled squares, in order.
// The player fills squares from the clues; the board is kept as a string with
// one character per square: '.' unknown, '#' filled, 'x' marked empty.
import { makeRandom, seedFromKey } from '../logic.js';

// Hand-made pictures for the first levels.
const PICTURES = [
  { name: 'a heart', rows: ['.#.#.', '#####', '#####', '.###.', '..#..'] },
  { name: 'an arrow', rows: ['..#..', '.###.', '#.#.#', '..#..', '..#..'] },
  { name: 'a house', rows: ['..#..', '.###.', '#####', '#...#', '#.#.#'] },
  {
    name: 'a smiley face',
    rows: ['.###.', '#.#.#', '#####', '#...#', '.###.'],
  },
  {
    name: 'a tree',
    rows: [
      '...##...',
      '..####..',
      '.######.',
      '..####..',
      '.######.',
      '########',
      '...##...',
      '...##...',
    ],
  },
  {
    name: 'a cat',
    rows: [
      '#......#',
      '##....##',
      '########',
      '#.#..#.#',
      '########',
      '#..##..#',
      '.######.',
      '..####..',
    ],
  },
  {
    name: 'a star',
    rows: [
      '...##...',
      '...##...',
      '########',
      '.######.',
      '..####..',
      '..####..',
      '.##..##.',
      '.#....#.',
    ],
  },
  {
    name: 'a boat',
    rows: [
      '...#....',
      '...##...',
      '...###..',
      '...####.',
      '...#....',
      '########',
      '.######.',
      '..####..',
    ],
  },
  {
    name: 'a mushroom',
    rows: [
      '..####..',
      '.##..##.',
      '########',
      '#.####.#',
      '...##...',
      '...##...',
      '..####..',
      '........',
    ],
  },
  {
    name: 'an umbrella',
    rows: [
      '...##...',
      '.######.',
      '########',
      '########',
      '...#....',
      '...#....',
      '.#.#....',
      '..##....',
    ],
  },
];

// Clue of one line (array of booleans): run lengths, or [0] for an empty line.
export function lineClue(line) {
  const runs = [];
  let n = 0;
  for (const f of line) {
    if (f) n++;
    else if (n) {
      runs.push(n);
      n = 0;
    }
  }
  if (n) runs.push(n);
  return runs.length ? runs : [0];
}

export const rowsOf = (sol, size) =>
  Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (__, c) => sol[r * size + c]),
  );
export const colsOf = (sol, size) =>
  Array.from({ length: size }, (_, c) =>
    Array.from({ length: size }, (__, r) => sol[r * size + c]),
  );

export function cluesFor(sol, size) {
  return {
    rows: rowsOf(sol, size).map(lineClue),
    cols: colsOf(sol, size).map(lineClue),
  };
}

// Line solving: given a clue and what is known (1 filled, 0 empty, null unknown),
// returns what every placement that fits agrees on, or null if none fits.
function solveLine(clue, known) {
  const len = known.length;
  const runs = clue[0] === 0 ? [] : clue;
  let agree = null;
  const cur = Array(len).fill(0);
  const place = (k, start) => {
    if (k === runs.length) {
      for (let i = start; i < len; i++) if (known[i] === 1) return;
      if (!agree) agree = cur.slice();
      else
        for (let i = 0; i < len; i++) if (agree[i] !== cur[i]) agree[i] = null;
      return;
    }
    const rest = runs.slice(k + 1).reduce((a, b) => a + b + 1, 0);
    for (let s = start; s + runs[k] + rest <= len; s++) {
      if (known[s - 1] === 1 && s > start) break; // a filled square was skipped
      let ok = true;
      for (let i = s; i < s + runs[k]; i++) if (known[i] === 0) ok = false;
      if (s + runs[k] < len && known[s + runs[k]] === 1) ok = false;
      for (let i = start; i < s; i++) if (known[i] === 1) ok = false;
      if (!ok) continue;
      for (let i = s; i < s + runs[k]; i++) cur[i] = 1;
      place(k + 1, s + runs[k] + 1);
      for (let i = s; i < s + runs[k]; i++) cur[i] = 0;
    }
  };
  place(0, 0);
  return agree;
}

// True if the clues alone lead to the picture, one line at a time (no guessing).
export function lineSolvable(sol, size) {
  const { rows, cols } = cluesFor(sol, size);
  const grid = Array(size * size).fill(null);
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < size; r++) {
      const idx = Array.from({ length: size }, (_, c) => r * size + c);
      const res = solveLine(
        rows[r],
        idx.map(i => grid[i]),
      );
      if (!res) return false;
      idx.forEach((i, k) => {
        if (res[k] !== null && grid[i] === null) {
          grid[i] = res[k];
          changed = true;
        }
      });
    }
    for (let c = 0; c < size; c++) {
      const idx = Array.from({ length: size }, (_, r) => r * size + c);
      const res = solveLine(
        cols[c],
        idx.map(i => grid[i]),
      );
      if (!res) return false;
      idx.forEach((i, k) => {
        if (res[k] !== null && grid[i] === null) {
          grid[i] = res[k];
          changed = true;
        }
      });
    }
  }
  return grid.every((v, i) => v === (sol[i] ? 1 : 0));
}

// A made-up picture for later levels: mirrored left to right, so it looks
// like a pattern, and always solvable from the clues.
function patternFor(n, size) {
  for (let attempt = 0; ; attempt++) {
    const rand = makeRandom(seedFromKey(`pixel:${n}:${attempt}`));
    const half = Math.ceil(size / 2);
    const sol = Array(size * size).fill(false);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < half; c++) {
        const f = rand() < 0.58;
        sol[r * size + c] = f;
        sol[r * size + size - 1 - c] = f;
      }
    }
    if (lineSolvable(sol, size)) return sol;
  }
}

// The picture of level n: { size, name, sol } where sol[i] is true if filled.
export function levelPicture(n) {
  const pic = PICTURES[n - 1];
  if (pic) {
    const size = pic.rows.length;
    return {
      size,
      name: pic.name,
      sol: pic.rows
        .join('')
        .split('')
        .map(ch => ch === '#'),
    };
  }
  const size = n <= 15 ? 8 : 10;
  return {
    size,
    name: `pattern ${n - PICTURES.length}`,
    sol: patternFor(n, size),
  };
}

export const filledCount = sol => sol.filter(Boolean).length;
export const isDone = (cells, sol) =>
  sol.every((f, i) => !f || cells[i] === '#');

// Stars by mistakes: none 3, one or two 2, more 1.
export const starsFor = mistakes =>
  mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

export const newRound = n => ({
  level: n,
  cells: '.'.repeat(levelPicture(n).size ** 2),
  mistakes: 0,
});

// Fills square i. Returns { cells, mistake }; a wrong fill is marked 'x' and
// counts as a mistake. Full rows and columns get their other squares marked.
export function fill(cells, sol, size, i) {
  if (cells[i] !== '.') return { cells, mistake: false };
  const a = cells.split('');
  if (!sol[i]) {
    a[i] = 'x';
    return { cells: a.join(''), mistake: true };
  }
  a[i] = '#';
  const r = Math.floor(i / size);
  const c = i % size;
  const rowIdx = Array.from({ length: size }, (_, k) => r * size + k);
  const colIdx = Array.from({ length: size }, (_, k) => k * size + c);
  for (const idx of [rowIdx, colIdx]) {
    if (idx.every(j => !sol[j] || a[j] === '#'))
      idx.forEach(j => a[j] === '.' && (a[j] = 'x'));
  }
  return { cells: a.join(''), mistake: false };
}

// Marks square i empty (or clears a mark). Filled squares stay.
export function mark(cells, i, on) {
  if (cells[i] === '#') return cells;
  const a = cells.split('');
  a[i] = on ? 'x' : '.';
  return a.join('');
}

// The square a hint fills: the first filled square of the picture not yet found.
export const hintSquare = (cells, sol) =>
  sol.findIndex((f, i) => f && cells[i] !== '#');

// A row or column is done when all its filled squares are found.
export const lineDone = (cells, sol, idx) =>
  idx.every(j => !sol[j] || cells[j] === '#');

// Checks a saved round, so damaged data can't crash the app.
export function validRound(round) {
  if (!round || typeof round !== 'object') return false;
  const { level, cells, mistakes } = round;
  if (
    !Number.isInteger(level) ||
    level < 1 ||
    !Number.isInteger(mistakes) ||
    mistakes < 0
  )
    return false;
  const { size, sol } = levelPicture(level);
  return (
    typeof cells === 'string' &&
    cells.length === size * size &&
    /^[.#x]*$/.test(cells) &&
    sol.every((f, i) => f || cells[i] !== '#')
  );
}
