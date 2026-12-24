import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { levelPicture, newRound } from '../src/pixel/logic';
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

async function act(root: Root, r: number, c: number, action = 'activate') {
  const sq = root.root.find(n => n.props.accessibilityLabel === `Row ${r}, column ${c}` && n.props.onAccessibilityAction);
  await ReactTestRenderer.act(async () => sq.props.onAccessibilityAction({ nativeEvent: { actionName: action } }));
  await settle();
}

async function renderApp(level?: string) {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root, 'Pixel Logic');
  await settle();
  if (level) await press(root, level);
  return root;
}

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);
const save = (pixel: object, coins = 50) => AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 1, coins, pixel }));
// Level 1 is a heart:
//   .#.#.
//   #####
//   #####
//   .###.
//   ..#..

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('the home screen has a Pixel Logic card that opens level 1 with its clues', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('Use the number clues to reveal a picture');
  // The rules pop up the first time; Got it closes them and is remembered.
  const popup = () => root.root.findAll(n => (n.type as unknown) === 'Modal' && n.props.visible).length;
  expect(screenText(root)).toContain('1, gap, 1');
  expect(popup()).toBe(1);
  await press(root, 'Got it');
  expect(popup()).toBe(0);
  expect((await saved()).rulesSeen).toEqual(['pixel']);
  await press(root, 'How to play');
  expect(popup()).toBe(1);
  await press(root, 'Got it');
  await press(root, 'Level 1, 0 stars');
  const text = screenText(root);
  expect(text).toContain('Level 1');
  expect(text).toContain('2\n4\n4\n4\n2\n1\n1\n5\n'); // column clues, then the top row's 1 1 and the next row's 5
  expect(text).toContain('Mistakes: \n0');
  expect((await saved()).pixel.round).toEqual(newRound(1));
});

test('filling a right square fills it; a wrong square is a mistake', async () => {
  const root = await renderApp('Level 1, 0 stars');
  await act(root, 1, 2);
  expect((await saved()).pixel.round.cells[1]).toBe('#');
  await act(root, 1, 1);
  const r = (await saved()).pixel.round;
  expect(r.cells[0]).toBe('x');
  expect(r.mistakes).toBe(1);
  expect(screenText(root)).toContain('Not part of the picture! Mistakes: 1');
});

test('mark mode marks and unmarks squares without mistakes', async () => {
  const root = await renderApp('Level 1, 0 stars');
  await press(root, 'Mark mode');
  await act(root, 1, 2); // marks never count as mistakes
  let r = (await saved()).pixel.round;
  expect(r.cells[1]).toBe('x');
  expect(r.mistakes).toBe(0);
  await act(root, 1, 2);
  r = (await saved()).pixel.round;
  expect(r.cells[1]).toBe('.');
});

test('finding every square reveals the picture and gives stars and coins', async () => {
  const { sol } = levelPicture(1);
  // Everything found except the bottom tip, with one mistake.
  const cells = sol.map((f, i) => (i === 22 ? '.' : f ? '#' : '.')).join('');
  await save({ levels: { stars: {}, unlocked: 1 }, round: { level: 1, cells, mistakes: 1 } });
  const root = await renderApp('Level 1, 0 stars');
  await act(root, 5, 3);
  const text = screenText(root);
  expect(text).toContain("It's a heart!");
  expect(text).toContain('1 mistake');
  expect(text).toContain('+15'); // 2 stars
  const s = await saved();
  expect(s.pixel.levels).toEqual({ stars: { 1: 2 }, unlocked: 2 });
  expect(s.coins).toBe(65);
  expect(s.pixel.round).toBeNull();
  await press(root, 'Next level');
  expect(screenText(root)).toContain('Level 2');
});

test('a hint fills a square for coins; Restart clears the board', async () => {
  const root = await renderApp('Level 1, 0 stars');
  await press(root, 'Hint');
  let s = await saved();
  expect(s.coins).toBe(40);
  expect(s.pixel.round.cells[1]).toBe('#');
  await press(root, 'Restart');
  s = await saved();
  expect(s.pixel.round).toEqual(newRound(1));
});

test('a hint needs enough coins', async () => {
  await save({ levels: { stars: {}, unlocked: 1 }, round: null }, 5);
  const root = await renderApp('Level 1, 0 stars');
  await press(root, 'Hint');
  expect(screenText(root)).toContain('A hint costs 10 coins');
  expect((await saved()).pixel.round.cells).toBe(newRound(1).cells);
});
