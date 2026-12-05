// Board race rules (the traditional cross-and-circle dice race). No phone
// code here, so it can be tested with plain Node.
//
// The board is 15×15 squares. Up to 4 players (red, green, yellow, blue)
// each have 4 tokens. A token's place `p`:
//   -1      in its yard (roll a 6 to come out)
//   0..50   on the shared track, counted from its own start square
//   51..55  on its own home lane
//   56      home (finished)
// Rolling a 6 gives another roll, as do knocking a token back to its yard
// and bringing a token home. Start squares and star squares are safe. The
// first player with all 4 tokens home wins.

export const COLORS = [
  { key: 'red', name: 'Red', color: '#ef4b5a', light: '#ffd3d7' },
  { key: 'green', name: 'Green', color: '#3fbf5a', light: '#d3f5da' },
  { key: 'yellow', name: 'Yellow', color: '#f3c021', light: '#fff1c2' },
  { key: 'blue', name: 'Blue', color: '#3d8ef0', light: '#d4e6fd' },
];
export const HOME = 56;
const TRACK = 52;
const LAST_TRACK = 50;

// The 52 track squares as [column, row], clockwise from red's start.
export const TRACK_CELLS = (() => {
  const out = [];
  for (let c = 1; c <= 5; c++) out.push([c, 6]);
  for (let r = 5; r >= 0; r--) out.push([6, r]);
  out.push([7, 0]);
  for (let r = 0; r <= 5; r++) out.push([8, r]);
  for (let c = 9; c <= 14; c++) out.push([c, 6]);
  out.push([14, 7]);
  for (let c = 14; c >= 9; c--) out.push([c, 8]);
  for (let r = 9; r <= 14; r++) out.push([8, r]);
  out.push([7, 14]);
  for (let r = 14; r >= 9; r--) out.push([6, r]);
  for (let c = 5; c >= 0; c--) out.push([c, 8]);
  out.push([0, 7]);
  out.push([0, 6]);
  return out;
})();

export const START = [0, 13, 26, 39]; // each player's start square on the track
export const STARS = [8, 21, 34, 47];
export const SAFE = new Set([...START, ...STARS]);

// Each player's home lane, from the track towards the middle.
const LANES = [
  [1, 2, 3, 4, 5].map(c => [c, 7]),
  [1, 2, 3, 4, 5].map(r => [7, r]),
  [13, 12, 11, 10, 9].map(c => [c, 7]),
  [13, 12, 11, 10, 9].map(r => [7, r]),
];
// The four spots in each yard (the corners: red top left, then clockwise).
const YARD_ORIGIN = [
  [0, 0],
  [9, 0],
  [9, 9],
  [0, 9],
];
const YARD_SPOTS = [
  [1.5, 1.5],
  [3.5, 1.5],
  [1.5, 3.5],
  [3.5, 3.5],
];
export const LANE_CELLS = LANES;
export const YARDS = YARD_ORIGIN;

// The track square (0..51) of player `pl` at place p, or -1 off the track.
export const trackIndex = (pl, p) =>
  p >= 0 && p <= LAST_TRACK ? (START[pl] + p) % TRACK : -1;

// Where to draw token t of player pl at place p: { x, y } in squares (centre).
export function cellOf(pl, p, t) {
  if (p < 0) {
    const [ox, oy] = YARD_ORIGIN[pl];
    const [sx, sy] = YARD_SPOTS[t];
    return { x: ox + sx + 0.5, y: oy + sy + 0.5 };
  }
  if (p >= HOME) {
    // Home: a little group in the player's triangle of the middle square.
    const towards = [
      [-0.55, 0],
      [0, -0.55],
      [0.55, 0],
      [0, 0.55],
    ][pl];
    const spread = [
      [-0.2, -0.2],
      [0.2, -0.2],
      [-0.2, 0.2],
      [0.2, 0.2],
    ][t];
    return {
      x: 7.5 + towards[0] + spread[0] * 0.6,
      y: 7.5 + towards[1] + spread[1] * 0.6,
    };
  }
  const [c, r] =
    p <= LAST_TRACK
      ? TRACK_CELLS[trackIndex(pl, p)]
      : LANES[pl][p - LAST_TRACK - 1];
  return { x: c + 0.5, y: r + 0.5 };
}

// seats: 4 entries, each 'human', 'cpu' or null (not playing).
export function newGame(seats) {
  const first = seats.findIndex(Boolean);
  return {
    seats,
    tokens: seats.map(() => [-1, -1, -1, -1]),
    turn: first,
    dice: null, // the last roll
    rolled: false, // has the player whose turn it is rolled (and not moved yet)?
    passed: false, // did the last roll have no move (so the turn passed)?
    winner: null,
    last: null, // { pl, t, from, to, captured: [[pl, t]] }
  };
}

