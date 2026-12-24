import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { dateKey, makeDailyLevel, makeLevel, pour, solve } from '../src/logic';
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

// Every rendered app is closed after its test, so no animation keeps running into the next test.
const mounted: Root[] = [];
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

async function pressHint(root: Root) {
  const button = root.root.find(n => n.props.accessibilityLabel === 'Hint' && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => button.props.onPress());
  await settle();
}

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);

// A board already solved in the fewest moves.
function solvedBoard(level: ReturnType<typeof makeLevel>) {
  let tubes = level.tubes;
  const history = [];
  for (const [f, t] of solve(level.tubes)!) {
    history.push(tubes);
    tubes = pour(tubes, f, t);
  }
  return { level, tubes, history };
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('a new player has 50 coins and a hint costs 10, once per hint', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('\n50\n');
  await pressHint(root);
  expect(screenText(root)).toContain('Hint: follow the arrow');
  expect(screenText(root)).toContain('\n40\n');
  await pressHint(root); // the same hint is still showing: no charge
  expect((await saved()).coins).toBe(40);
});

test('without enough coins the hint is refused and nothing is charged', async () => {
  await AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 1, coins: 5 }));
  const root = await renderApp();
  await pressHint(root);
  expect(screenText(root)).toContain('A hint costs 10 coins');
  expect(screenText(root)).not.toContain('Hint: follow the arrow');
  expect((await saved()).coins).toBe(5);
});

test('winning a level with 3 stars pays 20 coins, only the first time', async () => {
  const level = makeLevel(4, '2026-01-01');
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 4, board: solvedBoard(level), stars: {}, unlocked: 4, coins: 50 }),
  );
  const root = await renderApp();
  expect(screenText(root)).toContain('+20');
  expect((await saved()).coins).toBe(70);

  // Reopening the same won board pays nothing more.
  await ReactTestRenderer.act(async () => mounted.pop()!.unmount());
  const again = await renderApp();
  expect(screenText(again)).not.toContain('+20');
  expect((await saved()).coins).toBe(80); // 70, plus 10 for the First Win goal
});

test("today's puzzle pays 30 coins", async () => {
  const today = dateKey();
  const daily = { streak: 0, best: 0, lastWonDate: null, board: solvedBoard(makeDailyLevel(today)), stars: 0 };
  await AsyncStorage.setItem(KEY, encodeProgress({ levelNumber: 1, coins: 50, daily }));
  const root = await renderApp();
  await ReactTestRenderer.act(async () => root.root.find(n => n.props.accessibilityLabel === 'Levels' && typeof n.props.onPress === 'function').props.onPress());
  const banner = root.root.find(
    n =>
      typeof n.props.onPress === 'function' &&
      n.findAll(c => (c.type as unknown) === 'Text' && String(c.props.children).includes("Today's puzzle")).length > 0,
  );
  await ReactTestRenderer.act(async () => banner.props.onPress());
  await settle();
  expect(screenText(root)).toContain('+30');
  expect((await saved()).coins).toBe(80);
});
