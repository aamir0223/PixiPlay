// Chess rules and a small computer player. Pure functions, no React.
//
// The board is 64 squares, row 0 at the top (black's side). White pieces are
// capital letters (PNBRQK), black ones small, and '' is an empty square.
//
// game = { board, turn: 'w'|'b', castle: 'KQkq', ep, half, seen, last, cpu }
//   ep    the square a pawn may be taken "in passing", or -1
//   half  moves since the last capture or pawn move (50 each side is a draw)
//   seen  earlier positions since then, to spot a threefold repeat
//   cpu   null for two players, or the computer's level (it plays black)

export const CPU_LEVELS = [
  { key: 'easy', name: 'Easy', coins: 10 },
  { key: 'medium', name: 'Medium', coins: 20 },
  { key: 'hard', name: 'Hard', coins: 30 },
];

const START =
  'rnbqkbnr' + 'pppppppp' + '        '.repeat(4) + 'PPPPPPPP' + 'RNBQKBNR';

export const sideOf = p =>
  p === '' ? null : p === p.toUpperCase() ? 'w' : 'b';
const other = side => (side === 'w' ? 'b' : 'w');
const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

/** @param {string|null} [cpu] */
export function newGame(cpu = null) {
  return {
    board: [...START].map(p => (p === ' ' ? '' : p)),
    turn: 'w',
    castle: 'KQkq',
    ep: -1,
    half: 0,
    seen: [],
    last: null,
    cpu,
  };
}

const KNIGHT = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];
const DIAGONAL = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];
const STRAIGHT = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const AROUND = [...DIAGONAL, ...STRAIGHT];

// Is this square attacked by a piece of side `by`?
export function attacked(board, sq, by) {
  const r = sq >> 3;
  const c = sq & 7;
  const mine = p => (by === 'w' ? p.toUpperCase() : p);
  const at = (rr, cc) => (on(rr, cc) ? board[rr * 8 + cc] : null);
  const pawnRow = by === 'w' ? r + 1 : r - 1;
  if (at(pawnRow, c - 1) === mine('p') || at(pawnRow, c + 1) === mine('p'))
    return true;
  for (const [dr, dc] of KNIGHT)
    if (at(r + dr, c + dc) === mine('n')) return true;
  for (const [dr, dc] of AROUND)
    if (at(r + dr, c + dc) === mine('k')) return true;
  for (const [dirs, slider] of [
    [DIAGONAL, mine('b')],
    [STRAIGHT, mine('r')],
  ])
    for (const [dr, dc] of dirs)
      for (let k = 1; on(r + dr * k, c + dc * k); k++) {
        const p = board[(r + dr * k) * 8 + c + dc * k];
        if (p === '') continue;
        if (p === slider || p === mine('q')) return true;
        break;
      }
  return false;
}

export function inCheck(game, side = game.turn) {
  const king = game.board.indexOf(side === 'w' ? 'K' : 'k');
  return king >= 0 && attacked(game.board, king, other(side));
}

// Moves a piece could make, before checking that its own king stays safe.
function reach(game, from) {
  const { board } = game;
  const piece = board[from];
  const side = sideOf(piece);
  const r = from >> 3;
  const c = from & 7;
  const moves = [];
  const add = (to, extra) => moves.push({ from, to, ...extra });
  const free = (rr, cc) => on(rr, cc) && sideOf(board[rr * 8 + cc]) !== side;
  const type = piece.toLowerCase();

  if (type === 'p') {
    const step = side === 'w' ? -1 : 1;
    const last = side === 'w' ? 0 : 7;
    const push = (to, extra) => {
      if (to >> 3 !== last) return add(to, extra);
      for (const promo of 'qrbn') add(to, { ...extra, promo });
    };
    if (board[(r + step) * 8 + c] === '') {
      push((r + step) * 8 + c);
      const home = side === 'w' ? 6 : 1;
      if (r === home && board[(r + 2 * step) * 8 + c] === '')
        add((r + 2 * step) * 8 + c, { double: true });
    }
    for (const dc of [-1, 1]) {
      if (!on(r + step, c + dc)) continue;
      const to = (r + step) * 8 + c + dc;
      if (sideOf(board[to]) === other(side)) push(to);
      else if (to === game.ep) add(to, { passing: true });
    }
    return moves;
  }

  if (type === 'n' || type === 'k') {
    for (const [dr, dc] of type === 'n' ? KNIGHT : AROUND)
      if (free(r + dr, c + dc)) add((r + dr) * 8 + c + dc);
  } else {
    const dirs = type === 'b' ? DIAGONAL : type === 'r' ? STRAIGHT : AROUND;
    for (const [dr, dc] of dirs)
      for (let k = 1; free(r + dr * k, c + dc * k); k++) {
        const to = (r + dr * k) * 8 + c + dc * k;
        add(to);
        if (board[to] !== '') break;
      }
  }

  // Castling: the king steps two squares toward a rook that has not moved.
  const home = side === 'w' ? 60 : 4;
  if (type === 'k' && from === home && !attacked(board, home, other(side))) {
    const rook = side === 'w' ? 'R' : 'r';
    const may = letter =>
      game.castle.includes(side === 'w' ? letter : letter.toLowerCase());
    const clear = list => list.every(d => board[home + d] === '');
    const safe = list =>
      list.every(d => !attacked(board, home + d, other(side)));
    if (may('K') && board[home + 3] === rook && clear([1, 2]) && safe([1, 2]))
      add(home + 2, { castle: [home + 3, home + 1] });
    if (
      may('Q') &&
      board[home - 4] === rook &&
      clear([-1, -2, -3]) &&
      safe([-1, -2])
    )
      add(home - 2, { castle: [home - 4, home - 1] });
  }
  return moves;
}

