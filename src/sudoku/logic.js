// Sudoku rules. No phone code here, so it can be tested with plain Node.
//
// A board of size N (4, 6 or 9) is split into boxes (2×2, 2×3 or 3×3). Every
// row, column and box must hold each number 1..N once. Boards are strings of
// N×N characters: '0' for an empty square, else the number.
// The solver keeps each square's possible numbers as bits, for speed.
/* eslint-disable no-bitwise */
import { makeRandom, seedFromKey } from '../logic.js';

export const BOX = { 4: [2, 2], 6: [2, 3], 9: [3, 3] }; // box rows × box columns

// For every square, the other squares in its row, column and box.
const peerCache = {};
export function peers(size) {
  if (peerCache[size]) return peerCache[size];
  const [br, bc] = BOX[size];
  const out = [];
  for (let i = 0; i < size * size; i++) {
    const r = Math.floor(i / size);
    const c = i % size;
    const set = new Set();
    for (let k = 0; k < size; k++) {
      set.add(r * size + k);
      set.add(k * size + c);
    }
    const r0 = r - (r % br);
    const c0 = c - (c % bc);
    for (let a = 0; a < br; a++)
      for (let b = 0; b < bc; b++) set.add((r0 + a) * size + c0 + b);
    set.delete(i);
    out.push([...set]);
  }
  peerCache[size] = out;
  return out;
}

// Rows, columns and boxes, each as a list of squares.
const unitCache = {};
export function units(size) {
  if (unitCache[size]) return unitCache[size];
  const [br, bc] = BOX[size];
  const out = [];
  for (let k = 0; k < size; k++) {
    out.push(Array.from({ length: size }, (_, j) => k * size + j));
    out.push(Array.from({ length: size }, (_, j) => j * size + k));
  }
  for (let r0 = 0; r0 < size; r0 += br) {
    for (let c0 = 0; c0 < size; c0 += bc) {
      const box = [];
      for (let a = 0; a < br; a++)
        for (let b = 0; b < bc; b++) box.push((r0 + a) * size + c0 + b);
      out.push(box);
    }
  }
  unitCache[size] = out;
  return out;
}

// A full, correct board made with the random numbers `rand`.
function fullBoard(size, rand) {
  const p = peers(size);
  const g = Array(size * size).fill(0);
  const fillFrom = i => {
    if (i === g.length) return true;
    const nums = Array.from({ length: size }, (_, k) => k + 1);
    for (let k = nums.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1));
      [nums[k], nums[j]] = [nums[j], nums[k]];
    }
    for (const v of nums) {
      if (p[i].some(j => g[j] === v)) continue;
      g[i] = v;
      if (fillFrom(i + 1)) return true;
    }
    g[i] = 0;
    return false;
  };
  fillFrom(0);
  return g;
}

// True if the board can be finished with simple steps only: a square with one
// possible number, or a number with one possible square in a row, column or box.
// Such a board has exactly one answer, and needs no guessing.
export function solvableBySingles(board, size) {
  const g = board.slice();
  const p = peers(size);
  const us = units(size);
  const can = (i, v) => g[i] === 0 && !p[i].some(j => g[j] === v);
  let progress = true;
  while (progress) {
    progress = false;
    for (let i = 0; i < g.length; i++) {
      if (g[i]) continue;
      const opts = [];
      for (let v = 1; v <= size; v++) if (can(i, v)) opts.push(v);
      if (opts.length === 0) return false;
      if (opts.length === 1) {
        g[i] = opts[0];
        progress = true;
      }
    }
    for (const u of us) {
      for (let v = 1; v <= size; v++) {
        if (u.some(i => g[i] === v)) continue;
        const spots = u.filter(i => can(i, v));
        if (spots.length === 0) return false;
        if (spots.length === 1) {
          g[spots[0]] = v;
          progress = true;
        }
      }
    }
  }
  return g.every(Boolean);
}

