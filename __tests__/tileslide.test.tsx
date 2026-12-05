import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { makeLevel, slide, solvedTiles } from '../src/tileslide/logic';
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

const mounted: Root[] = [];
afterEach(async () => {
  while (mounted.length) {
    const r = mounted.pop()!;
    await ReactTestRenderer.act(async () => r.unmount());
  }
});

async function press(root: Root, label: string) {
  const node = root.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => node.props.onPress());
  await settle();
}

// Opens the app, then Tile Slide, then (optionally) a level.
async function renderApp(level?: string) {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root, 'Tile Slide');
  await settle();
  if (level) await press(root, level);
  return root;
}

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);
const tilesOnScreen = (root: Root) =>
  root.root.findAll(n => typeof n.props.accessibilityLabel === 'string' && n.props.accessibilityLabel.startsWith('Tile ') && n.props.onPress);

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('the home screen has a Tile Slide card that opens its levels', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('Slide the tiles back into order');
  const tile = (label: string) => root.root.find(n => n.props.accessibilityLabel === label && n.props.onPress);
  expect(tile('Level 1, 0 stars').props.disabled).toBe(false);
  expect(tile('Level 2, locked').props.disabled).toBe(true);
  await press(root, 'Level 1, 0 stars');
  const level = makeLevel(1);
  expect(screenText(root)).toContain(`3×3  ·  ★★★ in ${level.target} moves`);
  expect(tilesOnScreen(root).length).toBe(8);
  expect((await saved()).tileslide.round).toMatchObject({ level: 1, tiles: level.tiles, moves: 0 });
});

test('a tile next to the gap slides; a tile out of line does not', async () => {
  const root = await renderApp('Level 1, 0 stars');
  const { tiles } = makeLevel(1);
  const gap = tiles.indexOf(0);
  // A square in neither the gap's row nor its column.
  const off = tiles.findIndex((v, i) => Math.floor(i / 3) !== Math.floor(gap / 3) && i % 3 !== gap % 3);
  await press(root, `Tile ${tiles[off]}`);
  expect(screenText(root)).toContain('Move a tile in the same row or column as the gap');
  expect((await saved()).tileslide.round.moves).toBe(0);

  const next = gap % 3 > 0 ? gap - 1 : gap + 1;
  await press(root, `Tile ${tiles[next]}`);
  const r = (await saved()).tileslide.round;
  expect(r.moves).toBe(1);
  expect(r.tiles).toEqual(slide(tiles, 3, next)!.tiles);
  expect(screenText(root)).toContain('Moves: 1');
});

test('solving a level gives stars and coins, opens the next level and Next level plays it', async () => {
  const level = makeLevel(1);
  // One move from solved, after as many moves as the target: the last move makes it target + 1.
  const almost = slide(solvedTiles(3), 3, 7)!.tiles;
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 1, coins: 50, tileslide: { levels: { stars: {}, unlocked: 1 }, round: { level: 1, tiles: almost, moves: level.target } } }),
  );
  const root = await renderApp('Level 1, 0 stars');
  await press(root, 'Tile 8');
  const text = screenText(root);
  expect(text).toContain('Level 1 solved!');
  expect(text).toContain(`${level.target + 1} moves  ·  target ${level.target}`);
  expect(text).toContain('+15'); // 2 stars
  let s = await saved();
  expect(s.tileslide.levels).toEqual({ stars: { 1: 2 }, unlocked: 2 });
  expect(s.coins).toBe(65);
  expect(s.tileslide.round).toBeNull();

  await press(root, 'Next level');
  expect(screenText(root)).toContain('Level 2');
  s = await saved();
  expect(s.tileslide.round).toMatchObject({ level: 2, moves: 0 });
});

test('Restart puts the level back to its start', async () => {
  const root = await renderApp('Level 1, 0 stars');
  const { tiles } = makeLevel(1);
  const gap = tiles.indexOf(0);
  await press(root, `Tile ${tiles[gap % 3 > 0 ? gap - 1 : gap + 1]}`);
  expect((await saved()).tileslide.round.moves).toBe(1);
  await press(root, 'Restart');
  expect((await saved()).tileslide.round).toMatchObject({ tiles, moves: 0 });
  expect(screenText(root)).toContain('Moves: 0');
});
