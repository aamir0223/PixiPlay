import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { makeLevel, pour, solve } from '../src/logic';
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

// Every rendered app is closed after its test, so no animation keeps running into the next test.
const mounted: Root[] = [];
afterEach(async () => {
  while (mounted.length) {
    const r = mounted.pop()!;
    await ReactTestRenderer.act(async () => r.unmount());
  }
});

async function renderApp() {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root);
  await settle();
  return root;
}

const byLabel = (root: Root, label: string) =>
  root.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');

async function press(root: Root, label: string) {
  await ReactTestRenderer.act(async () => byLabel(root, label).props.onPress());
  await settle();
}

const bottles = (root: Root) => root.root.findAll(n => n.props.hitSlop === 12 && typeof n.props.onPress === 'function');
const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('new themes stay locked until the player has enough stars', async () => {
  const root = await renderApp();
  await press(root, 'Settings');
  expect(byLabel(root, 'Forest, locked, needs 10 stars').props.disabled).toBe(true);
  expect(byLabel(root, 'Candy, locked, needs 25 stars').props.disabled).toBe(true);
  expect(screenText(root)).toContain(' 10 ★');
});

test('with 10 stars Forest can be picked, and it is saved', async () => {
  await AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 5, stars: { 1: 3, 2: 3, 3: 3, 4: 1 }, unlocked: 5 }));
  const root = await renderApp();
  await press(root, 'Settings');
  await press(root, 'Forest');
  expect(byLabel(root, 'Forest').props.accessibilityState.selected).toBe(true);
  expect((await saved()).themeKey).toBe('forest');
});

test('the win that reaches 10 stars announces the new theme', async () => {
  const level = makeLevel(4, '2026-01-01');
  let tubes = level.tubes;
  const history = [];
  for (const [f, t] of solve(level.tubes)!) {
    history.push(tubes);
    tubes = pour(tubes, f, t);
  }
  // 7 stars before; a 3-star win makes 10.
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 4, board: { level, tubes, history }, stars: { 1: 3, 2: 3, 3: 1 }, unlocked: 4 }),
  );
  const root = await renderApp();
  expect(screenText(root)).toContain('New theme unlocked: Forest!');
});

test('+Bottle adds one empty bottle for 30 coins, once, and Restart keeps it', async () => {
  const root = await renderApp();
  const before = bottles(root).length;
  await press(root, 'Add a bottle');
  expect(bottles(root).length).toBe(before + 1);
  expect(screenText(root)).toContain('\n20\n');
  let s = await saved();
  expect(s.coins).toBe(20);
  expect(s.board.level.extraBottle).toBe(true);
  expect(s.board.tubes.length).toBe(before + 1);
  expect(byLabel(root, 'Add a bottle').props.disabled).toBe(true);

  // A move into the new bottle, then Restart: the bottle stays, empty.
  await ReactTestRenderer.act(async () => bottles(root)[0].props.onPress());
  await ReactTestRenderer.act(async () => bottles(root)[before].props.onPress());
  await ReactTestRenderer.act(async () => {
    await new Promise<void>(r => setTimeout(r, 2000)); // let the pour animation finish
  });
  expect((await saved()).board.tubes[before].length).toBeGreaterThan(0);
  await press(root, 'Restart');
  expect(bottles(root).length).toBe(before + 1);
  s = await saved();
  expect(s.board.tubes[before]).toEqual([]);
  expect(s.coins).toBe(20);
});

test('+Bottle without enough coins does nothing', async () => {
  await AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 1, coins: 10 }));
  const root = await renderApp();
  const before = bottles(root).length;
  await press(root, 'Add a bottle');
  expect(bottles(root).length).toBe(before);
  expect(screenText(root)).toContain('An extra bottle costs 30 coins');
  expect((await saved()).coins).toBe(10);
});
