import {
  bestMove,
  canUndo,
  emptyGrid,
  remember,
  shuffle,
  undo,
} from '../src/blockfit/logic';

const dot = { shape: 'dot', color: 6 };
const start = () => ({
  level: 1,
  grid: emptyGrid(),
  pieces: [dot, dot, null],
  score: 0,
  timeLeft: 90,
  started: true,
});

test('Undo brings back the board, shapes and score, three times at most', () => {
  let game: any = start();
  expect(canUndo(game)).toBe(false);
  for (let i = 0; i < 4; i++) {
    const grid = game.grid.map((r: number[]) => r.slice());
    grid[0][i] = 6;
    game = { ...game, grid, score: game.score + 10, past: remember(game) };
  }
  for (let i = 0; i < 3; i++) game = undo(game);
  expect(game.score).toBe(10);
  expect(game.grid[0].slice(0, 3)).toEqual([6, -1, -1]);
  expect(game.undos).toBe(0);
  expect(game.timeLeft).toBe(90);
  expect(undo(game)).toBe(game);
});

test('a damaged saved move cannot be undone into the game', () => {
  expect(
    canUndo({ ...start(), past: [{ grid: 'x', pieces: [], score: 1 }] } as any),
  ).toBe(false);
});

test('Shuffle deals three new shapes, three times at most', () => {
  let game: any = start();
  for (let i = 0; i < 3; i++) game = shuffle(game, () => 0.5);
  expect(game.pieces.every((p: unknown) => p !== null)).toBe(true);
  expect(game.shuffles).toBe(0);
  expect(shuffle(game)).toBe(game);
});

test('the hint picks the move that clears a line', () => {
  const grid = emptyGrid();
  for (let c = 0; c < 7; c++) grid[3][c] = 2;
  expect(bestMove(grid, [null, dot, null])).toEqual({
    index: 1,
    row: 3,
    col: 7,
  });
  expect(
    bestMove(
      grid.map(r => r.map(() => 1)),
      [dot],
    ),
  ).toBeNull();
});
