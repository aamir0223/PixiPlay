import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';
import { openGame } from '../test-utils/openGame';

const KEY = 'colorsort.progress';
type Root = ReactTestRenderer.ReactTestRenderer;
let mounted: Root | null = null;

const settle = (ms = 0) =>
  ReactTestRenderer.act(async () => {
    await new Promise<void>(r => setTimeout(r, ms));
  });

beforeEach(() => AsyncStorage.clear());
afterEach(async () => {
  await ReactTestRenderer.act(async () => mounted?.unmount());
});

async function press(root: Root, label: string) {
  const node = root.root.find(
    n =>
      String(n.props.accessibilityLabel).startsWith(label) &&
      typeof n.props.onPress === 'function',
  );
  await ReactTestRenderer.act(async () => node.props.onPress());
  await settle();
}

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem(KEY)) as string);

test('a move is played, the computer answers, and the game is saved', async () => {
  let root!: Root;
  await ReactTestRenderer.act(async () => {
    root = ReactTestRenderer.create(<App />);
  });
  mounted = root;
  await openGame(root, 'Chess');
  await press(root, 'Start game');
  await press(root, 'e2, White pawn');
  await press(root, 'e4');
  await settle(900);
  const game = (await saved()).chess.game;
  expect(game.board[36]).toBe('P'); // e4
  expect(game.turn).toBe('w'); // black has replied
  await press(root, 'Undo');
  expect((await saved()).chess.game.board[52]).toBe('P'); // back on e2
});
