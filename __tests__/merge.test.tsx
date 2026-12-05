import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { levelGoal, newRound, spawn, swipe } from '../src/merge/logic';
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

async function press(root: Root, label: string) {
  const node = root.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => node.props.onPress());
  await settle();
}

async function swipeBoard(root: Root, dir: string) {
  const board = root.root.find(n => n.props.accessibilityLabel === 'Board' && n.props.onAccessibilityAction);
  await ReactTestRenderer.act(async () => board.props.onAccessibilityAction({ nativeEvent: { actionName: dir } }));
  await settle();
}

async function renderApp(level?: string) {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root, 'Merge Numbers');
  await settle();
  if (level) await press(root, level);
  return root;
}

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);
const save = (merge: object, coins = 50) =>
  AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 1, coins, merge }));
// A direction that changes the board.
const movingDir = (grid: number[][]) => ['left', 'right', 'up', 'down'].find(d => swipe(grid, d).moved)!;

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('the home screen has a Merge Numbers card that opens its levels', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('Swipe, merge equal tiles, reach the goal');
  await press(root, 'Level 1, 0 stars');
  const { target, par, limit } = levelGoal(1);
  const text = screenText(root);
  expect(text).toContain('Level 1');
  expect(text).toContain(`★★★ in ${par} moves`);
  expect(text).toContain(String(limit));
  expect(text).toContain(`Make ${target}!`);
  expect((await saved()).merge.round).toEqual(newRound(1));
});

test('a swipe slides the tiles, adds a new tile and counts a move', async () => {
  const root = await renderApp('Level 1, 0 stars');
  const start = newRound(1).grid;
  const dir = movingDir(start);
  await swipeBoard(root, dir);
  const r = (await saved()).merge.round;
  expect(r.moves).toBe(1);
  expect(r.grid).toEqual(spawn(swipe(start, dir).grid, 1, 0).grid);
  expect(screenText(root)).toContain(String(levelGoal(1).limit - 1));
});

test('reaching the goal wins stars and coins and opens the next level', async () => {
  const grid = [
    [16, 16, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 2],
  ];
  await save({ levels: { stars: {}, unlocked: 1 }, round: { level: 1, grid, moves: 5 } });
  const root = await renderApp('Level 1, 0 stars');
  await swipeBoard(root, 'left');
  const text = screenText(root);
  expect(text).toContain('You made 32!');
  expect(text).toContain('+20'); // 3 stars
  const s = await saved();
  expect(s.merge.levels).toEqual({ stars: { 1: 3 }, unlocked: 2 });
  expect(s.coins).toBe(70);
  expect(s.merge.round).toBeNull();
  await press(root, 'Next level');
  expect(screenText(root)).toContain('Level 2');
});

test('running out of moves loses; Undo takes back the swipe for coins', async () => {
  const { limit } = levelGoal(1);
  const grid = [
    [2, 4, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  await save({ levels: { stars: {}, unlocked: 1 }, round: { level: 1, grid, moves: limit - 1 } });
  const root = await renderApp('Level 1, 0 stars');
  await swipeBoard(root, 'down');
  expect(screenText(root)).toContain('Out of moves!');
  expect((await saved()).merge.round).toBeNull();

  await press(root, 'Undo last move');
  expect(screenText(root)).not.toContain('Out of moves!');
  const s = await saved();
  expect(s.coins).toBe(40);
  expect(s.merge.round).toEqual({ level: 1, grid, moves: limit - 1 });
});

test('Undo needs enough coins; Restart goes back to the start', async () => {
  await save({ levels: { stars: {}, unlocked: 1 }, round: null }, 5);
  const root = await renderApp('Level 1, 0 stars');
  await swipeBoard(root, movingDir(newRound(1).grid));
  await press(root, 'Undo');
  expect(screenText(root)).toContain('Undo costs 10 coins');
  expect((await saved()).merge.round.moves).toBe(1);
  await press(root, 'Restart');
  expect((await saved()).merge.round).toEqual(newRound(1));
});
