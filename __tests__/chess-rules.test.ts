import { cpuMove, legalMoves, move, newGame, status } from '../src/chess/logic';

// "e2" -> square number (row 0 is black's side).
const sq = (name: string) =>
  (8 - Number(name[1])) * 8 + 'abcdefgh'.indexOf(name[0]);

const play = (list: string, game: any = newGame()) =>
  list.split(' ').reduce((g, m) => {
    const next = move(g, sq(m.slice(0, 2)), sq(m.slice(2, 4)), m[4] || 'q');
    if (!next) throw new Error(`illegal ${m}`);
    return next;
  }, game);

// Counts every line of play: the standard check that the rules are complete.
function perft(game: any, depth: number): number {
  if (depth === 0) return 1;
  return legalMoves(game).reduce(
    (n, m: any) => n + perft(move(game, m.from, m.to, m.promo), depth - 1),
    0,
  );
}

const fromRows = (rows: string[], turn: string, castle: string) => ({
  ...newGame(),
  board: rows
    .join('')
    .split('')
    .map(c => (c === '.' ? '' : c)),
  turn,
  castle,
});

test('the number of possible lines from the start matches the rules', () => {
  expect(perft(newGame(), 1)).toBe(20);
  expect(perft(newGame(), 2)).toBe(400);
  expect(perft(newGame(), 3)).toBe(8902);
});

test('castling, passing captures and promotions match a tricky position', () => {
  const game = fromRows(
    [
      'r...k..r',
      'p.ppqpb.',
      'bn..pnp.',
      '...PN...',
      '.p..P...',
      '..N..Q.p',
      'PPPBBPPP',
      'R...K..R',
    ],
    'w',
    'KQkq',
  );
  expect(perft(game, 1)).toBe(48);
  expect(perft(game, 2)).toBe(2039);
});

test('a quick checkmate ends the game', () => {
  const game = play('f2f3 e7e5 g2g4 d8h4');
  expect(status(game)).toBe('mate');
});

test('castling moves the rook, and a pawn can be taken in passing', () => {
  const castled = play('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1');
  expect(castled.board[sq('f1')]).toBe('R');
  expect(castled.board[sq('g1')]).toBe('K');
  const passed = play('e2e4 a7a6 e4e5 d7d5 e5d6');
  expect(passed.board[sq('d5')]).toBe('');
});

test('the same position three times is a draw', () => {
  const game = play('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
  expect(status(game)).toBe('draw');
});

test('the computer takes a free queen and finds mate in one', () => {
  // the white queen stands where black's bishop can take it
  const free = play('e2e4 d7d5 d1g4', newGame('hard'));
  expect(cpuMove(free, 'hard', () => 0.5)![1]).toBe(sq('g4'));
  const mate = play('f2f3 e7e5 g2g4', newGame('medium'));
  expect(cpuMove(mate, 'medium', () => 0.5)!.slice(0, 2)).toEqual([
    sq('d8'),
    sq('h4'),
  ]);
});