// Solving tricks, from easy to hard. A puzzle's difficulty is the hardest
// trick it needs.
//   1 Singles: a square with one possible number, or a number with one
//     possible square in a row, column or box.
//   2 Locked numbers: in a box a number can only go in one row (or column),
//     so it can't go anywhere else in that row; and the other way round.
//   3 Pairs and triples: two squares in a line that can only hold the same two
//     numbers take those two numbers from the rest of the line (also three
//     squares with three numbers, and two numbers that fit only two squares).
//   4 X-wing: a number fits only two squares in each of two rows, in the same
//     two columns, so it can't go elsewhere in those columns (and the same
//     with rows and columns swapped).
export const TRICKS = [
  '',
  'Singles',
  'Locked numbers',
  'Pairs and triples',
  'X-wing',
];

const bitCount = m => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};

// Solves with tricks up to `maxTrick`. Returns { solved, hardest }: hardest is
// the hardest trick that was needed.
export function grade(board, size, maxTrick) {
  const g = board.slice();
  const p = peers(size);
  const us = units(size);
  const rows = us.filter((_, k) => k < 2 * size && k % 2 === 0);
  const cols = us.filter((_, k) => k < 2 * size && k % 2 === 1);
  const boxes = us.slice(2 * size);
  const all = (1 << (size + 1)) - 2; // bits 1..size
  const cand = g.map((v, i) =>
    v ? 0 : p[i].reduce((m, j) => (g[j] ? m & ~(1 << g[j]) : m), all),
  );
  let hardest = 1;
  let broken = false;
  const put = (i, v) => {
    g[i] = v;
    cand[i] = 0;
    for (const j of p[i]) cand[j] &= ~(1 << v);
  };
  // Removes `mask` from square i; true if anything changed.
  const strike = (i, mask) => {
    if (g[i] || !(cand[i] & mask)) return false;
    cand[i] &= ~mask;
    return true;
  };
  const singles = () => {
    let any = false;
    for (let i = 0; i < g.length; i++) {
      if (g[i]) continue;
      if (!cand[i]) {
        broken = true;
        return false;
      }
      if (bitCount(cand[i]) === 1) {
        put(i, Math.log2(cand[i]));
        any = true;
      }
    }
    for (const u of us) {
      for (let v = 1; v <= size; v++) {
        if (u.some(i => g[i] === v)) continue;
        const spots = u.filter(i => cand[i] & (1 << v));
        if (!spots.length) {
          broken = true;
          return false;
        }
        if (spots.length === 1) {
          put(spots[0], v);
          any = true;
        }
      }
    }
    return any;
  };
  const locked = () => {
    let any = false;
    for (const box of boxes) {
      for (let v = 1; v <= size; v++) {
        const spots = box.filter(i => cand[i] & (1 << v));
        if (spots.length < 2) continue;
        for (const lines of [rows, cols]) {
          const line = lines.find(l => spots.every(i => l.includes(i)));
          if (line)
            for (const i of line)
              if (!box.includes(i)) any = strike(i, 1 << v) || any;
        }
      }
    }
    for (const line of [...rows, ...cols]) {
      for (let v = 1; v <= size; v++) {
        const spots = line.filter(i => cand[i] & (1 << v));
        if (spots.length < 2) continue;
        const box = boxes.find(b => spots.every(i => b.includes(i)));
        if (box)
          for (const i of box)
            if (!line.includes(i)) any = strike(i, 1 << v) || any;
      }
    }
    return any;
  };
  const subsets = () => {
    let any = false;
    for (const u of us) {
      const open = u.filter(i => !g[i]);
      // Naked pairs and triples.
      for (const k of [2, 3]) {
        const small = open.filter(i => bitCount(cand[i]) <= k);
        const pick = (start, chosen, mask) => {
          if (chosen.length === k) {
            if (bitCount(mask) === k)
              for (const i of open)
                if (!chosen.includes(i)) any = strike(i, mask) || any;
            return;
          }
          for (let a = start; a < small.length; a++)
            pick(a + 1, [...chosen, small[a]], mask | cand[small[a]]);
        };
        pick(0, [], 0);
      }
      // Hidden pairs: two numbers that fit only the same two squares.
      for (let v = 1; v <= size; v++) {
        const sv = open.filter(i => cand[i] & (1 << v));
        if (sv.length !== 2) continue;
        for (let w = v + 1; w <= size; w++) {
          const sw = open.filter(i => cand[i] & (1 << w));
          if (sw.length === 2 && sw[0] === sv[0] && sw[1] === sv[1]) {
            const keep = (1 << v) | (1 << w);
            for (const i of sv) any = strike(i, ~keep & all) || any;
          }
        }
      }
    }
    return any;
  };
  const xwing = () => {
    let any = false;
    for (const [lines, cross] of [
      [rows, cols],
      [cols, rows],
    ]) {
      for (let v = 1; v <= size; v++) {
        const twos = lines
          .map(l =>
            l.map((i, k) => (cand[i] & (1 << v) ? k : -1)).filter(k => k >= 0),
          )
          .map((ks, li) => ({ ks, li }))
          .filter(x => x.ks.length === 2);
        for (let a = 0; a < twos.length; a++) {
          for (let b = a + 1; b < twos.length; b++) {
            if (
              twos[a].ks[0] !== twos[b].ks[0] ||
              twos[a].ks[1] !== twos[b].ks[1]
            )
              continue;
            for (const k of twos[a].ks) {
              cross[k].forEach((i, li) => {
                if (li !== twos[a].li && li !== twos[b].li)
                  any = strike(i, 1 << v) || any;
              });
            }
          }
        }
      }
    }
    return any;
  };
  const steps = [null, singles, locked, subsets, xwing];
  for (;;) {
    if (g.every(Boolean)) return { solved: true, hardest, grid: g.join('') };
    let moved = false;
    for (let t = 1; t <= maxTrick && !moved; t++) {
      moved = steps[t]();
      if (broken) return { solved: false, hardest };
      if (moved) hardest = Math.max(hardest, t);
    }
    if (!moved) return { solved: false, hardest };
  }
}