// The tokens player pl can move with this roll.
export function legalMoves(g, roll) {
  const pl = g.turn;
  return g.tokens[pl]
    .map((p, t) => ({ p, t }))
    .filter(({ p }) => (p < 0 ? roll === 6 : p < HOME && p + roll <= HOME))
    .map(({ t }) => t);
}

// Rolls the dice (value 1..6). If no token can move, the turn passes.
export function roll(g, value) {
  if (g.winner !== null || g.rolled) return g;
  const moves = legalMoves(g, value);
  if (!moves.length)
    return {
      ...g,
      dice: value,
      rolled: false,
      turn: nextTurn(g, g.turn),
      passed: true,
    };
  return { ...g, dice: value, rolled: true, passed: false };
}

export function nextTurn(g, from) {
  for (let k = 1; k <= 4; k++) {
    const pl = (from + k) % 4;
    if (g.seats[pl]) return pl;
  }
  return from;
}

// Moves token t of the player whose turn it is by the rolled dice.
// Returns { game, path, captured, home } or null if not allowed.
export function move(g, t) {
  if (!g.rolled || g.winner !== null) return null;
  const pl = g.turn;
  const roll = g.dice;
  if (!legalMoves(g, roll).includes(t)) return null;
  const from = g.tokens[pl][t];
  const to = from < 0 ? 0 : from + roll;
  const path =
    from < 0 ? [0] : Array.from({ length: roll }, (_, i) => from + i + 1);
  const tokens = g.tokens.map(row => row.slice());
  tokens[pl][t] = to;

  // Knock other players' tokens on the landing square back to their yards.
  const captured = [];
  const sq = trackIndex(pl, to);
  if (sq >= 0 && !SAFE.has(sq)) {
    tokens.forEach((row, op) => {
      if (op === pl || !g.seats[op]) return;
      row.forEach((p, ot) => {
        if (trackIndex(op, p) === sq) {
          captured.push([op, ot]);
          row[ot] = -1;
        }
      });
    });
  }
  const home = to === HOME;
  const won = tokens[pl].every(p => p === HOME);
  const again = !won && (roll === 6 || captured.length > 0 || home);
  return {
    game: {
      ...g,
      tokens,
      rolled: false,
      passed: false,
      winner: won ? pl : null,
      turn: won || again ? pl : nextTurn(g, pl),
      last: { pl, t, from, to, captured },
    },
    path,
    captured,
    home,
    again,
  };
}

// The computer's choice of token for the current roll: finishing, knocking
// someone back, coming out, reaching safety and running from danger score
// highest; otherwise the token furthest along moves.
export function cpuMove(g) {
  const pl = g.turn;
  const roll = g.dice;
  const moves = legalMoves(g, roll);
  if (!moves.length) return null;
  const danger = sq => {
    // Is track square sq within reach (1..6 behind) of another player's token?
    let n = 0;
    g.tokens.forEach((row, op) => {
      if (op === pl || !g.seats[op]) return;
      row.forEach(p => {
        const at = trackIndex(op, p);
        if (at < 0) return;
        const gap = (sq - at + TRACK) % TRACK;
        if (gap >= 1 && gap <= 6) n++;
      });
    });
    return n;
  };
  let best = moves[0];
  let bestScore = -Infinity;
  for (const t of moves) {
    const from = g.tokens[pl][t];
    const to = from < 0 ? 0 : from + roll;
    const sq = trackIndex(pl, to);
    let score = to / 10;
    if (to === HOME) score += 100;
    if (from < 0) score += 40;
    if (from <= LAST_TRACK && to > LAST_TRACK) score += 30; // into the home lane: safe
    if (sq >= 0) {
      const hits = g.tokens.some(
        (row, op) =>
          op !== pl && g.seats[op] && row.some(p => trackIndex(op, p) === sq),
      );
      if (hits && !SAFE.has(sq)) score += 60;
      if (SAFE.has(sq)) score += 15;
      else score -= danger(sq) * 20;
    }
    const fromSq = trackIndex(pl, from);
    if (fromSq >= 0 && !SAFE.has(fromSq)) score += danger(fromSq) * 15; // running away
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

export const tokensHome = (g, pl) =>
  g.tokens[pl].filter(p => p === HOME).length;

// Is this saved game still a valid one?
export function validGame(g) {
  if (
    !g ||
    typeof g !== 'object' ||
    !Array.isArray(g.seats) ||
    g.seats.length !== 4
  )
    return false;
  if (!g.seats.every(s => s === null || s === 'human' || s === 'cpu'))
    return false;
  if (g.seats.filter(Boolean).length < 2) return false;
  if (!Array.isArray(g.tokens) || g.tokens.length !== 4) return false;
  const tokOk = g.tokens.every(
    row =>
      Array.isArray(row) &&
      row.length === 4 &&
      row.every(p => Number.isInteger(p) && p >= -1 && p <= HOME),
  );
  return (
    tokOk &&
    Number.isInteger(g.turn) &&
    !!g.seats[g.turn] &&
    typeof g.rolled === 'boolean'
  );
}
