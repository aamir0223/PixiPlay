import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { makeLevel, hint, pour } from '../src/logic';
import { encodeProgress } from '../src/progress';

const KEY = 'colorsort.progress';

// All text on screen, joined, so tests can look for words.
function screenText(root: ReactTestRenderer.ReactTestRenderer) {
  const parts: string[] = [];
  root.root.findAll(n => typeof n.type === 'string' && (n.type as unknown) === 'Text').forEach(n => {
    const walk = (c: unknown): void => {
      if (typeof c === 'string' || typeof c === 'number') parts.push(String(c));
      else if (Array.isArray(c)) c.forEach(walk);
      else if (c && typeof c === 'object' && 'children' in (c as object)) walk((c as { children: unknown }).children);
    };
    walk(n.props.children);
    parts.push('\n');
  });
  return parts.join('');
}

// Every rendered app is closed after its test, so no animation keeps running into the next test.
const mounted: ReactTestRenderer.ReactTestRenderer[] = [];
afterEach(async () => {
  while (mounted.length) {
    const r = mounted.pop()!;
    await ReactTestRenderer.act(async () => r.unmount());
  }
});

async function renderApp() {
  let root!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root);
  // Let the load from storage and the first save finish.
  await ReactTestRenderer.act(async () => {
    await new Promise<void>(r => setTimeout(r, 0));
  });
  return root;
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('a new player starts at level 1 and that board is saved', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('Level 1');
  const saved = JSON.parse((await AsyncStorage.getItem(KEY)) as string);
  expect(saved.levelNumber).toBe(1);
  expect(saved.board.tubes.length).toBe(saved.board.level.tubes.length);
});

test('a saved level, board, moves and theme come back on reopen', async () => {
  const level = makeLevel(4, '2026-01-01');
  const h = hint(level.tubes)!;
  const tubes = pour(level.tubes, h[0], h[1]);
  await AsyncStorage.setItem(
    KEY,
    encodeProgress({ levelNumber: 4, themeKey: 'ocean', board: { level, tubes, history: [level.tubes] } }),
  );
  const root = await renderApp();
  const text = screenText(root);
  expect(text).toContain('Level 4');
  expect(text).toContain('Moves: \n1'); // the move made before closing is kept
  // The theme switch lives in Settings: Ocean must be the selected one.
  const settings = root.root.find(n => n.props.accessibilityLabel === 'Settings' && n.props.onPress);
  await ReactTestRenderer.act(async () => settings.props.onPress());
  const ocean = root.root.find(
    n => n.props.accessibilityRole === 'button' && n.props.accessibilityState && n.findAll(c => c.props.children === 'Ocean').length > 0,
  );
  expect(ocean.props.accessibilityState.selected).toBe(true);
  const saved = JSON.parse((await AsyncStorage.getItem(KEY)) as string);
  expect(saved.board.tubes).toEqual(tubes); // the same board, not a new one
});

test('damaged saved data starts fresh instead of crashing', async () => {
  await AsyncStorage.setItem(KEY, '{not json');
  const root = await renderApp();
  expect(screenText(root)).toContain('Level 1');
});
