import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';
import { levelSettings } from '../src/space/logic';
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

async function renderApp() {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted.push(root);
  await openGame(root, 'Space Dodge');
  await settle();
  return root;
}

const saved = async () => JSON.parse((await AsyncStorage.getItem(KEY)) as string);

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('the home screen has a Space Dodge card with rules and levels', async () => {
  const root = await renderApp();
  expect(screenText(root)).toContain('Dodge the rocks falling from space!');
  await press(root, 'Got it');
  expect((await saved()).rulesSeen).toEqual(['space']);
  await press(root, 'Level 1, 0 stars');
  const text = screenText(root);
  expect(text).toContain('Level 1');
  expect(text).toContain(`Survive ${levelSettings(1).seconds} seconds`);
  expect(text).toContain('Tap to start');
});

test('tapping Start starts the level; Settings pauses it', async () => {
  // Hold the game loop still: this test checks starting and pausing only.
  const raf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 0;
  const root = await renderApp();
  await press(root, 'Got it');
  await press(root, 'Level 1, 0 stars');
  // The play area gets its size from layout on a phone; give it one here.
  const area = root.root.find(n => n.props.accessibilityLabel === 'Space' && n.props.onLayout);
  await ReactTestRenderer.act(async () => area.props.onLayout({ nativeEvent: { layout: { width: 400, height: 600 } } }));
  await press(root, 'Start');
  expect(screenText(root)).not.toContain('Tap to start');
  await press(root, 'Settings');
  await press(root, 'Close settings');
  expect(screenText(root)).toContain('Tap to go on');
  globalThis.requestAnimationFrame = raf;
});
