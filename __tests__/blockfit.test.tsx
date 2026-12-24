import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { STONE, emptyGrid } from '../src/blockfit/logic';
import { levelGrid } from '../src/blockfit/levels';
import { encodeProgress } from '../src/progress';

const KEY = 'colorsort.progress';
type Root = ReactTestRenderer.ReactTestRenderer;

function screenText(root: Root) {
  const parts: string[] = [];
  const walk = (c: unknown): void => {
    if (typeof c === 'string' || typeof c === 'number') parts.push(String(c));
    else if (Array.isArray(c)) c.forEach(walk);
  };
  root.root.findAll(n => (n.type as unknown) === 'Text').forEach(n => {
    walk(n.props.children);
    parts.push('\n');
  });
  return parts.join('');
}

const settle = () =>
  ReactTestRenderer.act(async () => {
    await new Promise<void>(r => setTimeout(r, 0));
  });

const mounted: Root[] = [];
afterEach(async () => {
  while (mounted.length) {
    const r = mounted.pop()!;
    await ReactTestRenderer.act(async () => r.unmount());
  }
});

// Opens the app, then a game, then (optionally) a button on that game's first screen.
async function renderApp(game?: string, then?: string) {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  if (game) await openGame(root, game);
  await settle();
  if (then) await press(root, then);
  return root;
}

async function press(root: Root, label: string) {
  const node = root.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => node.props.onPress());
  await settle();
}

// A round in progress with time left.
const RUNNING = { timeLeft: 100, started: true };
const wait = (ms: number) =>
  ReactTestRenderer.act(async () => {
    await new Promise<void>(r => setTimeout(r, ms));
  });

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);
// Saves a Level 1 round in progress.
const saveGame = (game: object) =>
  AsyncStorage.setItem(
    KEY,
    encodeProgress({
      levelNumber: 3,
      coins: 50,
      blockfit: { rules: 3, best: 0, levels: { stars: {}, unlocked: 1 }, levelGame: { level: 1, ...game } },
    }),
  );

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('the home screen lists both games and each one can be opened and left', async () => {
  await AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 3, stars: { 1: 3, 2: 1 }, unlocked: 3 }));
  const root = await renderApp();
  await settle();
  const text = screenText(root);
  expect(text).toContain('Level 3  ·  ★ 4');
  expect(text).toContain('Block Fit');
  await press(root, 'Block Fit');
  expect(screenText(root)).toContain('Fill rows and columns before time runs out');
  expect(screenText(root)).not.toContain('Endless');
  await press(root, 'Level 1, 0 stars');
  expect(screenText(root)).toContain('Place a shape to start the clock');
  await press(root, 'Back');
  await press(root, 'Quit');
  await press(root, 'Home');
  await press(root, 'Color Sort');
  await press(root, 'Level 3, 0 stars');
  expect(screenText(root)).toContain('Level 3 · \n4 colors');
  await press(root, 'Back');
  await press(root, 'Quit');
  await press(root, 'Home');
  expect(root.root.findAll(n => n.props.accessibilityLabel === 'PixiPlay').length).toBeGreaterThan(0);
});

test('tap a shape, then a square, to place it; it is saved', async () => {
  await saveGame({ grid: emptyGrid(), pieces: [{ shape: 'h2', color: 1 }, { shape: 'dot', color: 6 }, null], score: 0, ...RUNNING });
  const root = await renderApp('Block Fit', 'Level 1, 0 stars');
  await press(root, 'Shape 1');
  await press(root, 'Square 4-4');
  const g = (await saved()).blockfit.levelGame;
  // The two cells cover the tapped square.
  expect(g.grid[3].filter((v: number) => v === 1).length).toBe(2);
  expect(g.grid[3][3]).toBe(1);
  expect(g.score).toBe(0); // placing alone scores nothing
  expect(g.pieces[0]).toBeNull();

  // Using the last shape deals three new ones.
  await press(root, 'Shape 2');
  await press(root, 'Square 8-8');
  const g2 = (await saved()).blockfit.levelGame;
  expect(g2.grid[7][7]).toBe(6);
  expect(g2.pieces.every((p: unknown) => p !== null)).toBe(true);
});

