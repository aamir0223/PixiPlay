import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import {
  COLS,
  ROWS,
  flight,
  landing,
  levelSettings,
  newBoard,
  shoot,
  starsFor,
} from '../src/bubble/logic';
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
  await openGame(root, 'Bubble Shooter');
  await settle();
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});
// A board with only the given bubbles: { 'r,c': color }.
function boardWith(bubbles: Record<string, number>, current: number) {
  const b = newBoard(1, makeRandom(1));
  const cells = Array.from({ length: ROWS }, () => Array(COLS).fill(-1));
  for (const [k, v] of Object.entries(bubbles)) {
    const [r, c] = k.split(',').map(Number);
    cells[r][c] = v;
  }
  return { ...b, cells, current, next: current };
}

test('three of a color pop, and bubbles hanging from them fall', () => {
  // Two reds in the top row with a gap between them, and a blue hanging
  // only from the right red. Shoot a red straight up into the gap.
  const b = boardWith({ '0,3': 0, '0,5': 0, '1,5': 1 }, 0);
  const res = shoot(b, Math.PI / 2, makeRandom(2))!;
  expect(res.at).toEqual([0, 4]);
  expect(res.popped.length).toBeGreaterThanOrEqual(3);
  expect(res.dropped.map(d => d[2])).toContain(1);
  expect(res.board.over).toBe('won');
});

test('a shot that pops nothing counts as a miss; enough misses bring a new row', () => {
  let b = boardWith({ '0,0': 1, '0,8': 2 }, 3);
  const limit = levelSettings(1).missLimit;
  let newRow = false;
  for (let i = 0; i < limit && !newRow; i++) {
    const res = shoot(
      { ...b, current: 3 + (i % 2) },
      Math.PI / 2,
      makeRandom(i),
    )!;
    newRow = res.newRow;
    b = res.board;
  }
  expect(newRow).toBe(true);
  expect(b.rowsAdded).toBe(1);
  expect(starsFor(0)).toBe(3);
  expect(starsFor(1)).toBe(2);
  expect(starsFor(3)).toBe(1);
});

test('shots bounce off the side walls and stick next to bubbles or the top', () => {
  const b = boardWith({}, 0);
  const path = flight(b, 0.4); // a low shot to the right bounces
  expect(path.some(p => p.x === COLS - 0.5)).toBe(true);
  const end = path[path.length - 1];
  expect(landing(b, end.x, end.y)![0]).toBe(0); // an empty board: it sticks to the top
});

test('the home screen has a Bubble Shooter card with rules and a level to play', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('3 or more together pop.');
  await press(root, 'Got it');
  expect((await saved()).rulesSeen).toEqual(['bubble']);
  await press(root, 'Level 1, 0 stars');
  expect(screenText(root)).toContain('Clear all bubbles with');
  expect(screenText(root)).toContain('Tap to Swap');

  // Back asks first. Resume stays in the level; Quit goes to the levels.
  await press(root, 'Back');
  expect(screenText(root)).toContain('Quit game?');
  await press(root, 'Resume');
  expect(screenText(root)).not.toContain('Quit game?');
  expect(screenText(root)).toContain('Tap to Swap');
  await press(root, 'Back');
  await press(root, 'Quit');
  expect(screenText(root)).not.toContain('Tap to Swap');
});
