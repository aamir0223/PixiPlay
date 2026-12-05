import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { makeLevel, newRound } from '../src/sudoku/logic';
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

async function renderApp(level?: string) {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root, 'Sudoku');
  await settle();
  if (level) {
    await press(root, 'Got it'); // the rules pop up the first time
    await press(root, level);
  }
  return root;
}

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);
const save = (sudoku: object, coins = 50) =>
  AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 1, coins, sudoku, rulesSeen: ['sudoku'] }));
const square = (i: number, size: number) => `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}`;

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('the home screen has a Sudoku card; level 1 is a 4×4 board', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('Each BOX (inside the thick lines) has every number once.');
  await press(root, 'Got it');
  expect((await saved()).rulesSeen).toEqual(['sudoku']);
  await press(root, 'Level 1, 0 stars');
  expect(screenText(root)).toContain('Starter  ·  4×4  ·  numbers 1 to 4');
  expect((await saved()).sudoku.round).toEqual(newRound(1));
});

test('a right number is placed; a wrong one is a mistake and is not placed', async () => {
  const { solution, givens } = makeLevel(1);
  const root = await renderApp('Level 1, 0 stars');
  const i = givens.indexOf('0');
  const right = Number(solution[i]);
  await press(root, square(i, 4));
  await press(root, `Number ${(right % 4) + 1}`);
  let r = (await saved()).sudoku.round;
  expect(r.mistakes).toBe(1);
  expect(r.cells[i]).toBe('0');
  expect(screenText(root)).toContain(`${(right % 4) + 1} can't go there! Mistakes: 1`);
  await press(root, `Number ${right}`);
  r = (await saved()).sudoku.round;
  expect(r.cells[i]).toBe(String(right));
});

test('notes mode writes small numbers; Erase clears them', async () => {
  const { givens } = makeLevel(1);
  const root = await renderApp('Level 1, 0 stars');
  const i = givens.indexOf('0');
  await press(root, square(i, 4));
  await press(root, 'Notes');
  await press(root, 'Number 1');
  await press(root, 'Number 3');
  let r = (await saved()).sudoku.round;
  expect(r.notes[i]).toBe('13');
  expect(r.mistakes).toBe(0);
  await press(root, 'Erase');
  r = (await saved()).sudoku.round;
  expect(r.notes).toEqual({});
});

test('filling the last square wins stars and coins and opens the next level', async () => {
  const { solution } = makeLevel(1);
  const cells = '0' + solution.slice(1);
  await save({ levels: { stars: {}, unlocked: 1 }, round: { level: 1, cells, notes: {}, mistakes: 0 } });
  const root = await renderApp();
  await press(root, 'Level 1, 0 stars');
  await press(root, square(0, 4));
  await press(root, `Number ${solution[0]}`);
  const text = screenText(root);
  expect(text).toContain('Sudoku solved!');
  expect(text).toContain('No mistakes!');
  expect(text).toContain('+20');
  const s = await saved();
  expect(s.sudoku.levels).toEqual({ stars: { 1: 3 }, unlocked: 2 });
  expect(s.coins).toBe(70);
  expect(s.sudoku.round).toBeNull();
  await press(root, 'Next level');
  expect(screenText(root)).toContain('Level 2');
});

test('a hint fills a square for coins; Restart goes back to the start', async () => {
  const { solution, givens } = makeLevel(1);
  const root = await renderApp('Level 1, 0 stars');
  const i = givens.indexOf('0');
  await press(root, 'Hint');
  let s = await saved();
  expect(s.coins).toBe(40);
  expect(s.sudoku.round.cells[i]).toBe(solution[i]);
  await press(root, 'Restart');
  s = await saved();
  expect(s.sudoku.round).toEqual(newRound(1));
});