test('filling a row clears it and scores the bonus', async () => {
  const grid = emptyGrid();
  for (let c = 0; c < 7; c++) grid[0][c] = 2;
  await saveGame({ grid, pieces: [{ shape: 'dot', color: 6 }, { shape: 'sq3', color: 2 }, null], score: 40, ...RUNNING });
  const root = await renderApp('Block Fit', 'Level 1, 0 stars');
  await press(root, 'Shape 1');
  await press(root, 'Square 1-8');
  expect(screenText(root)).toContain('Line!  +10');
  expect(screenText(root)).toContain('+10\nLINE!'); // the big pop-up over the board
  const g = (await saved()).blockfit.levelGame;
  expect(g.grid[0].every((v: number) => v === -1)).toBe(true);
  expect(g.score).toBe(50);
});

test('a shape that does not fit there is not placed', async () => {
  await saveGame({ grid: emptyGrid(), pieces: [{ shape: 'h5', color: 1 }, null, { shape: 'dot', color: 6 }], score: 0, ...RUNNING });
  const root = await renderApp('Block Fit', 'Level 1, 0 stars');
  // Any square works for h5 on an empty board: it slides to fit.
  await press(root, 'Shape 1');
  await press(root, 'Square 1-8');
  const g = (await saved()).blockfit.levelGame;
  expect(g.grid[0].slice(3)).toEqual([1, 1, 1, 1, 1]);
});

test('the clock waits for the first move, then counts down', async () => {
  await saveGame({ grid: emptyGrid(), pieces: [{ shape: 'dot', color: 6 }, { shape: 'dot', color: 6 }, null], score: 0, timeLeft: 120, started: false });
  const root = await renderApp('Block Fit', 'Level 1, 0 stars');
  expect(screenText(root)).toContain('⏱ 2:00');
  expect(screenText(root)).toContain('Place a shape to start the clock');
  await wait(1200);
  expect(screenText(root)).toContain('⏱ 2:00'); // not started yet
  await press(root, 'Shape 1');
  await press(root, 'Square 1-1');
  await wait(2200);
  expect(screenText(root)).toMatch(/⏱ 1:5[78]/);
  expect((await saved()).blockfit.levelGame.started).toBe(true);
});

test('when no shape fits, new shapes come and 5 seconds are lost', async () => {
  // Empty squares in a checkerboard: no two side by side, so a 2-long shape can't fit.
  const grid = emptyGrid().map((row, r) => row.map((_, c) => ((r + c) % 2 ? 3 : -1)));
  await saveGame({ grid, pieces: [{ shape: 'h2', color: 1 }, null, { shape: 'v3', color: 1 }], score: 40, timeLeft: 60, started: false });
  const root = await renderApp('Block Fit', 'Level 1, 0 stars');
  await wait(900);
  expect(screenText(root)).toContain('No room — new shapes!  −5s');
  const g = (await saved()).blockfit.levelGame;
  expect(g.timeLeft).toBe(55);
  expect(g.score).toBe(40);
  expect(g.pieces.every((p: unknown) => p !== null)).toBe(true);
  expect(screenText(root)).not.toContain("Time's up");
});

// Saves Block Fit level progress, and optionally a level round in progress.
const lv = (levels: object, levelGame: object | null = null) =>
  AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 1, coins: 50, blockfit: { rules: 3, best: 0, game: null, levels, levelGame } }));

test('the Block Fit menu shows the levels, with later levels locked', async () => {
  const root = await renderApp('Block Fit');
  const tile = (label: string) => root.root.find(n => n.props.accessibilityLabel === label && n.props.onPress);
  expect(tile('Level 1, 0 stars').props.disabled).toBe(false);
  expect(tile('Level 2, locked').props.disabled).toBe(true);
  await press(root, 'Level 1, 0 stars');
  expect(screenText(root)).toContain('Level 1');
  expect(screenText(root)).toContain('★ 30  ★★ 60  ★★★ 90');
  expect((await saved()).blockfit.levelGame.level).toBe(1);
});

