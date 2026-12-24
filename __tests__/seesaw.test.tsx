import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { HINT_COST, START_COINS, winReward } from '../src/coins';
import {
  hint,
  inTray,
  isBalanced,
  levelSettings,
  makeLevel,
  newRound,
  pickUp,
  place,
  pulls,
  starsFor,
  validRound,
} from '../src/seesaw/logic';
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

async function press(root: Root, label: string) {
  const node = root.root.find(
    n =>
      n.props.accessibilityLabel === label &&
      typeof n.props.onPress === 'function',
  );
  await ReactTestRenderer.act(async () => node.props.onPress());
  await settle();
}

async function renderApp(level?: string) {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root, 'Seesaw Balance');
  await settle();
  if (level) {
    await press(root, 'Got it'); // the rules pop up the first time
    await press(root, level);
  }
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);
const level1 = makeLevel(1); // one fixed weight, one weight in the tray
const solved = (n: number) => {
  const p = makeLevel(n);
  let r = newRound(n);
  for (const [s, i] of Object.entries(p.solution))
    r = place(p, r, i as number, Number(s))!.round;
  return r;
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('rules', () => {
  test('levels grow: longer seesaw, more weights', () => {
    expect(levelSettings(1)).toEqual({
      half: 3,
      maxWeight: 4,
      fixedCount: 1,
      trayCount: 1,
    });
    expect(levelSettings(20).half).toBe(6);
    expect(levelSettings(20).trayCount).toBe(5);
  });

  test('every level can be balanced with the weights it gives', () => {
    for (let n = 1; n <= 60; n++) {
      const p = makeLevel(n);
      expect(p.tray).toHaveLength(levelSettings(n).trayCount);
      expect(p.fixed).toHaveLength(levelSettings(n).fixedCount);
      const r = solved(n);
      expect(isBalanced(p, r)).toBe(true);
      expect(r.tries).toBe(0);
    }
    expect(makeLevel(9)).toBe(makeLevel(9));
  });

  test('a weight pulls by weight × distance', () => {
    const p = {
      half: 3,
      fixed: [{ spot: -2, weight: 3 }],
      tray: [2, 5],
      solution: {},
    };
    expect(pulls(p, {})).toEqual({ left: 6, right: 0 });
    expect(pulls(p, { 3: 0, '-1': 1 })).toEqual({ left: 11, right: 6 });
  });

  test('spots: not fixed, taken, zero or off the seesaw', () => {
    const p = makeLevel(5);
    const fixedSpot = p.fixed[0].spot;
    const r = newRound(5);
    expect(place(p, r, 0, fixedSpot)).toBeNull();
    expect(place(p, r, 0, 0)).toBeNull();
    expect(place(p, r, 0, p.half + 1)).toBeNull();
    expect(place(p, r, 99, 1)).toBeNull();
    const free = [1, 2, 3, -3, -2].find(
      s =>
        s !== fixedSpot && !p.fixed.some((f: { spot: number }) => f.spot === s),
    )!;
    const one = place(p, r, 0, free)!.round;
    const other = [1, 2, 3, -1, -2, -3].find(
      s => s !== free && !p.fixed.some((f: { spot: number }) => f.spot === s),
    )!;
    expect(place(p, one, 1, free)).toBeNull(); // taken
    expect(place(p, one, 1, other)).not.toBeNull();
  });

  test('moving a weight frees its old spot', () => {
    const p = makeLevel(3);
    let r = newRound(3);
    const free = [-3, -2, -1, 1, 2, 3, 4].filter(
      s =>
        !p.fixed.some((f: { spot: number }) => f.spot === s) &&
        Math.abs(s) <= p.half,
    );
    r = place(p, r, 0, free[0])!.round;
    r = place(p, r, 0, free[1])!.round;
    expect(r.placed).toEqual({ [free[1]]: 0 });
    expect(inTray(p, r)).toEqual([1]);
  });

  test('only the last weight down can be a wrong try', () => {
    const p = level1; // tray [4]; the right answer is spot -3
    const first = place(p, newRound(1), 0, -1)!;
    expect(first.wrong).toBe(true);
    expect(first.round.tries).toBe(1);
    const again = place(p, pickUp(first.round, -1)!.round, 0, -3)!;
    expect(again.wrong).toBe(false);
    expect(isBalanced(p, again.round)).toBe(true);
    const p3 = makeLevel(3); // two tray weights
    const half = place(
      p3,
      newRound(3),
      0,
      [1, 2, 3, -1, -2, -3].find(
        s => !p3.fixed.some((f: { spot: number }) => f.spot === s),
      )!,
    )!;
    expect(half.wrong).toBe(false);
    expect(half.round.tries).toBe(0);
  });

  test('picking up returns the weight to the tray', () => {
    const r = solved(5);
    const p = makeLevel(5);
    const spot = Number(Object.keys(r.placed)[0]);
    const up = pickUp(r, spot)!;
    expect(up.weight).toBe((r.placed as Record<number, number>)[spot]);
    expect(inTray(p, up.round)).toEqual([up.weight]);
    expect(pickUp(r, 999)).toBeNull();
  });

  test('a hint moves a weight towards the known solution until it is solved', () => {
    const p = makeLevel(7);
    let r = newRound(7);
    for (let k = 0; k < p.tray.length; k++) {
      const next = hint(p, r)!;
      expect(next).not.toBeNull();
      r = next;
    }
    expect(isBalanced(p, r)).toBe(true);
    expect(hint(p, r)).toBeNull();
  });

  test('stars and saved-round checks', () => {
    expect([0, 1, 2, 4, 5].map(starsFor)).toEqual([3, 3, 2, 2, 1]);
    expect(validRound(newRound(1))).toBe(true);
    expect(validRound({ level: 1, placed: { '-1': 0 }, tries: 2 })).toBe(true);
    expect(validRound({ level: 1, placed: { '3': 0 }, tries: 0 })).toBe(false); // fixed spot
    expect(validRound({ level: 1, placed: { '-1': 5 }, tries: 0 })).toBe(false);
    expect(validRound({ level: 1, placed: { '-9': 0 }, tries: 0 })).toBe(false);
    expect(validRound({ level: 5, placed: { '1': 0, '2': 0 }, tries: 0 })).toBe(
      false,
    );
    expect(validRound({ level: 1, placed: [], tries: 0 })).toBe(false);
    expect(validRound({ level: 0, placed: {}, tries: 0 })).toBe(false);
    expect(validRound(null)).toBe(false);
  });
});

describe('screen', () => {
  test('the home screen has a Seesaw Balance card; level 1 shows the pulls', async () => {
    const root = await renderApp();
    expect(screenText(root)).toContain('Make the seesaw balance!');
    await press(root, 'Got it');
    await press(root, 'Level 1, 0 stars');
    const text = screenText(root);
    expect(text).toContain('Place all the weights');
    const f = level1.fixed[0];
    const pull = Math.abs(f.spot) * f.weight;
    expect(text).toContain(f.spot > 0 ? `${pull}` : '0');
    expect((await saved()).seesaw.round).toEqual(newRound(1));
  });

  test('tap a weight, then the right spot: balanced, 3 stars and coins', async () => {
    const root = await renderApp('Level 1, 0 stars');
    const spot = Number(Object.keys(level1.solution)[0]);
    await press(root, `Weight ${level1.tray[0]}`);
    expect(screenText(root)).toContain('Now tap a spot on the seesaw');
    await press(root, `Spot ${spot}`);
    const text = screenText(root);
    expect(text).toContain('Balanced!');
    expect(text).toContain('First go!');
    const s = await saved();
    expect(s.seesaw.levels).toEqual({ stars: { 1: 3 }, unlocked: 2 });
    expect(s.coins).toBe(START_COINS + winReward(false, 0, 3));
    expect(s.seesaw.round).toBeNull();
    await press(root, 'Next level');
    expect(screenText(root)).toContain('Level 2');
  });

  test('a wrong spot is a try; moving the weight fixes it', async () => {
    const root = await renderApp('Level 1, 0 stars');
    const right = Number(Object.keys(level1.solution)[0]);
    const wrong = [1, 2, -1, -2].find(
      s => s !== right && s !== level1.fixed[0].spot,
    )!;
    await press(root, `Weight ${level1.tray[0]}`);
    await press(root, `Spot ${wrong}`);
    expect(screenText(root)).toContain('Not balanced yet');
    expect((await saved()).seesaw.round.tries).toBe(1);
    await press(root, `Weight ${level1.tray[0]} at ${wrong}`); // pick it up again
    await press(root, `Spot ${right}`);
    expect(screenText(root)).toContain('Balanced!');
    expect(screenText(root)).toContain('1 try');
    expect((await saved()).seesaw.levels.stars[1]).toBe(3);
  });

  test('a fixed weight cannot be moved', async () => {
    const root = await renderApp('Level 1, 0 stars');
    const f = level1.fixed[0];
    await press(root, `Fixed weight ${f.weight} at ${f.spot}`);
    expect(screenText(root)).toContain('That weight is fixed');
  });

  test('tapping a spot first asks for a weight', async () => {
    const root = await renderApp('Level 1, 0 stars');
    const free = [1, 2, -1, -2].find(s => s !== level1.fixed[0].spot)!;
    await press(root, `Spot ${free}`);
    expect(screenText(root)).toContain('Tap a weight at the bottom first');
  });

  test('a hint costs coins and places a weight; Restart clears the level', async () => {
    const root = await renderApp('Level 1, 0 stars');
    await press(root, 'Hint');
    const s = await saved();
    expect(s.coins).toBe(START_COINS - HINT_COST + winReward(false, 0, 3));
    expect(screenText(root)).toContain('Balanced!');
    await press(root, 'Replay');
    expect((await saved()).seesaw.round).toEqual(newRound(1));
  });

  test('a hint with too few coins says so', async () => {
    await AsyncStorage.setItem(
      KEY,
      encodeProgress({ levelNumber: 1, coins: 5, rulesSeen: ['seesaw'] }),
    );
    const root = await renderApp();
    await press(root, 'Level 1, 0 stars');
    await press(root, 'Hint');
    expect(screenText(root)).toContain('A hint costs 10 coins');
    expect((await saved()).coins).toBe(5);
  });

  test('a level in progress is kept when you come back', async () => {
    const root = await renderApp('Level 1, 0 stars');
    const wrong = [1, 2, -1, -2].find(
      s =>
        s !== Number(Object.keys(level1.solution)[0]) &&
        s !== level1.fixed[0].spot,
    )!;
    await press(root, `Weight ${level1.tray[0]}`);
    await press(root, `Spot ${wrong}`);
    await press(root, 'Back');
    await press(root, 'Quit');
    await press(root, 'Home');
    await openGame(root, 'Seesaw Balance');
    await settle();
    await press(root, 'Level 1, 0 stars');
    expect(screenText(root)).toContain('Tries: 1');
    expect((await saved()).seesaw.round.placed).toEqual({ [wrong]: 0 });
  });
});
