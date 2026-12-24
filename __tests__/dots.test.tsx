import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import {
  cpuMove,
  draw,
  isOver,
  newGame,
  score,
  winner,
} from '../src/dots/logic';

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
  await openGame(root, 'Dots & Boxes');
  await settle();
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});
test('closing a box wins it and gives another turn', () => {
  let g = newGame(3);
  g = draw(g, 'h', 0, 0)!.game; // player 1
  expect(g.turn).toBe(2);
  g = draw(g, 'v', 0, 0)!.game; // player 2
  g = draw(g, 'h', 1, 0)!.game; // player 1
  expect(draw(g, 'h', 1, 0)).toBeNull(); // already drawn
  const res = draw(g, 'v', 0, 1)!; // player 2 closes the top left box
  expect(res.won).toBe(1);
  expect(res.game.boxes[0]).toBe(2);
  expect(res.game.turn).toBe(2);
  expect(score(res.game)).toEqual([0, 1]);
});

test('a full game ends with a winner or a draw', () => {
  for (const n of [3, 4, 5]) {
    let g = newGame(n);
    const lines: [string, number, number][] = [];
    for (let r = 0; r <= n; r++)
      for (let c = 0; c < n; c++) lines.push(['h', r, c]);
    for (let r = 0; r < n; r++)
      for (let c = 0; c <= n; c++) lines.push(['v', r, c]);
    for (const [k, r, c] of lines) g = draw(g, k, r, c)!.game;
    expect(isOver(g)).toBe(true);
    const [a, b] = score(g);
    expect(a + b).toBe(n * n);
    expect(winner(g)).toBe(a > b ? 1 : b > a ? 2 : 0);
  }
});

test('two players play on the screen; the game is saved and counted', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain(
    'Two or three players share one phone and take turns',
  );
  await press(root, 'Got it');
  await press(root, 'Small board');
  await press(root, 'Start game');
  expect(screenText(root)).toContain('Player 1: tap between two dots');
  await press(root, 'Line across, row 1, column 1');
  expect(screenText(root)).toContain('Player 2: tap between two dots');
  expect((await saved()).dots.game.h[0]).toBe(1);
  // Play every line; someone wins or it is a draw.
  const n = 3;
  for (let r = 0; r <= n; r++)
    for (let c = 0; c < n; c++)
      if (r || c)
        await press(root, `Line across, row ${r + 1}, column ${c + 1}`);
  for (let r = 0; r < n; r++)
    for (let c = 0; c <= n; c++)
      await press(root, `Line down, row ${r + 1}, column ${c + 1}`);
  expect(screenText(root)).toMatch(/Player \d wins!|It's a draw!/);
  const p = await saved();
  expect(p.dots.game).toBeNull();
  expect(p.dots.wins[0] + p.dots.wins[1] + p.dots.draws).toBe(1);
});

// Plays a whole game between two computer levels; returns the winner.
function cpuMatch(a: string, b: string, n: number) {
  let g = newGame(n);
  while (!isOver(g))
    g = draw(
      g,
      ...(cpuMove(g, g.turn === 1 ? a : b) as [string, number, number]),
    )!.game;
  return winner(g);
}

test('the computer takes an open box, and harder levels beat easier ones', () => {
  // Three sides of the top left box are drawn: medium and hard close it.
  let g = newGame(3, 'hard');
  for (const [k, r, c] of [
    ['h', 0, 0],
    ['v', 0, 0],
    ['h', 1, 0],
  ] as [string, number, number][])
    g = draw(g, k, r, c)!.game;
  expect(cpuMove(g, 'hard')).toEqual(['v', 0, 1]);
  expect(cpuMove(g, 'medium')).toEqual(['v', 0, 1]);
  let hardWins = 0;
  let mediumWins = 0;
  for (let i = 0; i < 40; i++) {
    if (cpuMatch('hard', 'easy', 4) === 1) hardWins++;
    if (cpuMatch('medium', 'easy', 4) === 1) mediumWins++;
  }
  expect(hardWins).toBeGreaterThan(35);
  expect(mediumWins).toBeGreaterThan(35);
});

test('playing the computer: it answers each line and the result is saved', async () => {
  const root = await renderApp();
  await press(root, 'Got it');
  await press(root, 'vs Computer');
  await press(root, 'Easy');
  await press(root, 'Small board');
  await press(root, 'Start game');
  expect(screenText(root)).toContain('You: tap between two dots');
  const wait = () =>
    ReactTestRenderer.act(async () => {
      await new Promise<void>(r => setTimeout(r, 700));
    });
  // Keep drawing free lines until the game ends, letting the computer answer.
  for (
    let turn = 0;
    turn < 40 && !/You win!|Computer wins!|It's a draw!/.test(screenText(root));
    turn++
  ) {
    const free = root.root.findAll(
      n =>
        typeof n.props.accessibilityLabel === 'string' &&
        n.props.accessibilityLabel.startsWith('Line') &&
        n.props.onPress &&
        !n.props.disabled,
    );
    if (free.length)
      await ReactTestRenderer.act(async () => free[0].props.onPress());
    await wait();
  }
  expect(screenText(root)).toMatch(/You win!|Computer wins!|It's a draw!/);
  const p = await saved();
  expect(p.dots.mode).toBe('cpu');
  expect(p.dots.vsCpu.easy.reduce((a: number, b: number) => a + b, 0)).toBe(1);
}, 60000);

test('three players take turns, and a tie at the top is a draw', () => {
  let g = newGame(3, null, 3);
  g = draw(g, 'h', 0, 0)!.game;
  expect(g.turn).toBe(2);
  g = draw(g, 'h', 0, 1)!.game;
  expect(g.turn).toBe(3);
  g = draw(g, 'h', 0, 2)!.game;
  expect(g.turn).toBe(1);
  expect(score(g)).toEqual([0, 0, 0]);
  const full = { ...g, boxes: [1, 1, 1, 1, 2, 2, 2, 2, 3] };
  expect(winner(full)).toBe(0);
  expect(winner({ ...full, boxes: [1, 1, 1, 1, 2, 2, 3, 3, 3] })).toBe(1);
});

test('choosing 3 players starts a game with three scores', async () => {
  const root = await renderApp();
  await press(root, 'Got it');
  await press(root, '3 players');
  await press(root, 'Small board');
  await press(root, 'Start game');
  expect(screenText(root)).toContain('Player 3');
  await press(root, 'Line across, row 1, column 1');
  await press(root, 'Line across, row 1, column 2');
  expect(screenText(root)).toContain('Player 3: tap between two dots');
  expect((await saved()).dots.game.players).toBe(3);
});
