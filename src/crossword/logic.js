// Crossword rules. No phone code here, so it can be tested with plain Node.
//
// A level is a small crossword built from the word list: words cross each
// other on shared letters, and no two words touch side by side except where
// they cross. Boards are strings of rows×cols characters: '.' is a black
// square, a letter is part of a word. The player's board uses '_' for an
// empty letter square.
import { makeRandom, seedFromKey } from '../logic.js';
import { WORDS } from './words.js';

// How many words, the largest board side and the longest word, for level n.
export function levelSettings(n) {
  const count = Math.min(4 + Math.floor((n - 1) / 2), 12); // 4, 4, 5, 5, 6 … 12
  const maxSize = n <= 4 ? 7 : n <= 12 ? 9 : 10;
  const maxLen = n <= 4 ? 5 : n <= 12 ? 6 : 7;
  return { count, maxSize, maxLen };
}

// Tries to build a crossword of `count` words with the random numbers `rand`.
// Returns the placed words: { word, clue, r, c, dir } (dir 'across' or 'down').
function build(rand, count, maxSize, maxLen) {
  const pool = WORDS.filter(w => w.word.length >= 3 && w.word.length <= maxLen);
  for (let k = pool.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [pool[k], pool[j]] = [pool[j], pool[k]];
  }
  const letters = new Map(); // "r,c" -> letter
  const dirsAt = new Map(); // "r,c" -> Set of directions using it
  const placed = [];
  const box = { r0: 0, r1: 0, c0: 0, c1: 0 };
  const key = (r, c) => `${r},${c}`;
  const step = dir => (dir === 'across' ? [0, 1] : [1, 0]);

  // How many letters this placement would share, or -1 if it is not allowed.
  const check = (word, r, c, dir) => {
    const [dr, dc] = step(dir);
    const len = word.length;
    if (
      letters.has(key(r - dr, c - dc)) ||
      letters.has(key(r + dr * len, c + dc * len))
    )
      return -1;
    const r0 = Math.min(box.r0, r);
    const c0 = Math.min(box.c0, c);
    const r1 = Math.max(box.r1, r + dr * (len - 1));
    const c1 = Math.max(box.c1, c + dc * (len - 1));
    if (placed.length && (r1 - r0 + 1 > maxSize || c1 - c0 + 1 > maxSize))
      return -1;
    let shared = 0;
    for (let k = 0; k < len; k++) {
      const rr = r + dr * k;
      const cc = c + dc * k;
      const ch = letters.get(key(rr, cc));
      if (ch) {
        if (ch !== word[k] || dirsAt.get(key(rr, cc)).has(dir)) return -1;
        shared++;
      } else if (
        letters.has(key(rr + dc, cc + dr)) ||
        letters.has(key(rr - dc, cc - dr))
      ) {
        return -1; // would touch another word side by side
      }
    }
    return shared === len ? -1 : shared;
  };
  const put = (entry, r, c, dir) => {
    const [dr, dc] = step(dir);
    for (let k = 0; k < entry.word.length; k++) {
      const kk = key(r + dr * k, c + dc * k);
      letters.set(kk, entry.word[k]);
      if (!dirsAt.has(kk)) dirsAt.set(kk, new Set());
      dirsAt.get(kk).add(dir);
    }
    box.r0 = Math.min(box.r0, r);
    box.c0 = Math.min(box.c0, c);
    box.r1 = Math.max(box.r1, r + dr * (entry.word.length - 1));
    box.c1 = Math.max(box.c1, c + dc * (entry.word.length - 1));
    placed.push({ ...entry, r, c, dir });
  };

  // The first word goes across; each next word must cross one already placed.
  const first = pool
    .slice(0, 6)
    .reduce((a, b) => (b.word.length > a.word.length ? b : a));
  put(first, 0, 0, 'across');
  const used = new Set([first.word]);
  for (const entry of pool) {
    if (placed.length >= count) break;
    if (used.has(entry.word)) continue;
    let best = null;
    for (const [kk, ch] of letters) {
      const [r, c] = kk.split(',').map(Number);
      for (let k = 0; k < entry.word.length; k++) {
        if (entry.word[k] !== ch) continue;
        for (const dir of ['across', 'down']) {
          if (dirsAt.get(kk).has(dir)) continue;
          const [dr, dc] = step(dir);
          const sr = r - dr * k;
          const sc = c - dc * k;
          const shared = check(entry.word, sr, sc, dir);
          if (shared < 1) continue;
          const score = shared * 10 + rand();
          if (!best || score > best.score) best = { score, r: sr, c: sc, dir };
        }
      }
    }
    if (best) {
      put(entry, best.r, best.c, best.dir);
      used.add(entry.word);
    }
  }
  return { placed, box };
}

