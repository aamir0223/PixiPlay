import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { HINT_COST, START_COINS, winReward } from '../src/coins';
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

const mounted: Root[] = [];
afterEach(async () => {
  while (mounted.length) {
    const r = mounted.pop()!;
    await ReactTestRenderer.act(async () => r.unmount());
  }
});

import {
  hint,
  judge,
  levelSettings,
  makeLevel,
  move,
  newRound,
  solutions,
  starsFor,
  totals,
  validRound,
} from '../src/scale/logic';

test('every level can be balanced with enough weights', () => {
  for (let n = 1; n <= 40; n++) {
    const p = makeLevel(n);
    expect(p.tray).toHaveLength(5);
    expect(new Set(p.tray).size).toBe(5);
    expect(judge(p, p.solution)).toBe('balanced');
    expect(Object.keys(p.solution).length).toBeGreaterThanOrEqual(
      levelSettings(n).need,
    );
  }
  expect(makeLevel(1).tray).toEqual([1, 2, 3, 4, 5]); // as in the design
});

test('moving weights, checking, and too few weights', () => {
  const p = makeLevel(1);
  let r = move(p, newRound(1), 0, 'L'); // the 1
  r = move(p, r, 1, 'L'); // the 2
  expect(totals(p, r.placed)).toEqual({ left: 3, right: 0 });
  expect(judge(p, r.placed)).toBe('uneven');
  r = move(p, r, 2, 'R'); // the 3
  expect(judge(p, r.placed)).toBe('balanced');
  expect(judge({ ...p, need: 4 }, r.placed)).toBe('more');
  r = move(p, r, 2, null);
  expect(r.placed).toEqual({ 0: 'L', 1: 'L' });
  expect(judge(p, {})).toBe('uneven'); // empty pans are not a win
});

test('hints lead to the solution, then stop', () => {
  for (const n of [1, 7, 20]) {
    const p = makeLevel(n);
    let r = move(p, newRound(n), 4, 'L');
    for (let k = 0; k < 6; k++) r = hint(p, r) ?? r;
    expect(judge(p, r.placed)).toBe('balanced');
    expect(hint(p, r)).toBeNull();
  }
  expect(solutions([1, 2, 3], { L: [], R: [] }, 3).length).toBe(2);
});

test('stars and saved-round checks', () => {
  expect([starsFor(1), starsFor(4), starsFor(5)]).toEqual([3, 2, 1]);
  expect(validRound({ level: 1, placed: { 0: 'L' }, tries: 0 })).toBe(true);
  expect(validRound({ level: 1, placed: { 9: 'L' }, tries: 0 })).toBe(false);
  expect(validRound({ level: 1, placed: { 0: 'X' }, tries: 0 })).toBe(false);
  expect(validRound(null)).toBe(false);
});

// Tray weights answer to the accessibility tap, buttons to a press.
async function press(root: Root, label: string) {
  const node = root.root.find(
    n =>
      n.props.accessibilityLabel === label &&
      (typeof n.props.onPress === 'function' ||
        typeof n.props.onAccessibilityTap === 'function'),
  );
  await ReactTestRenderer.act(async () =>
    (node.props.onPress ?? node.props.onAccessibilityTap)(),
  );
  await settle();
}

async function renderApp() {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root, 'Balance Scale');
  await settle();
  await press(root, 'Got it'); // the rules pop up the first time
  await press(root, 'Level 1, 0 stars');
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

// Level 1 has the weights 1 to 5: 1 + 2 on the left, 3 on the right.
const fill = async (root: Root) => {
  for (const [weight, side] of [
    [1, 'Left'],
    [2, 'Left'],
    [3, 'Right'],
  ]) {
    await press(root, `Weight ${weight}`);
    await press(root, `${side} side`);
  }
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('fill the pans and press Check: 3 stars, coins and the next level', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('Make both sides equal!');
  await fill(root);
  await press(root, 'Check');
  expect(screenText(root)).toContain('Balanced!');
  const data = await saved();
  expect(data.scale.levels).toEqual({ stars: { 1: 3 }, unlocked: 2 });
  expect(data.coins).toBe(START_COINS + winReward(false, 0, 3));
  await press(root, 'Next level');
  expect(screenText(root)).toContain('Level 2');
});

test('a wrong check is counted, and a weight can be taken back', async () => {
  const root = await renderApp();
  await press(root, 'Left side');
  expect(screenText(root)).toContain('Tap a weight first');
  await press(root, 'Weight 5');
  await press(root, 'Left side');
  await press(root, 'Check');
  expect(screenText(root)).toContain('Not equal yet: left 5, right 0.');
  await press(root, 'Weight 5 on the left');
  expect((await saved()).scale.round).toEqual({
    level: 1,
    placed: {},
    tries: 1,
  });
});

test('a hint costs coins; Reset empties the pans', async () => {
  const root = await renderApp();
  await press(root, 'Hint');
  const data = await saved();
  expect(data.coins).toBe(START_COINS - HINT_COST);
  expect(Object.keys(data.scale.round.placed)).toHaveLength(1);
  await press(root, 'Reset');
  expect((await saved()).scale.round.placed).toEqual({});
});

test('old seesaw data is left behind', async () => {
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({
      seesaw: { levels: { stars: { 1: 3 }, unlocked: 2 }, round: null },
    } as never),
  );
  await renderApp(); // Level 1 still has 0 stars
});