// For level n: board size, how many numbers are given at the start (at most),
// the hardest trick allowed, the trick the puzzle must need, and its name.
// Expert allows X-wings, so more numbers can be taken away, but only asks for
// the Hard tricks (puzzles that really need an X-wing are too rare to make).
export function levelSettings(n) {
  if (n <= 3)
    return { size: 4, givens: 9 - n, trick: 1, need: 1, label: 'Starter' }; // 8, 7, 6
  if (n <= 8)
    return { size: 6, givens: 22 - n, trick: 1, need: 1, label: 'Starter' }; // 18 … 14
  if (n <= 14)
    return { size: 9, givens: 49 - n, trick: 1, need: 1, label: 'Easy' }; // 40 … 35
  if (n <= 24)
    return {
      size: 9,
      givens: Math.max(28, 47 - n),
      trick: 2,
      need: 2,
      label: 'Medium',
    }; // 32 … 28
  if (n <= 39)
    return {
      size: 9,
      givens: Math.max(24, 52 - n),
      trick: 3,
      need: 3,
      label: 'Hard',
    }; // 27 … 24
  return { size: 9, givens: 0, trick: 4, need: 3, label: 'Expert' }; // as few as possible
}

const shuffled = (count, rand) => {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let k = order.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [order[k], order[j]] = [order[j], order[k]];
  }
  return order;
};

