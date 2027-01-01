import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import {
  balloonSpeed,
  levelSettings,
  makeChoices,
  makeQuestion,
  newWorld,
  passed,
  starsFor,
  step,
  swayX,
  tap,
} from '../src/pop/logic';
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
  await openGame(root, 'Math Balloons');
  await settle();
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});
test('every sum has a whole answer and the choices hold it once', () => {
  const rand = makeRandom(7);
  for (let n = 1; n <= 60; n++) {
    const s = levelSettings(n);
    for (let k = 0; k < 50; k++) {
      const q = makeQuestion(n, rand);
      expect(Number.isInteger(q.answer)).toBe(true);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      const c = makeChoices(q.answer, s.choices, rand);
      expect(c).toHaveLength(s.choices);
      expect(new Set(c).size).toBe(s.choices);
      expect(c.filter(v => v === q.answer)).toHaveLength(1);
    }
  }
  expect(makeQuestion(1, makeRandom(1)).text).toMatch(/\+/);
  expect(makeQuestion(8, makeRandom(1)).text).toMatch(/−/);
  expect(makeQuestion(22, makeRandom(1)).text).toMatch(/×/);
  expect(makeQuestion(38, makeRandom(1)).text).toMatch(/÷/);
});

// Plays a level: `answer` says whether to pop the right balloon once it is on screen.
function play(n: number, answer: boolean) {
  const rand = makeRandom(3);
  let w = newWorld(n, 1.5, rand);
  for (let i = 0; i < 20000 && !w.over; i++) {
    w = step(w, 1 / 30, rand).world;
    const b = w.balloons.find(
      (x: any) => x.value === w.question.answer && x.y < 1.2,
    );
    if (answer && b) w = tap(w, swayX(b, w.t), b.y).world;
  }
  return w;
}

test('popping every right answer gives 3 stars; letting them fly away counts as misses', () => {
  const good = play(12, true);
  expect(good.over).toBe(true);
  expect(good.right).toBe(levelSettings(12).questions);
  expect(starsFor(good.mistakes)).toBe(3);
  const lazy = play(12, false);
  expect(lazy.over).toBe(true);
  expect(lazy.mistakes).toBe(levelSettings(12).questions);
  expect(starsFor(lazy.mistakes)).toBe(1);
  expect(passed(good)).toBe(true);
  expect(passed(lazy)).toBe(false);
  // Exactly half right is enough.
  expect(passed({ ...lazy, right: levelSettings(12).questions / 2 })).toBe(
    true,
  );
});

test('balloons start slower and get faster with every sum', () => {
  const q = levelSettings(1).questions;
  expect(balloonSpeed(1, 1)).toBeLessThan(levelSettings(1).speed);
  for (let k = 2; k <= q; k++)
    expect(balloonSpeed(1, k)).toBeGreaterThan(balloonSpeed(1, k - 1));
});

test('a wrong balloon is a mistake and disappears', () => {
  const rand = makeRandom(5);
  let w = newWorld(1, 1.5, rand);
  w = step(w, 2, rand).world;
  const wrong = w.balloons.find((b: any) => b.value !== w.question.answer)!;
  const res = tap(w, swayX(wrong, w.t), wrong.y);
  expect(res.event).toBe('wrong');
  expect(res.world.mistakes).toBe(1);
  expect(res.world.balloons).toHaveLength(w.balloons.length - 1);
});

test('the home screen has a Math Balloons card with rules; a level starts with a sum', async () => {
  const raf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  const root = await renderApp();
  expect(screenText(root)).toContain('Pop the balloon with the right answer!');
  await press(root, 'Got it');
  expect((await saved()).rulesSeen).toEqual(['pop']);
  await press(root, 'Level 1, 0 stars');
  const sky = root.root.find(
    n => n.props.accessibilityLabel === 'Sky' && n.props.onLayout,
  );
  await ReactTestRenderer.act(async () =>
    sky.props.onLayout({
      nativeEvent: { layout: { width: 400, height: 600 } },
    }),
  );
  expect(screenText(root)).not.toContain('Tap to start');
  expect(screenText(root)).toMatch(/\d+ \+ \d+ = \n\?/);
  globalThis.requestAnimationFrame = raf;
});
