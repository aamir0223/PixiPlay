import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';

// The app opens on the home screen: wait for progress to load, then tap a game's card.
export async function openGame(root: ReactTestRenderer.ReactTestRenderer, title = 'Color Sort') {
  await ReactTestRenderer.act(async () => {
    await new Promise<void>(r => setTimeout(r, 0));
  });
  const card = root.root.find(n => n.props.accessibilityLabel === title && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => card.props.onPress());
  if (title === 'Color Sort') await pickCurrentLevel(root);
}

// Color Sort opens on its level page: tap the level in progress.
export async function pickCurrentLevel(root: ReactTestRenderer.ReactTestRenderer) {
  const saved = await AsyncStorage.getItem('colorsort.progress');
  let n = 1;
  try {
    n = JSON.parse(saved ?? '{}').levelNumber ?? 1;
  } catch {
    // A damaged save starts again at level 1.
  }
  const tile = root.root.find(
    node =>
      String(node.props.accessibilityLabel).startsWith(`Level ${n}, `) &&
      typeof node.props.onPress === 'function',
  );
  await ReactTestRenderer.act(async () => tile.props.onPress());
}