// The puzzle of level n: { size, solution, givens, trick } (boards as strings).
// Always the same for the same level. Numbers are taken away one by one,
// keeping only removals that leave the board solvable with the level's tricks
// (so it has one answer and needs no guessing). From Medium on, a puzzle must
// really need the level's trick; if one doesn't, another is made.
// Expert puzzles try for this many numbers given, or fewer.
const EXPERT_GIVENS = 23;
const levelCache = new Map();
export function makeLevel(n) {
  if (levelCache.has(n)) return levelCache.get(n);
  const { size, givens: want, trick, need } = levelSettings(n);
  let best = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    // Attempt 0 uses the original seed, so early levels stay as they were.
    const rand = makeRandom(
      seedFromKey(attempt ? `sudoku:${n}:${attempt}` : `sudoku:${n}`),
    );
    const solution = fullBoard(size, rand);
    const board = solution.slice();
    let left = board.length;
    for (const i of shuffled(board.length, rand)) {
      if (left <= want) break;
      const v = board[i];
      board[i] = 0;
      const ok =
        size < 9 || trick === 1
          ? solvableBySingles(board, size)
          : grade(board, size, trick).solved;
      if (ok) left--;
      else board[i] = v;
    }
    const needs =
      size < 9 || trick === 1 ? 1 : grade(board, size, trick).hardest;
    const level = {
      size,
      solution: solution.join(''),
      givens: board.join(''),
      trick: needs,
    };
    // Better: needs the right trick, then (for Expert) fewer numbers given.
    const score = l =>
      Math.min(l.trick, need) * 100 -
      [...l.givens].filter(c => c !== '0').length;
    if (!best || score(level) > score(best)) best = level;
    const enough = want > 0 || left <= EXPERT_GIVENS || attempt >= 15;
    if (best.trick >= need && enough) break;
  }
  levelCache.set(n, best);
  return best;
}

// Stars by mistakes: none 3, one or two 2, more 1.
export const starsFor = mistakes =>
  mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

export const newRound = n => ({
  level: n,
  cells: makeLevel(n).givens,
  notes: {},
  mistakes: 0,
});

export const isDone = (cells, solution) => cells === solution;

// Puts number v in square i. A wrong number is not placed and counts as a
// mistake. A right one also clears that number from the notes of its row,
// column and box.
export function place(round, solution, size, i, v) {
  if (round.cells[i] !== '0') return { round, mistake: false };
  if (String(v) !== solution[i])
    return { round: { ...round, mistakes: round.mistakes + 1 }, mistake: true };
  const cells = round.cells.slice(0, i) + v + round.cells.slice(i + 1);
  const notes = { ...round.notes };
  delete notes[i];
  for (const j of peers(size)[i]) {
    if (notes[j]?.includes(String(v))) {
      const left = notes[j].replace(String(v), '');
      if (left) notes[j] = left;
      else delete notes[j];
    }
  }
  return { round: { ...round, cells, notes }, mistake: false };
}

// Adds or removes the small note v in an empty square.
export function toggleNote(round, i, v) {
  if (round.cells[i] !== '0') return round;
  const now = round.notes[i] ?? '';
  const s = String(v);
  const next = now.includes(s)
    ? now.replace(s, '')
    : [...now, s].sort().join('');
  const notes = { ...round.notes };
  if (next) notes[i] = next;
  else delete notes[i];
  return { ...round, notes };
}

// How many of each number are still to be placed (index 1..size).
export function remaining(cells, size) {
  const left = Array(size + 1).fill(size);
  for (const ch of cells) if (ch !== '0') left[Number(ch)]--;
  return left;
}

// Checks a saved round, so damaged data can't crash the app.
export function validRound(round) {
  if (!round || typeof round !== 'object') return false;
  const { level, cells, notes, mistakes } = round;
  if (
    !Number.isInteger(level) ||
    level < 1 ||
    !Number.isInteger(mistakes) ||
    mistakes < 0
  )
    return false;
  const { size, solution, givens } = makeLevel(level);
  if (typeof cells !== 'string' || cells.length !== size * size) return false;
  for (let i = 0; i < cells.length; i++) {
    if (givens[i] !== '0' && cells[i] !== givens[i]) return false;
    if (cells[i] !== '0' && cells[i] !== solution[i]) return false;
  }
  if (!notes || typeof notes !== 'object' || Array.isArray(notes)) return false;
  return Object.entries(notes).every(
    ([k, v]) =>
      Number.isInteger(Number(k)) &&
      Number(k) >= 0 &&
      Number(k) < cells.length &&
      typeof v === 'string' &&
      /^[1-9]*$/.test(v),
  );
}