function apply(game, m, quick) {
  const board = game.board.slice();
  const piece = board[m.from];
  const side = sideOf(piece);
  const taken = board[m.to];
  board[m.from] = '';
  board[m.to] = m.promo
    ? side === 'w'
      ? m.promo.toUpperCase()
      : m.promo
    : piece;
  if (m.passing) board[m.to + (side === 'w' ? 8 : -8)] = '';
  if (m.castle) {
    board[m.castle[1]] = board[m.castle[0]];
    board[m.castle[0]] = '';
  }
  // A king or rook that moved, or a rook that was taken, can't castle any more.
  let { castle } = game;
  for (const [sq, lost] of [
    [60, 'KQ'],
    [4, 'kq'],
    [63, 'K'],
    [56, 'Q'],
    [7, 'k'],
    [0, 'q'],
  ])
    if (m.from === sq || m.to === sq)
      castle = [...castle].filter(x => !lost.includes(x)).join('');
  const fresh = taken !== '' || m.passing || piece.toLowerCase() === 'p';
  return {
    ...game,
    board,
    turn: other(game.turn),
    castle,
    ep: m.double ? (m.from + m.to) / 2 : -1,
    half: fresh ? 0 : game.half + 1,
    seen: quick ? game.seen : fresh ? [] : [...game.seen, positionKey(game)],
    last: [m.from, m.to],
  };
}

const positionKey = g =>
  `${g.board.map(p => p || '.').join('')}${g.turn}${g.castle}${g.ep}`;

// Every legal move of the side to play (or of one square).
export function legalMoves(game, from) {
  const squares = from === undefined ? game.board.map((_, i) => i) : [from];
  const list = [];
  for (const sq of squares) {
    if (sideOf(game.board[sq]) !== game.turn) continue;
    for (const m of reach(game, sq))
      if (!inCheck(apply(game, m, true), game.turn)) list.push(m);
  }
  return list;
}

// The game after moving from one square to another, or null if not allowed.
export function move(game, from, to, promo = 'q') {
  const m = legalMoves(game, from).find(
    x => x.to === to && (!x.promo || x.promo === promo),
  );
  return m ? apply(game, m) : null;
}

function tooFewPieces(board) {
  const rest = board.filter(p => p && p.toLowerCase() !== 'k');
  return rest.length === 0 || (rest.length === 1 && /[bn]/i.test(rest[0]));
}

// 'play', 'check', 'mate', 'stalemate' or 'draw'.
export function status(game) {
  const check = inCheck(game);
  if (legalMoves(game).length === 0) return check ? 'mate' : 'stalemate';
  if (tooFewPieces(game.board) || game.half >= 100) return 'draw';
  const key = positionKey(game);
  if (game.seen.filter(k => k === key).length >= 2) return 'draw';
  return check ? 'check' : 'play';
}

export const isOver = game =>
  ['mate', 'stalemate', 'draw'].includes(status(game));

// ── The computer ────────────────────────────────────────────────────────────
const WORTH = { p: 100, n: 310, b: 330, r: 500, q: 900, k: 0 };

// Material, plus a little for standing near the middle and pushing pawns.
function value(game) {
  let total = 0;
  game.board.forEach((p, i) => {
    if (!p) return;
    const type = p.toLowerCase();
    const r = i >> 3;
    const c = i & 7;
    const middle = 7 - Math.abs(r - 3.5) - Math.abs(c - 3.5);
    let v = WORTH[type];
    if (type === 'n' || type === 'b') v += middle * 6;
    if (type === 'p') v += (p === 'P' ? 6 - r : r - 1) * 5 + middle * 2;
    if (type === 'k') v -= middle * 4;
    total += sideOf(p) === game.turn ? v : -v;
  });
  return total;
}

