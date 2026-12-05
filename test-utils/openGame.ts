import ReactTestRenderer from 'react-test-renderer';

// The app opens on the home screen: wait for progress to load, then tap a game's card.
export async function openGame(root: ReactTestRenderer.ReactTestRenderer, title = 'Color Sort') {
  await ReactTestRenderer.act(async () => {
    await new Promise<void>(r => setTimeout(r, 0));
  });
  const card = root.root.find(n => n.props.accessibilityLabel === title && typeof n.props.onPress === 'function');
  await ReactTestRenderer.act(async () => card.props.onPress());
}
