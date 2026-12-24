import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import {
  hint,
  levelSettings,
  lineTo,
  makeLevel,
  newRound,
  select,
  spell,
  starsFor,
  validRound,
} from '../src/wordsearch/logic';
import { THEMES } from '../src/wordsearch/words';
import { encodeProgress } from '../src/progress';

const KEY = 'colorsort.progress';
type Root = ReactTestRenderer.ReactTestRenderer;
type Word = { word: string; cells: number[] };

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
    n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function',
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
  await openGame(root, 'Word Search');
  await settle();
  if (level) {
    await press(root, 'Got it'); // the rules pop up the first time
    await press(root, level);
  }
  return root;
}

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);
const save = (wordsearch: object, coins = 50) =>
  AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 1, coins, wordsearch, rulesSeen: ['wordsearch'] }),
  );

const level1 = makeLevel(1);

// Slides a finger over squares a → b (squares are numbered row by row).
async function swipe(root: Root, a: number, b: number) {
  const grid = root.root.find(n => n.props.accessibilityLabel === 'Letter grid');
  const px = (grid.props.style as Array<{ width?: number }>).find(s => s?.width)!.width!;
  const cell = px / level1.size;
  const at = (i: number) => ({
    nativeEvent: {
      locationX: ((i % level1.size) + 0.5) * cell,
      locationY: (Math.floor(i / level1.size) + 0.5) * cell,
    },
  });
  await ReactTestRenderer.act(async () => grid.props.onResponderGrant(at(a)));
  await ReactTestRenderer.act(async () => grid.props.onResponderMove(at(b)));
  await ReactTestRenderer.act(async () => grid.props.onResponderRelease(at(b)));
  await settle();
}
const ends = (w: Word) => [w.cells[0], w.cells[w.cells.length - 1]] as const;

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('rules', () => {
  test('word lists are clean and have no repeats', () => {
    const all = THEMES.flatMap(t => t.words);
    expect(new Set(all).size).toBe(all.length);
    all.forEach(w => expect(w).toMatch(/^[A-Z]{3,8}$/));
  });

  test('levels get bigger and add directions', () => {
    expect(levelSettings(1).size).toBe(6);
    expect(levelSettings(1).dirs).toHaveLength(2);
    expect(levelSettings(30).size).toBe(10);
    expect(levelSettings(30).dirs).toHaveLength(8);
    expect(levelSettings(30).count).toBe(10);
  });

  test('every level builds, hides each word once and is the same each time', () => {
    for (let n = 1; n <= 40; n++) {
      const p = makeLevel(n);
      expect(p.grid).toHaveLength(p.size * p.size);
      expect(p.words.length).toBeGreaterThanOrEqual(3);
      for (const w of p.words) expect(spell(p.grid, w.cells)).toBe(w.word);
      const names = p.words.map((w: Word) => w.word);
      expect([...names].sort()).toEqual(names);
    }
    expect(makeLevel(7).grid).toBe(makeLevel(7).grid);
  });

  test('lineTo snaps to straight and diagonal lines inside the board', () => {
    expect(lineTo(6, 7, 7)).toEqual([7]);
    expect(lineTo(6, 0, 3)).toEqual([0, 1, 2, 3]);
    expect(lineTo(6, 0, 18)).toEqual([0, 6, 12, 18]);
    expect(lineTo(6, 0, 21)).toEqual([0, 7, 14, 21]);
    expect(lineTo(6, 14, 10)).toEqual([14, 9, 4]); // off-line: nearest direction
    expect(lineTo(6, 4, 5)).toEqual([4, 5]);
  });

  test('selecting a word finds it, forwards or backwards', () => {
    const w = level1.words[0];
    const found = select(newRound(1), level1, w.cells);
    expect(found.result).toBe('found');
    expect(found.round.found).toEqual([0]);
    const back = select(newRound(1), level1, [...w.cells].reverse());
    expect(back.result).toBe('found');
    expect(select(found.round, level1, w.cells).result).toBe('again');
  });

  test('a wrong try is a mistake; one square is ignored', () => {
    const w = level1.words[0];
    const wrong = select(newRound(1), level1, w.cells.slice(0, 2));
    expect(wrong.result).toBe('wrong');
    expect(wrong.round.mistakes).toBe(1);
    expect(select(newRound(1), level1, [3]).result).toBe('none');
  });

  test('hints point at hidden words one by one, then run out', () => {
    let r = newRound(1);
    for (let i = 0; i < level1.words.length; i++) {
      const h = hint(r, level1)!;
      expect(h.word).toBe(i);
      r = h.round;
    }
    expect(hint(r, level1)).toBeNull();
  });

  test('stars and saved-round checks', () => {
    expect([0, 2, 3, 5, 6].map(starsFor)).toEqual([3, 3, 2, 2, 1]);
    expect(validRound(newRound(3))).toBe(true);
    expect(validRound({ level: 1, found: [0], mistakes: 2, hints: [1] })).toBe(true);
    expect(validRound({ level: 1, found: [99], mistakes: 0, hints: [] })).toBe(false);
    expect(validRound({ level: 1, found: [0, 0], mistakes: 0, hints: [] })).toBe(false);
    expect(validRound({ level: 0, found: [], mistakes: 0, hints: [] })).toBe(false);
    expect(validRound({ level: 1, found: [], mistakes: -1, hints: [] })).toBe(false);
    expect(validRound(null)).toBe(false);
  });
});