// Captures first, the biggest prize with the smallest piece: cuts the search.
const hopeful = game => (a, b) => {
  const score = m =>
    (game.board[m.to] ? WORTH[game.board[m.to].toLowerCase()] * 10 : 0) -
    (game.board[m.to] ? WORTH[game.board[m.from].toLowerCase()] : 0) +
    (m.promo === 'q' ? 8000 : 0);
  return score(b) - score(a);
};

// Moves to try in the search: a move that leaves the king in check is only
// thrown out once it has been made, which saves a lot of work.
function candidates(game) {
  const list = [];
  for (let sq = 0; sq < 64; sq++)
    if (sideOf(game.board[sq]) === game.turn)
      for (const m of reach(game, sq))
        if (!m.promo || m.promo === 'q') list.push(m);
  return list.sort(hopeful(game));
}

const OUT_OF_TIME = {};

function search(game, depth, alpha, beta, captures, until) {
  if (Date.now() > until) throw OUT_OF_TIME;
  let moves;
  if (depth <= 0) {
    // Look a little further while pieces are being taken.
    const still = value(game);
    if (captures <= 0 || still >= beta) return still;
    alpha = Math.max(alpha, still);
    moves = candidates(game).filter(m => game.board[m.to]);
    captures--;
  } else moves = candidates(game);
  let played = 0;
  for (const m of moves) {
    const next = apply(game, m, true);
    if (inCheck(next, game.turn)) continue;
    played++;
    const s = -search(next, depth - 1, -beta, -alpha, captures, until);
    if (s >= beta) return s;
    alpha = Math.max(alpha, s);
  }
  if (depth > 0 && played === 0) return inCheck(game) ? -100000 - depth : 0;
  return alpha;
}

// How far ahead each level looks, how long it may think, and how careless it is.
const BRAIN = {
  easy: { depth: 1, captures: 0, ms: 300, noise: 40 },
  medium: { depth: 2, captures: 2, ms: 900, noise: 30 },
  hard: { depth: 3, captures: 4, ms: 1800, noise: 4 },
};

// The computer's move as [from, to, promotion], or null when there is none.
export function cpuMove(game, level, random = Math.random) {
  let moves = legalMoves(game)
    .filter(m => !m.promo || m.promo === 'q')
    .sort(hopeful(game));
  if (moves.length === 0) return null;
  const pick = m => [m.from, m.to, m.promo ?? 'q'];
  // Easy often just plays something, so children can win.
  if (level === 'easy' && random() < 0.6)
    return pick(moves[Math.floor(random() * moves.length)]);
  const brain = BRAIN[level] ?? BRAIN.easy;
  const until = Date.now() + brain.ms;
  let choice = moves[0];
  // Look one move ahead, then two, then three, while there is time: the best
  // move found so far is tried first in the next, deeper look.
  for (let depth = 1; depth <= brain.depth; depth++) {
    let best = -Infinity;
    let found = null;
    try {
      for (const m of moves) {
        const next = apply(game, m);
        const s =
          -search(
            next,
            depth - 1,
            -Infinity,
            -(best - brain.noise),
            brain.captures,
            // the first look always finishes
            depth === 1 ? Infinity : until,
          ) +
          random() * brain.noise -
          (next.seen.includes(positionKey(next)) ? 40 : 0);
        if (s > best) {
          best = s;
          found = m;
        }
      }
    } catch (e) {
      if (e !== OUT_OF_TIME) throw e;
      // a better move found before time ran out still counts
      if (found) choice = found;
      break;
    }
    choice = found ?? choice;
    moves = [choice, ...moves.filter(m => m !== choice)];
  }
  return pick(choice);
}

// Is a saved game safe to load?
export function validGame(g) {
  return (
    !!g &&
    Array.isArray(g.board) &&
    g.board.length === 64 &&
    g.board.every(p => p === '' || /^[pnbrqk]$/i.test(p)) &&
    g.board.filter(p => p === 'K').length === 1 &&
    g.board.filter(p => p === 'k').length === 1 &&
    (g.turn === 'w' || g.turn === 'b') &&
    typeof g.castle === 'string' &&
    Number.isInteger(g.ep) &&
    Number.isInteger(g.half) &&
    Array.isArray(g.seen) &&
    (g.cpu === null || CPU_LEVELS.some(l => l.key === g.cpu))
  );
}
