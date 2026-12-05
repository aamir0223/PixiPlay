import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import {
  flip,
  closeOpen,
  levelSettings,
  makeDeck,
  newRound,
  starsFor,
  validRound,
} from '../src/memory/logic';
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
  await openGame(root, 'Memory Match');
  await settle();
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});
test('each picture is on exactly two cards, and levels grow', () => {
  for (let n = 1; n <= 40; n++) {
    const s = levelSettings(n);
    const deck = makeDeck(n, makeRandom(n));
    expect(deck).toHaveLength(s.pairs * 2);
    const counts: Record<string, number> = {};
    deck.forEach((c: string) => (counts[c] = (counts[c] ?? 0) + 1));
    expect(Object.values(counts).every(v => v === 2)).toBe(true);
    expect(validRound(newRound(n, makeRandom(n)))).toBe(true);
  }
  expect(levelSettings(30).pairs).toBeGreaterThan(levelSettings(1).pairs);
  expect(levelSettings(20).preview).toBe(0);
});

test('two matching cards stay up; two different ones count as a wrong try', () => {
  let r = newRound(1, makeRandom(9));
  const a = 0;
  const twin = r.deck.findIndex(
    (c: string, i: number) => i !== a && c === r.deck[a],
  );
  const other = r.deck.findIndex((c: string) => c !== r.deck[a]);
  let res = flip(r, a)!;
  res = flip(res.round, other)!;
  expect(res.event).toBe('miss');
  expect(res.round.mistakes).toBe(1);
  expect(flip(res.round, twin)).toBeNull(); // wait for the two to turn back
  r = closeOpen(res.round);
  res = flip(flip(r, a)!.round, twin)!;
  expect(res.event).toBe('match');
  expect(res.round.matched[a] && res.round.matched[twin]).toBe(true);
  expect(starsFor(0, 3)).toBe(3);
  expect(starsFor(3, 3)).toBe(2);
  expect(starsFor(4, 3)).toBe(1);
});

test('playing level 1 on screen: find every pair and win', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('Each picture is on two cards.');
  await press(root, 'Got it');
  await press(root, 'Level 1, 0 stars');
  expect(screenText(root)).toContain('Look carefully');
  // Wait for the first look to end.
  await ReactTestRenderer.act(async () => {
    await new Promise<void>(r =>
      setTimeout(r, levelSettings(1).preview * 1000 + 100),
    );
  });
  const deck: string[] = (await saved()).memory.round.deck;
  const done = new Set<number>();
  for (let i = 0; i < deck.length; i++) {
    if (done.has(i)) continue;
    const j = deck.findIndex((c, k) => k !== i && c === deck[i]);
    await press(root, `Card ${i + 1}`);
    await press(root, `Card ${j + 1}`);
    done.add(i);
    done.add(j);
  }
  await ReactTestRenderer.act(async () => {
    await new Promise<void>(r => setTimeout(r, 500));
  });
  expect(screenText(root)).toContain('All pairs found!');
  const p = await saved();
  expect(p.memory.levels.stars).toEqual({ 1: 3 });
  expect(p.memory.round).toBeNull();
}, 15000);
