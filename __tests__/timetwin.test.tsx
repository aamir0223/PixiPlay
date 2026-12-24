import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { START_COINS, winReward } from '../src/coins';
import {
  DRAWN,
  flipMoves,
  makeGhost,
  makeLevel,
  move,
  newRound,
  occupied,
  openDoors,
  play,
  starsFor,
  undo,
  validRound,
} from '../src/timetwin/logic';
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
const pressAll = async (root: Root, labels: string[]) => {
  for (const l of labels) await press(root, l);
};
const NAME: Record<string, string> = {
  U: 'Up',
  D: 'Down',
  L: 'Left',
  R: 'Right',
  W: 'Wait',
};
const walk = (root: Root, moves: string) =>
  pressAll(
    root,
    [...moves].map(m => NAME[m]),
  );

async function renderApp(level?: string) {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root, 'Time Twin');
  await settle();
  if (level) {
    await press(root, 'Got it'); // the rules pop up the first time
    await press(root, level);
  }
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);
const save = (timetwin: object, coins = START_COINS) =>
  AsyncStorage.setItem(
    KEY,
    encodeProgress({
      levelNumber: 1,
      coins,
      timetwin,
      rulesSeen: ['timetwin'],
    }),
  );

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('rules', () => {
  test('every level can be won with its goal number of ghosts, flipped or not', () => {
    for (let n = 1; n <= DRAWN * 4; n++) {
      const p = makeLevel(n);
      const r = play(p, p.solution, n);
      expect(r.failedAt).toBeNull();
      expect(r.won).toBe(true);
      expect(r.round.ghosts).toHaveLength(p.par);
    }
  });

  test('flipping changes moves the same way as the room', () => {
    expect(flipMoves('RUD', 1)).toBe('LUD');
    expect(flipMoves('RUD', 2)).toBe('RDU');
    expect(flipMoves('RUDLW', 3)).toBe('LDURW');
    expect(makeLevel(1 + DRAWN).cells.join('')).not.toBe(
      makeLevel(1).cells.join(''),
    );
  });

  test('a shut door stops you; a ghost on the plate opens it', () => {
    const p = makeLevel(1); // S a A E
    let r = newRound(1);
    r = move(p, r, 'R').round; // on the plate yourself
    const shut = move(p, r, 'R'); // you left the plate behind, so the door is shut
    expect(shut.result).toBe('door');
    expect(shut.round).toBe(r);
    r = makeGhost(p, r)!;
    expect(r.ghosts).toHaveLength(1);
    r = move(p, r, 'R').round;
    r = move(p, r, 'R').round; // the ghost holds the plate: the door lets you in
    expect(openDoors(p, r).has('A')).toBe(true);
    const done = move(p, r, 'R');
    expect(done.result).toBe('won');
  });

  test('walls and the edge of the room stop you', () => {
    const p = makeLevel(1);
    expect(move(p, newRound(1), 'U').result).toBe('wall');
    expect(move(p, newRound(1), 'L').result).toBe('wall');
  });

  test('a door with two plates needs both of them', () => {
    const p = makeLevel(3);
    expect(p.plates.a).toHaveLength(2);
    let r = newRound(3);
    r = move(p, r, 'L').round;
    r = makeGhost(p, r)!;
    // The ghost reaches its plate after one step; you have not reached the other.
    expect(openDoors(p, r).has('A')).toBe(false);
    r = move(p, r, 'R').round; // you step onto the second plate
    expect(openDoors(p, r).has('A')).toBe(true);
  });

  test('a ghost walks your steps again, then stands still', () => {
    const p = makeLevel(2);
    let r = newRound(2);
    r = move(p, r, 'D').round;
    r = move(p, r, 'D').round;
    const g = r.path;
    r = makeGhost(p, r)!;
    expect(r.path).toEqual([p.start]);
    expect([...occupied(r, 0)]).toEqual([g[0]]);
    expect([...occupied(r, 1)]).toEqual([g[1]]);
    expect([...occupied(r, 2)]).toEqual([g[2]]);
    expect([...occupied(r, 50)]).toEqual([g[2]]);
  });

  test('a ghost needs a step first, and there is a limit', () => {
    const p = makeLevel(1);
    expect(makeGhost(p, newRound(1))).toBeNull();
    let r = newRound(1);
    for (let i = 0; i < p.maxGhosts; i++) {
      r = move(p, r, 'R').round;
      r = makeGhost(p, r)!;
      expect(r).not.toBeNull();
    }
    r = move(p, r, 'R').round;
    expect(makeGhost(p, r)).toBeNull();
  });

  test('undo takes back a step, then the last ghost', () => {
    const p = makeLevel(1);
    let r = newRound(1);
    r = move(p, r, 'R').round;
    const withGhost = makeGhost(p, r)!;
    expect(undo(newRound(1))).toEqual(newRound(1));
    const stepped = move(p, withGhost, 'R').round;
    expect(undo(stepped)).toEqual(withGhost);
    expect(undo(withGhost)).toEqual(r);
  });

  test('waiting passes a step without moving', () => {
    const p = makeLevel(1);
    const r = move(p, newRound(1), 'W');
    expect(r.result).toBe('moved');
    expect(r.round.path).toEqual([p.start, p.start]);
  });

  test('stars and saved-round checks', () => {
    expect([0, 1, 2, 3, 4].map(g => starsFor(g, 2))).toEqual([3, 3, 3, 2, 1]);
    const p = makeLevel(1);
    expect(validRound(newRound(1))).toBe(true);
    expect(
      validRound({
        level: 1,
        ghosts: [[p.start, p.start + 1]],
        path: [p.start],
      }),
    ).toBe(true);
    expect(validRound({ level: 1, ghosts: [], path: [p.start + 1] })).toBe(
      false,
    );
    expect(validRound({ level: 1, ghosts: [], path: [p.start, 0] })).toBe(
      false,
    );
    expect(validRound({ level: 1, ghosts: [[p.start]], path: [p.start] })).toBe(
      false,
    );
    expect(
      validRound({ level: 1, ghosts: [], path: [p.start, p.start + 9] }),
    ).toBe(false);
    expect(validRound({ level: 0, ghosts: [], path: [p.start] })).toBe(false);
    expect(validRound(null)).toBe(false);
  });
});