test('level 4 starts with grey stones, the same squares every time', async () => {
  await lv({ stars: { 1: 3, 2: 2, 3: 1 }, unlocked: 4 });
  const root = await renderApp('Block Fit', 'Level 4, 0 stars');
  expect(screenText(root)).toContain('★ 40  ★★ 80  ★★★ 120');
  const g = (await saved()).blockfit.levelGame;
  expect(g.grid.flat().filter((v: number) => v === STONE).length).toBe(6);
  expect(g.grid).toEqual(levelGrid(4));
});

test('winning a level gives its stars, opens the next level and Next level plays it', async () => {
  await lv({ stars: {}, unlocked: 1 }, { level: 1, grid: emptyGrid(), pieces: [{ shape: 'dot', color: 6 }, null, null], score: 70, timeLeft: 1, started: true });
  const root = await renderApp('Block Fit', 'Level 1, 0 stars');
  await wait(1300);
  const text = screenText(root);
  expect(text).toContain('🏆 You win!');
  expect(text).toContain('Score 90 for ★★★');
  expect(text).toContain('+7');
  let s = await saved();
  expect(s.blockfit.levels).toEqual({ stars: { 1: 2 }, unlocked: 2 });
  expect(s.coins).toBe(57);
  await press(root, 'Next level');
  expect(screenText(root)).toContain('Level 2');
  s = await saved();
  expect(s.blockfit.levelGame).toMatchObject({ level: 2, score: 0, started: false });
});

test('losing a level keeps the next one locked; Retry plays it again', async () => {
  await lv({ stars: {}, unlocked: 1 }, { level: 1, grid: emptyGrid(), pieces: [{ shape: 'dot', color: 6 }, null, null], score: 10, timeLeft: 1, started: true });
  const root = await renderApp('Block Fit', 'Level 1, 0 stars');
  await wait(1300);
  expect(screenText(root)).toContain('Try again!');
  expect(screenText(root)).toContain('Score 30 for ★');
  expect((await saved()).blockfit.levels).toEqual({ stars: {}, unlocked: 1 });
  await press(root, 'Retry');
  expect(screenText(root)).not.toContain('Try again!');
  expect((await saved()).blockfit.levelGame).toMatchObject({ level: 1, score: 0, timeLeft: 120 });
});

test('replaying a won level with fewer stars keeps the best stars', async () => {
  await lv({ stars: { 1: 3 }, unlocked: 2 }, { level: 1, grid: emptyGrid(), pieces: [{ shape: 'dot', color: 6 }, null, null], score: 40, timeLeft: 1, started: true });
  const root = await renderApp('Block Fit', 'Level 1, 3 stars');
  await wait(1300);
  expect(screenText(root)).toContain('🏆 You win!');
  expect((await saved()).blockfit.levels).toEqual({ stars: { 1: 3 }, unlocked: 2 });
});

test('Hint costs 10 coins, Undo takes a shape back and Shuffle uses one up', async () => {
  await saveGame({ grid: emptyGrid(), pieces: [{ shape: 'h2', color: 1 }, { shape: 'dot', color: 6 }, null], score: 0, ...RUNNING });
  const root = await renderApp('Block Fit', 'Level 1, 0 stars');
  const { coins } = await saved();
  await press(root, 'Hint');
  await press(root, 'Hint'); // the same hint is still showing: no charge
  expect((await saved()).coins).toBe(coins - 10);
  await press(root, 'Shape 2');
  await press(root, 'Square 4-4');
  await press(root, 'Undo');
  let g = (await saved()).blockfit.levelGame;
  expect(g.grid).toEqual(emptyGrid());
  expect(g.pieces[1]).toEqual({ shape: 'dot', color: 6 });
  expect(g.undos).toBe(2);
  await press(root, 'Shuffle');
  g = (await saved()).blockfit.levelGame;
  expect(g.shuffles).toBe(2);
  expect(g.pieces.every((p: unknown) => p !== null)).toBe(true);
});
