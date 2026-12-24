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
    else if (c && typeof c === 'object' && 'props' in (c as object)) walk((c as { props: { children: unknown } }).props.children);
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
const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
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

// Presses the button or tile whose text or accessibility label matches.
async function press(root: Root, label: string) {
  const target = root.root.find(
    n =>
      typeof n.props.onPress === 'function' &&
      (n.props.accessibilityLabel === label ||
        n.findAll(c => (c.type as unknown) === 'Text' && c.props.children === label).length > 0),
  );
  await ReactTestRenderer.act(async () => target.props.onPress());
  await settle();
}

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});

// A level 4 board already solved in `extra` moves more than the fewest.
async function saveSolvedLevel4(extra: number) {
  const level = makeLevel(4, '2026-01-01');
  const path = solve(level.tubes)!;
  const history = [level.tubes];
  let tubes = level.tubes;
  for (const [f, t] of path) {
    tubes = pour(tubes, f, t);
    history.push(tubes);
  }
  // Pad the history so the win took `extra` more moves.
  for (let i = 0; i < extra; i++) history.splice(1, 0, level.tubes);
  history.pop();
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 4, themeKey: 'space', board: { level, tubes, history }, stars: {}, unlocked: 4 }),
  );
  return level;
}

test('winning in the fewest moves gives 3 stars and opens the next level', async () => {
  const level = await saveSolvedLevel4(0);
  const root = await renderApp();
  const text = screenText(root);
  expect(text).toContain('Level 4 solved!');
  expect(text).toContain(`${level.par} moves`);
  expect(text).not.toContain('for 3 stars');
  const s = await saved();
  expect(s.stars['4']).toBe(3);
  expect(s.unlocked).toBe(5);
});

test('winning with many extra moves gives 1 star and says how to get 3', async () => {
  const level = await saveSolvedLevel4(20);
  const root = await renderApp();
  expect(screenText(root)).toContain(`Finish in ${level.par} moves for 3 stars`);
  expect((await saved()).stars['4']).toBe(1);
});

test('the Levels screen shows the stars of each level, locks unreached levels and opens a picked level', async () => {
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 3, themeKey: 'space', board: null, stars: { 1: 3, 2: 1 }, unlocked: 3 }),
  );
  const root = await renderApp();
  await press(root, 'Levels');
  const tile = (label: string) => root.root.find(n => n.props.accessibilityLabel === label && n.props.onPress);
  expect(tile('Level 1, 3 stars').props.disabled).toBe(false);
  expect(tile('Level 2, 1 stars').props.disabled).toBe(false);
  expect(tile('Level 4, locked').props.disabled).toBe(true);

  await press(root, 'Level 1, 3 stars');
  expect(screenText(root)).toContain('Level 1');
  const s = await saved();
  expect(s.levelNumber).toBe(1);
  expect(s.stars).toEqual({ 1: 3, 2: 1 }); // replaying doesn't lose stars
  expect(s.unlocked).toBe(3);
});

test('Back from a level shows the level page, and Home from there leaves', async () => {
  const root = await renderApp();
  await press(root, 'Back');
  await press(root, 'Quit');
  expect(screenText(root)).toContain('All Levels');
  await press(root, 'Home');
  expect(root.root.findAll(n => n.props.accessibilityLabel === 'PixiPlay').length).toBeGreaterThan(0);
});

test('picking the level in progress from the Levels screen returns to it', async () => {
  const root = await renderApp();
  await press(root, 'Levels');
  await press(root, 'Level 1, 0 stars');
  expect(screenText(root)).toContain('Moves: 0');
  expect(screenText(root)).toContain('Level 1');
});
