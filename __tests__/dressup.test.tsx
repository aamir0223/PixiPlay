import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import {
  judge,
  levelTask,
  fits,
  startOutfit,
  validOutfit,
} from '../src/dressup/logic';
import { WARDROBE, PIECES, HAIR } from '../src/dressup/art';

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
  await openGame(root, 'Dress Up');
  await settle();
  return root;
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});
test('level 1 is the beach: pajamas fail, a beach outfit gets 3 stars', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('Switch between Girl and Boy any time.');
  await press(root, 'Got it');
  await press(root, 'Level 1, 0 stars');
  expect(screenText(root)).toContain('Dress for a sunny day at the beach!');

  await press(root, 'Done');
  expect(screenText(root)).toContain('Not quite…');
  await press(root, 'Try again');

  await press(root, 'Kitty tee');
  await press(root, 'Bottom');
  await press(root, 'Wide shorts');
  await press(root, 'Shoes');
  await press(root, 'Sandals 31');
  await press(root, 'Accessories');
  await press(root, 'Sun hat 53');
  await press(root, 'Done');
  expect(screenText(root)).toContain('Perfect!');
  const p = await saved();
  expect(p.dressup.levels.stars).toEqual({ 1: 3 });
  expect(p.dressup.levels.unlocked).toBe(2);
});

test('the Girl/Boy switch is saved', async () => {
  const root = await renderApp();
  await press(root, 'Got it');
  await press(root, 'Level 1, 0 stars');
  await press(root, 'Boy');
  expect((await saved()).dressup.gender).toBe('boy');
});

test('every place has something that fits in every slot, for girls and boys', () => {
  for (const g of ['girl', 'boy'] as const) {
    for (let level = 1; level <= 11; level++) {
      const { place } = levelTask(level);
      for (const slot of ['top', 'bottom', 'shoes', 'extra'] as const) {
        const ids = WARDROBE[g][slot].filter((id: string) => fits(id, place));
        expect(ids.length).toBeGreaterThan(0);
      }
    }
    expect(validOutfit(startOutfit(g === 'girl'), g === 'girl')).toBe(true);
  }
});

test('color wishes start at level 11 and a missed wish caps at 2 stars', () => {
  expect(levelTask(10).wishes).toHaveLength(0);
  expect(levelTask(11).wishes).toHaveLength(1);
  expect(levelTask(21).wishes).toHaveLength(2);
  const task = {
    place: 'beach',
    wishes: [{ slot: 'top', color: '#4aa3ff' }],
    hints: false,
  };
  const outfit = {
    ...startOutfit(true),
    top: { id: 'sundress', color: '#e5484d' },
    shoes: { id: 'sandals', color: '#ffffff' },
    extra: { id: 'sunhat', color: '#ffcf3f' },
  };
  expect(judge(outfit, task).good).toBe(4); // the sundress counts as top and bottom
  expect(judge(outfit, task).stars).toBe(2);
  expect(
    judge({ ...outfit, top: { id: 'sundress', color: '#4aa3ff' } }, task).stars,
  ).toBe(3);
});

test('every tab, piece and color button works for both characters', async () => {
  const root = await renderApp();
  await press(root, 'Got it');
  await press(root, 'Level 1, 0 stars');
  const tabs = [
    ['hair', 'Hair'],
    ['top', 'Top'],
    ['bottom', 'Bottom'],
    ['shoes', 'Shoes'],
    ['extra', 'Accessories'],
  ] as const;
  const swatches = () =>
    root.root
      .findAll(
        n =>
          /^(Color \d|Hair color|Red|Pink|Yellow|Green|Blue|Purple|White|Black)$/.test(
            n.props.accessibilityLabel ?? '',
          ) && typeof n.props.onPress === 'function',
      )
      .map(n => n.props.onPress as () => void);
  for (const [gender, button] of [
    ['girl', 'Girl'],
    ['boy', 'Boy'],
  ] as const) {
    await press(root, button);
    for (const [tab, label] of tabs) {
      await press(root, label);
      const ids = WARDROBE[gender][tab];
      for (const id of [ids[1], ids[2], ids[ids.length - 1], ids[0]]) {
        const piece: any =
          tab === 'hair' ? (HAIR as any)[id] : (PIECES as any)[id];
        await press(root, piece.name);
        for (let k = 0; k < swatches().length; k++) {
          await ReactTestRenderer.act(async () => swatches()[k]());
        }
      }
    }
    await press(root, 'Random');
    await press(root, 'Reset');
  }
}, 120000);
