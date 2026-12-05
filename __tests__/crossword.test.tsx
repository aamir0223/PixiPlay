import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { makeLevel, newRound } from '../src/crossword/logic';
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
  await openGame(root, 'Crossword');
  await settle();
  if (level) {
    await press(root, 'Got it'); // the rules pop up the first time
    await press(root, level);
  }
  return root;
}

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);
const save = (crossword: object, coins = 50) =>
  AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 1, coins, crossword, rulesSeen: ['crossword'] }));
const level1 = makeLevel(1);
const square = (i: number) => `Row ${Math.floor(i / level1.cols) + 1}, column ${(i % level1.cols) + 1}`;
const typeWord = async (root: Root, word: string) => {
  for (const L of word) await press(root, `Letter ${L}`);
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('the home screen has a Crossword card; level 1 shows the first clue', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('ACROSS words go from left to right.');
  await press(root, 'Got it');
  await press(root, 'Level 1, 0 stars');
  const first = level1.words[0];
  const text = screenText(root);
  expect(text).toContain(`${level1.words.length} words`);
  expect(text).toContain(first.clue);
  expect((await saved()).crossword.round).toEqual(newRound(1));
});

test('typing the right word fills it and moves on to the next clue', async () => {
  const root = await renderApp('Level 1, 0 stars');
  const [first, second] = level1.words;
  await typeWord(root, first.word);
  const r = (await saved()).crossword.round;
  for (const [k, i] of first.cells.entries()) expect(r.cells[i]).toBe(first.word[k]);
  expect(r.mistakes).toBe(0);
  expect(screenText(root)).toContain(second.clue);
});

test('a wrong letter is a mistake and is not placed', async () => {
  const root = await renderApp('Level 1, 0 stars');
  const first = level1.words[0];
  const wrong = first.word[0] === 'Z' ? 'Q' : 'Z';
  await press(root, `Letter ${wrong}`);
  const r = (await saved()).crossword.round;
  expect(r.mistakes).toBe(1);
  expect(r.cells[first.cells[0]]).toBe('_');
  expect(screenText(root)).toContain(`${wrong} is not right here! Mistakes: 1`);
});

test('the arrows move between clues; tapping a square picks its word', async () => {
  const root = await renderApp('Level 1, 0 stars');
  const last = level1.words[level1.words.length - 1];
  await press(root, 'Previous clue');
  expect(screenText(root)).toContain(last.clue);
  await press(root, 'Next clue');
  expect(screenText(root)).toContain(level1.words[0].clue);
  // A square used only by the last word picks that word.
  const only = last.cells.find((i: number) => level1.words.filter((w: { cells: number[] }) => w.cells.includes(i)).length === 1)!;
  await press(root, square(only));
  expect(screenText(root)).toContain(last.clue);
});

test('finishing the last word wins stars and coins and opens the next level', async () => {
  const last = level1.words[0];
  const almost = level1.solution.split('').map((ch: string, i: number) => (i === last.cells[0] ? '_' : ch)).join('');
  await save({ levels: { stars: {}, unlocked: 1 }, round: { level: 1, cells: almost, mistakes: 1 } });
  const root = await renderApp();
  await press(root, 'Level 1, 0 stars');
  await press(root, square(last.cells[0]));
  await press(root, `Letter ${last.word[0]}`);
  const text = screenText(root);
  expect(text).toContain('Crossword done!');
  expect(text).toContain('1 mistake');
  expect(text).toContain('+15');
  const s = await saved();
  expect(s.crossword.levels).toEqual({ stars: { 1: 2 }, unlocked: 2 });
  expect(s.coins).toBe(65);
  expect(s.crossword.round).toBeNull();
  await press(root, 'Next level');
  expect(screenText(root)).toContain('Level 2');
});

test('a hint shows a letter for coins; Restart clears the board', async () => {
  const root = await renderApp('Level 1, 0 stars');
  const first = level1.words[0];
  await press(root, 'Hint');
  let s = await saved();
  expect(s.coins).toBe(40);
  expect(s.crossword.round.cells[first.cells[0]]).toBe(first.word[0]);
  await press(root, 'Restart');
  s = await saved();
  expect(s.crossword.round).toEqual(newRound(1));
});
