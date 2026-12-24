import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import {
  COLS,
  LAYOUTS,
  ROWS,
  bugsFor,
  levelSettings,
  move,
  newWorld,
  step,
  tickFor,
  turn,
  wallsFor,
} from '../src/snake/logic';
import { makeRandom } from '../src/logic';

const KEY = 'colorsort.progress';
type Root = ReactTestRenderer.ReactTestRenderer;

function screenText(root: Root) {
  const parts: string[] = [];
  const walk = (c: unknown): void => {
    if (typeof c === 'string' || typeof c === 'number') parts.push(String(c));
    else if (Array.isArray(c)) c.forEach(walk);
  };
  root.root
    .findAll(n => (n.type as unknown) === 'Text')
    .forEach(n => {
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

async function press(root: Root, label: string) {
  const node = root.root.find(
    n =>
      n.props.accessibilityLabel === label &&
      typeof n.props.onPress === 'function',
  );
  await ReactTestRenderer.act(async () => node.props.onPress());
  await settle();
}

async function renderApp() {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root, 'Snake');
  await settle();
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});
test('the snake moves, turns, eats and grows', () => {
  const rand = makeRandom(1);
  let w = newWorld(1, rand);
  w = { ...w, food: { x: 4, y: ROWS - 3 } };
  const res = move(w, rand);
  expect(res.event).toBe('eat');
  expect(res.world.snake).toHaveLength(4);
  expect(res.world.eaten).toBe(1);
  // Turning straight back is ignored; a real turn is used on the next move.
  expect(turn(res.world, 'left').queue).toEqual([]);
  const up = move(turn(res.world, 'up'), rand).world;
  expect(up.snake[0]).toEqual({ x: 4, y: ROWS - 4 });
});

test('the edges are open: the snake comes back in on the other side', () => {
  const rand = makeRandom(2);
  let w = newWorld(1, rand);
  w = {
    ...w,
    food: { x: 7, y: 0 },
    snake: [
      { x: COLS - 1, y: 5 },
      { x: COLS - 2, y: 5 },
      { x: COLS - 3, y: 5 },
    ],
  };
  let r = move(w, rand);
  expect(r.event).toBeNull();
  expect(r.world.snake[0]).toEqual({ x: 0, y: 5 });
  // Up through the top edge comes in at the bottom.
  w = {
    ...w,
    dir: 'up',
    snake: [
      { x: 3, y: 0 },
      { x: 3, y: 1 },
      { x: 3, y: 2 },
    ],
  };
  r = move(w, rand);
  expect(r.world.snake[0]).toEqual({ x: 3, y: ROWS - 1 });
});

test('running into yourself costs a life; with no lives left the level ends', () => {
  const rand = makeRandom(3);
  // A bent snake whose head turns down into its own body.
  const snake = [
    { x: 5, y: 5 },
    { x: 6, y: 5 },
    { x: 6, y: 6 },
    { x: 5, y: 6 },
    { x: 4, y: 6 },
  ];
  const w = { ...newWorld(1, rand), food: { x: 0, y: 0 }, dir: 'left', snake };
  const r = move(turn(w, 'down'), rand);
  expect(r.event).toBe('crash');
  expect(r.world.lives).toBe(2);
  const last = move(turn({ ...w, lives: 1 }, 'down'), rand);
  expect(last.event).toBe('lost');
  expect(last.world.over).toBe('lost');
  // After the pause the snake starts again at the bottom left.
  const again = step(r.world, 2, rand).world;
  expect(again.snake[0]).toEqual({ x: 3, y: ROWS - 3 });
});

test('later levels are faster, need more apples and have walls', () => {
  expect(levelSettings(20).tick).toBeLessThan(levelSettings(1).tick);
  expect(levelSettings(20).goal).toBeGreaterThan(levelSettings(1).goal);
  expect(wallsFor(1).size).toBe(0);
  expect(wallsFor(2).size).toBeGreaterThan(0);
  // Every wall shape is used by level 27.
  const used = new Set(
    Array.from({ length: 27 }, (_, i) => levelSettings(i + 1).layout),
  );
  expect(used.size).toBe(LAYOUTS.length);
  // The start row is always clear of walls.
  for (let n = 1; n <= 45; n++)
    for (let x = 0; x < COLS; x++)
      expect(wallsFor(n).has((ROWS - 3) * COLS + x)).toBe(false);
});

test('the home screen has a Snake card with rules; swiping starts the level', async () => {
  const raf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  const root = await renderApp();
  expect(screenText(root)).toContain(
    'The edges are open: go out one side and come back in on the other!',
  );
  await press(root, 'Got it');
  expect((await saved()).rulesSeen).toEqual(['snake']);
  await press(root, 'Level 1, 0 stars');
  expect(screenText(root)).toContain(`Eat ${levelSettings(1).goal} apples`);
  expect(screenText(root)).toContain('Tap to start');
  // There are no arrow buttons: steering is by swiping (or the board's
  // accessibility actions, used here).
  expect(
    root.root.findAll(n => n.props.accessibilityLabel === 'Turn up'),
  ).toHaveLength(0);
  expect(screenText(root)).toContain('Swipe anywhere to steer');
  const board = root.root.find(
    n =>
      n.props.accessibilityLabel === 'Board' && n.props.onAccessibilityAction,
  );
  await ReactTestRenderer.act(async () =>
    board.props.onAccessibilityAction({ nativeEvent: { actionName: 'up' } }),
  );
  expect(screenText(root)).not.toContain('Tap to start');

  // Back pauses the game and asks; Resume leaves it paused until a tap.
  await press(root, 'Back');
  expect(screenText(root)).toContain('Quit game?');
  await press(root, 'Resume');
  expect(screenText(root)).not.toContain('Quit game?');
  expect(screenText(root)).toContain('Paused');
  await press(root, 'Back');
  await press(root, 'Quit');
  expect(screenText(root)).toContain('All Levels');
  globalThis.requestAnimationFrame = raf;
});

test('ladybugs walk from level 8; bumping into one costs a life', () => {
  expect(bugsFor(7)).toHaveLength(0);
  expect(bugsFor(8)).toHaveLength(1);
  expect(bugsFor(30)).toHaveLength(3);
  const rand = makeRandom(4);
  let w = newWorld(8, rand);
  const start = { ...w.bugs[0] };
  // Ladybugs walk one square every other move.
  w = { ...w, food: { x: 0, y: 0 } };
  w = move(w, rand).world;
  w = move(w, rand).world;
  expect(w.bugs[0]).not.toEqual(start);
  // The snake's head moving onto a ladybug is a crash.
  const b = w.bugs[0];
  const hitWorld = {
    ...w,
    dir: 'right',
    queue: [],
    snake: [
      { x: b.x - 1, y: b.y },
      { x: b.x - 2, y: b.y },
      { x: b.x - 3, y: b.y },
    ],
  };
  expect(move(hitWorld, rand).event).toBe('crash');
});

test('the snake gets faster with each apple, up to a limit', () => {
  expect(tickFor(1, 0)).toBe(levelSettings(1).tick);
  expect(tickFor(1, 3)).toBeLessThan(tickFor(1, 2));
  expect(tickFor(1, 30)).toBeCloseTo(levelSettings(1).tick * 0.7);
});
