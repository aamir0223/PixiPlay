import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { encodeProgress } from '../src/progress';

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
  root.root.find(
    n =>
      n.props.accessibilityLabel === label &&
      typeof n.props.onPress === 'function',
  );

async function press(root: Root, label: string) {
  await ReactTestRenderer.act(async () => byLabel(root, label).props.onPress());
  await settle();
}

const bottles = (root: Root) =>
  root.root.findAll(
    n => n.props.hitSlop === 12 && typeof n.props.onPress === 'function',
  );
const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('themes are locked until they are bought with coins', async () => {
  const root = await renderApp();
  await press(root, 'Settings');
  expect(byLabel(root, 'Forest, locked, costs 400 coins')).toBeTruthy();
  // 50 coins are not enough: nothing is spent
  await press(root, 'Forest, locked, costs 400 coins');
  await press(root, 'Forest, locked, costs 400 coins');
  expect(screenText(root)).toContain('You need 400');
  expect((await saved()).coins).toBe(50);
});

test('a theme is bought on the second tap', async () => {
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({
      levelNumber: 1,
      stars: {},
      unlocked: 1,
      owned: [],
      coins: 430,
    }),
  );
  const root = await renderApp();
  await press(root, 'Settings');
  await press(root, 'Forest, locked, costs 400 coins');
  expect((await saved()).coins).toBe(430);
  await press(root, 'Forest, locked, costs 400 coins');
  const after = await saved();
  expect(after.coins).toBe(30);
  expect(after.owned).toEqual(['theme:forest']);
  expect(after.themeKey).toBe('forest');
});

test('with 10 stars Forest can be picked, and it is saved', async () => {
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({
      levelNumber: 5,
      stars: { 1: 3, 2: 3, 3: 3, 4: 1 },
      unlocked: 5,
    }),
  );
  const root = await renderApp();
  await press(root, 'Settings');
  await press(root, 'Forest');
  expect(byLabel(root, 'Forest').props.accessibilityState.selected).toBe(true);
  expect((await saved()).themeKey).toBe('forest');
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
  await ReactTestRenderer.act(async () =>
    bottles(root)[before].props.onPress(),
  );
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
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 1, coins: 10 }),
  );
  const root = await renderApp();
  const before = bottles(root).length;
  await press(root, 'Add a bottle');
  expect(bottles(root).length).toBe(before);
  expect(screenText(root)).toContain('An extra bottle costs 30 coins');
  expect((await saved()).coins).toBe(10);
});