// The crossword of level n: { rows, cols, solution, words }. Each word has
// { num, dir, word, clue, cells } where cells are square numbers in order.
// Always the same for the same level.
const levelCache = new Map();
export function makeLevel(n) {
  if (levelCache.has(n)) return levelCache.get(n);
  const { count, maxSize, maxLen } = levelSettings(n);
  let best = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    const res = build(
      makeRandom(seedFromKey(`crossword:${n}:${attempt}`)),
      count,
      maxSize,
      maxLen,
    );
    if (!best || res.placed.length > best.placed.length) best = res;
    if (res.placed.length >= count) break;
  }
  const { placed, box } = best;
  const rows = box.r1 - box.r0 + 1;
  const cols = box.c1 - box.c0 + 1;
  const sol = Array(rows * cols).fill('.');
  const words = placed.map(p => {
    const [dr, dc] = p.dir === 'across' ? [0, 1] : [1, 0];
    const cells = [];
    for (let k = 0; k < p.word.length; k++) {
      const i = (p.r - box.r0 + dr * k) * cols + (p.c - box.c0 + dc * k);
      sol[i] = p.word[k];
      cells.push(i);
    }
    return { dir: p.dir, word: p.word, clue: p.clue, cells };
  });
  // Numbers go on starting squares, left to right, top to bottom.
  const starts = [...new Set(words.map(w => w.cells[0]))].sort((a, b) => a - b);
  for (const w of words) w.num = starts.indexOf(w.cells[0]) + 1;
  words.sort((a, b) =>
    a.dir === b.dir ? a.num - b.num : a.dir === 'across' ? -1 : 1,
  );
  const level = { rows, cols, solution: sol.join(''), words };
  levelCache.set(n, level);
  return level;
}

// Stars by mistakes: none 3, one or two 2, more 1.
export const starsFor = mistakes =>
  mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

export const newRound = n => ({
  level: n,
  cells: makeLevel(n).solution.replace(/[A-Z]/g, '_'),
  mistakes: 0,
});

export const isDone = cells => !cells.includes('_');

// Puts letter L in square i. A wrong letter is not placed and counts as a mistake.
export function enter(round, solution, i, L) {
  if (round.cells[i] !== '_') return { round, mistake: false };
  if (solution[i] !== L)
    return { round: { ...round, mistakes: round.mistakes + 1 }, mistake: true };
  return {
    round: {
      ...round,
      cells: round.cells.slice(0, i) + L + round.cells.slice(i + 1),
    },
    mistake: false,
  };
}

// The words that use square i (one or two).
export const wordsAt = (words, i) => words.filter(w => w.cells.includes(i));

export const wordDone = (cells, w) => w.cells.every(i => cells[i] !== '_');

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
  const { solution } = makeLevel(level);
  if (typeof cells !== 'string' || cells.length !== solution.length)
    return false;
  for (let i = 0; i < cells.length; i++) {
    const ok =
      solution[i] === '.'
        ? cells[i] === '.'
        : cells[i] === '_' || cells[i] === solution[i];
    if (!ok) return false;
  }
  return true;
}
