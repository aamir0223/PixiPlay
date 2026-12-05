import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Vibration } from 'react-native';
import Sound from 'react-native-sound';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { dateKey, makeDailyLevel, pour, solve } from '../src/logic';
import { previousDay } from '../src/daily';
import { encodeProgress } from '../src/progress';

const KEY = 'colorsort.progress';
type Root = ReactTestRenderer.ReactTestRenderer;
type Node = ReactTestRenderer.ReactTestInstance;

function screenText(root: Root) {
  const parts: string[] = [];
  const walk = (c: unknown): void => {
    if (typeof c === 'string' || typeof c === 'number') parts.push(String(c));
    else if (Array.isArray(c)) c.forEach(walk);
    else if (c && typeof c === 'object' && 'props' in (c as object)) walk((c as { props: { children: unknown } }).props.children);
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
const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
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

async function tap(node: Node, arg?: unknown) {
  await ReactTestRenderer.act(async () => node.props.onPress?.(arg));
  await settle();
}

// The pressable whose own text contains `text`.
const byText = (root: Root, text: string) =>
  root.root.find(
    n =>
      typeof n.props.onPress === 'function' &&
      n.findAll(c => (c.type as unknown) === 'Text' && typeof c.props.children === 'string' && c.props.children.includes(text)).length > 0,
  );

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);
const today = dateKey();
const yesterday = previousDay(today);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

test('turning sound and vibration off in Settings silences the game and is saved', async () => {
  const play = jest.spyOn(Sound.prototype, 'play');
  const vibrate = jest.spyOn(Vibration, 'vibrate');
  const root = await renderApp();
  // Level 1: bottles 0-2 are full. Tapping one full bottle and then another is a wrong move.
  const bottles = () => root.root.findAll(n => n.props.hitSlop === 12 && typeof n.props.onPress === 'function');
  await tap(bottles()[0]);
  await tap(bottles()[1]);
  expect(play).toHaveBeenCalled();
  expect(vibrate).toHaveBeenCalled();

  await tap(root.root.find(n => n.props.accessibilityLabel === 'Settings' && n.props.onPress));
  const switches = root.root.findAll(n => n.props.onValueChange && n.props.accessibilityLabel);
  await ReactTestRenderer.act(async () => switches.find(n => n.props.accessibilityLabel === 'Sound')!.props.onValueChange(false));
  await ReactTestRenderer.act(async () => switches.find(n => n.props.accessibilityLabel === 'Vibration')!.props.onValueChange(false));
  await settle();
  await tap(root.root.find(n => n.props.accessibilityLabel === 'Close settings' && n.props.onPress));
  expect((await saved()).settings).toEqual({ sound: false, vibration: false });

  play.mockClear();
  vibrate.mockClear();
  await tap(bottles()[2]); // another wrong move
  expect(play).not.toHaveBeenCalled();
  expect(vibrate).not.toHaveBeenCalled();
});

test("the daily banner opens today's puzzle and Back returns to the level", async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('start a 🔥 streak');
  await tap(byText(root, "Today's puzzle"));
  expect(screenText(root)).toContain('Daily puzzle ·');
  expect(screenText(root)).toContain('Back to Level 1');
  const s = await saved();
  expect(s.daily.board.level.key).toBe(today); // today's board is saved
  expect(s.levelNumber).toBe(1); // the numbered level is untouched
  await tap(byText(root, 'Back to Level 1'));
  expect(screenText(root)).toContain('Level 1 · 3 colors');
});

// Saves today's daily puzzle as already solved, with the given streak history.
async function saveSolvedDaily(daily: object) {
  const level = makeDailyLevel(today);
  let tubes = level.tubes;
  const history = [];
  for (const [f, t] of solve(level.tubes)!) {
    history.push(tubes);
    tubes = pour(tubes, f, t);
  }
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 2, daily: { ...daily, board: { level, tubes, history }, stars: 0 } }),
  );
}

test("winning today's puzzle after yesterday's grows the streak by one", async () => {
  await saveSolvedDaily({ streak: 2, best: 2, lastWonDate: yesterday });
  const root = await renderApp();
  await tap(byText(root, "Today's puzzle"));
  expect(screenText(root)).toContain('Daily puzzle solved!');
  expect(screenText(root)).toContain('🔥 3-day streak');
  const s = await saved();
  expect(s.daily).toMatchObject({ streak: 3, best: 3, lastWonDate: today, stars: 3 });
  await tap(byText(root, 'Back to levels'));
  expect(screenText(root)).toContain("✓ Today's puzzle done  ·  🔥 3");
});

test('a missed day breaks the streak, and the best streak is kept', async () => {
  const threeDaysAgo = previousDay(previousDay(yesterday));
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 1, daily: { streak: 5, best: 5, lastWonDate: threeDaysAgo, board: null, stars: 0 } }),
  );
  const root = await renderApp();
  expect(screenText(root)).toContain('start a 🔥 streak');
  await saveSolvedDaily({ streak: 5, best: 5, lastWonDate: threeDaysAgo });
  const root2 = await renderApp();
  await tap(byText(root2, "Today's puzzle"));
  expect((await saved()).daily).toMatchObject({ streak: 1, best: 5, lastWonDate: today });
});

test("yesterday's win keeps the streak alive until today is played", async () => {
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 1, daily: { streak: 4, best: 4, lastWonDate: yesterday, board: null, stars: 0 } }),
  );
  const root = await renderApp();
  expect(screenText(root)).toContain('🔥 4 — keep it going!');
});
