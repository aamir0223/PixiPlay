import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import {
  HOME,
  START,
  legalMoves,
  move,
  newGame,
  roll,
  trackIndex,
  validGame,
  cpuMove,
} from '../src/ludo/logic';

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
  await openGame(root, 'Board Race');
  await settle();
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});
const two = ['human', null, 'cpu', null];

test('a 6 is needed to come out, and a 6 gives another roll', () => {
  let g = newGame(two);
  g = roll(g, 3);
  expect(g.passed).toBe(true); // no token out yet: the turn passes
  expect(g.turn).toBe(2);
  g = { ...newGame(two) };
  g = roll(g, 6);
  expect(legalMoves(g, 6)).toEqual([0, 1, 2, 3]);
  const res = move(g, 0)!;
  expect(res.game.tokens[0][0]).toBe(0);
  expect(res.game.turn).toBe(0); // rolled a 6: again
});

test('landing on another token sends it home, but not on a safe square', () => {
  const g = newGame(two);
  // Red token at place 4; yellow token on the square red reaches with a 2.
  const sq = trackIndex(0, 6);
  const yellowPlace = (sq - START[2] + 52) % 52;
  g.tokens[0][0] = 4;
  g.tokens[2][0] = yellowPlace;
  const r = roll(g, 2);
  const res = move(r, 0)!;
  expect(res.captured).toEqual([[2, 0]]);
  expect(res.game.tokens[2][0]).toBe(-1);
  expect(res.game.turn).toBe(0);
  // Star square 8 is safe.
  const g2 = newGame(two);
  g2.tokens[0][0] = 6;
  g2.tokens[2][0] = (8 - START[2] + 52) % 52;
  const res2 = move(roll(g2, 2), 0)!;
  expect(res2.captured).toEqual([]);
});

test('home needs the exact number; all 4 home wins', () => {
  const g = newGame(two);
  g.tokens[0] = [HOME, HOME, HOME, HOME - 3];
  expect(legalMoves({ ...g }, 5)).toEqual([]);
  const res = move(roll(g, 3), 3)!;
  expect(res.home).toBe(true);
  expect(res.game.winner).toBe(0);
});

test('computer games always finish', () => {
  for (let i = 0; i < 20; i++) {
    let g = newGame(['cpu', 'cpu', 'cpu', 'cpu']);
    let rolls = 0;
    while (g.winner === null && rolls < 4000) {
      g = roll(g, 1 + Math.floor(Math.random() * 6));
      rolls++;
      if (g.rolled) g = move(g, cpuMove(g)!)!.game;
    }
    expect(g.winner).not.toBeNull();
    expect(validGame(newGame(two))).toBe(true);
  }
});

test('the menu lets you pick players; a game starts and is saved', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain("Land on another player's token");
  await press(root, 'Got it');
  // Tapping a color steps it: off, person, computer.
  await press(root, 'Green: Off');
  await press(root, 'Green: Person');
  expect((await saved()).ludo.seats).toEqual(['human', 'cpu', 'cpu', null]);
  await press(root, 'Start new game');
  expect(screenText(root)).not.toContain('tap the dice');
  await press(root, 'Roll the dice');
  await ReactTestRenderer.act(async () => {
    await new Promise<void>(r => setTimeout(r, 700));
  });
  expect((await saved()).ludo.game).not.toBeNull();

  // Back asks first. Resume stays in the game; Quit ends it.
  await press(root, 'Back');
  expect(screenText(root)).toContain('Quit game?');
  await press(root, 'Resume');
  expect(screenText(root)).not.toContain('Quit game?');
  expect((await saved()).ludo.game).not.toBeNull();
  await press(root, 'Back');
  await press(root, 'Quit');
  expect((await saved()).ludo.game).toBeNull();
  expect(screenText(root)).toContain('Select Players');
  expect(screenText(root)).not.toContain('Continue game');
});