describe('screen', () => {
  test('the home screen has a Word Search card; level 1 lists its words', async () => {
    const root = await renderApp();
    expect(screenText(root)).toContain('Find all the hidden words');
    await press(root, 'Got it');
    await press(root, 'Level 1, 0 stars');
    const text = screenText(root);
    expect(text).toContain(`${level1.theme}`);
    expect(text).toContain(`${level1.words.length} words`);
    for (const w of level1.words) expect(text).toContain(w.word);
    expect((await saved()).wordsearch.round).toEqual(newRound(1));
  });

  test('sliding over a word finds it', async () => {
    const root = await renderApp('Level 1, 0 stars');
    const w = level1.words[0];
    await swipe(root, ...ends(w));
    expect(screenText(root)).toContain(`Found ${w.word}!`);
    const r = (await saved()).wordsearch.round;
    expect(r.found).toEqual([0]);
    expect(r.mistakes).toBe(0);
  });

  test('a wrong slide is a mistake', async () => {
    const root = await renderApp('Level 1, 0 stars');
    const w = level1.words[0];
    await swipe(root, w.cells[0], w.cells[1]);
    expect(screenText(root)).toContain('Not a word here! Mistakes: 1');
    expect((await saved()).wordsearch.round.mistakes).toBe(1);
  });

  test('tapping the first, then the last letter finds a word too', async () => {
    const root = await renderApp('Level 1, 0 stars');
    const w = level1.words[1];
    const [a, b] = ends(w);
    const grid = root.root.find(n => n.props.accessibilityLabel === 'Letter grid');
    const px = (grid.props.style as Array<{ width?: number }>).find(s => s?.width)!.width!;
    const cell = px / level1.size;
    const tap = async (i: number) => {
      const e = {
        nativeEvent: {
          locationX: ((i % level1.size) + 0.5) * cell,
          locationY: (Math.floor(i / level1.size) + 0.5) * cell,
        },
      };
      await ReactTestRenderer.act(async () => grid.props.onResponderGrant(e));
      await ReactTestRenderer.act(async () => grid.props.onResponderRelease(e));
      await settle();
    };
    await tap(a);
    expect(screenText(root)).toContain('Now tap the last letter');
    await tap(b);
    expect(screenText(root)).toContain(`Found ${w.word}!`);
  });

  test('finding the last word wins stars and coins and opens the next level', async () => {
    const all = level1.words as Word[];
    const rest = all.slice(1);
    await save({
      levels: { stars: {}, unlocked: 1 },
      round: { level: 1, found: rest.map((_, i) => i + 1), mistakes: 3, hints: [] },
    });
    const root = await renderApp();
    await press(root, 'Level 1, 0 stars');
    await swipe(root, ...ends(all[0]));
    const text = screenText(root);
    expect(text).toContain('All words found!');
    expect(text).toContain('3 mistakes');
    expect(text).toContain('+15');
    const s = await saved();
    expect(s.wordsearch.levels).toEqual({ stars: { 1: 2 }, unlocked: 2 });
    expect(s.coins).toBe(65);
    expect(s.wordsearch.round).toBeNull();
    await press(root, 'Next level');
    expect(screenText(root)).toContain('Level 2');
  });

  test('a hint costs coins; Restart clears the level', async () => {
    const root = await renderApp('Level 1, 0 stars');
    await press(root, 'Hint');
    let s = await saved();
    expect(s.coins).toBe(40);
    expect(s.wordsearch.round.hints).toEqual([0]);
    expect(screenText(root)).toContain('Hint: look at the ringed letter');
    await swipe(root, ...ends(level1.words[1]));
    await press(root, 'Restart');
    s = await saved();
    expect(s.wordsearch.round).toEqual(newRound(1));
  });

  test('a hint with too few coins says so', async () => {
    await save({ levels: { stars: {}, unlocked: 1 }, round: null }, 5);
    const root = await renderApp();
    await press(root, 'Level 1, 0 stars');
    await press(root, 'Hint');
    expect(screenText(root)).toContain('A hint costs 10 coins');
    expect((await saved()).coins).toBe(5);
  });

  test('a level in progress is kept when you come back', async () => {
    const root = await renderApp('Level 1, 0 stars');
    await swipe(root, ...ends(level1.words[0]));
    await press(root, 'Back');
    await press(root, 'Quit');
    await press(root, 'Home');
    await openGame(root, 'Word Search');
    await settle();
    await press(root, 'Level 1, 0 stars');
    expect(screenText(root)).toContain('Mistakes: \n0');
    expect((await saved()).wordsearch.round.found).toEqual([0]);
  });
});