describe('screen', () => {
  test('the home screen has a Time Twin card; level 1 shows the goal', async () => {
    const root = await renderApp();
    expect(screenText(root)).toContain('Walk to the ★ exit.');
    await press(root, 'Got it');
    await press(root, 'Level 1, 0 stars');
    const text = screenText(root);
    expect(text).toContain('Goal: 1 ghost or fewer');
    expect(text).toContain('Run 1');
    expect((await saved()).timetwin.round).toEqual(newRound(1));
  });

  test('a shut door says so and costs nothing', async () => {
    const root = await renderApp('Level 1, 0 stars');
    await walk(root, 'RR');
    expect(screenText(root)).toContain('The door is shut');
    expect((await saved()).timetwin.round.path).toHaveLength(2);
  });

  test('making a ghost and walking again wins level 1 with 3 stars and coins', async () => {
    const root = await renderApp('Level 1, 0 stars');
    await walk(root, 'R');
    await press(root, 'Make ghost');
    expect(screenText(root)).toContain('Ghost 1 saved!');
    expect(screenText(root)).toContain('Run 2');
    await walk(root, 'RRR');
    const text = screenText(root);
    expect(text).toContain('You made it!');
    expect(text).toContain('1 ghost used');
    const s = await saved();
    expect(s.timetwin.levels).toEqual({ stars: { 1: 3 }, unlocked: 2 });
    expect(s.coins).toBe(START_COINS + winReward(false, 0, 3));
    expect(s.timetwin.round).toBeNull();
    await press(root, 'Next level');
    expect(screenText(root)).toContain('Level 2');
  });

  test('Make ghost needs a step first', async () => {
    const root = await renderApp('Level 1, 0 stars');
    await press(root, 'Make ghost');
    expect(screenText(root)).toContain('Take a step first');
  });

  test('Undo brings back your last ghost; Restart starts the level again', async () => {
    const root = await renderApp('Level 1, 0 stars');
    await walk(root, 'R');
    await press(root, 'Make ghost');
    await press(root, 'Undo');
    let r = (await saved()).timetwin.round;
    expect(r.ghosts).toEqual([]);
    expect(r.path).toHaveLength(2);
    await press(root, 'Restart');
    r = (await saved()).timetwin.round;
    expect(r).toEqual(newRound(1));
  });

  test('a level in progress is kept when you come back', async () => {
    const root = await renderApp('Level 1, 0 stars');
    await walk(root, 'R');
    await press(root, 'Make ghost');
    await press(root, 'Back');
    await press(root, 'Quit');
    await press(root, 'Home');
    await openGame(root, 'Time Twin');
    await settle();
    await press(root, 'Level 1, 0 stars');
    expect(screenText(root)).toContain('Run 2');
    expect((await saved()).timetwin.round.ghosts).toHaveLength(1);
  });

  test('damaged saved data starts the level fresh', async () => {
    await save({
      levels: { stars: {}, unlocked: 1 },
      round: { level: 1, ghosts: [[999]], path: [1] },
    });
    const root = await renderApp();
    await press(root, 'Level 1, 0 stars');
    expect(screenText(root)).toContain('Run 1');
  });
});
