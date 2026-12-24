import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import Turbo from '../src/turbo/Turbo';

test('Turbo Ridge pays coins for a podium finish and can exit', async () => {
  let progress = { coins: 50, settings: { sound: true } };
  const setProgress = (fn: any) => (progress = fn(progress));
  const onHome = jest.fn();
  let root: any;
  await act(async () => {
    root = ReactTestRenderer.create(
      <Turbo progress={progress} setProgress={setProgress} onHome={onHome} />,
    );
  });
  const send = (data: object) =>
    root.root
      .findByType('WebView' as any)
      .props.onMessage({ nativeEvent: { data: JSON.stringify(data) } });
  send({ type: 'finish', place: 1 });
  expect(progress.coins).toBe(65);
  send({ type: 'finish', place: 4 });
  expect(progress.coins).toBe(65);
  send({ type: 'exit' });
  expect(onHome).toHaveBeenCalled();
});

test('Turbo Ridge pays nothing when no rewarded ad is ready', async () => {
  let progress = { coins: 50, settings: { sound: true } };
  const setProgress = (fn: any) => (progress = fn(progress));
  let root: any;
  await act(async () => {
    root = ReactTestRenderer.create(
      <Turbo progress={progress} setProgress={setProgress} onHome={() => {}} />,
    );
  });
  await act(async () => {
    root.root
      .findByType('WebView' as any)
      .props.onMessage({ nativeEvent: { data: '{"type":"ad"}' } });
  });
  expect(progress.coins).toBe(50);
});

test('cars and maps are bought with coins, and only if there are enough', async () => {
  let progress: any = { coins: 800, owned: [], settings: { sound: true } };
  const setProgress = (fn: any) => (progress = fn(progress));
  let root: any;
  await act(async () => {
    root = ReactTestRenderer.create(
      <Turbo progress={progress} setProgress={setProgress} onHome={() => {}} />,
    );
  });
  const buyIt = (kind: string, id: string) =>
    root.root.findByType('WebView' as any).props.onMessage({
      nativeEvent: { data: JSON.stringify({ type: 'buy', kind, id }) },
    });
  buyIt('car', 'bolt'); // 600
  buyIt('car', 'viper'); // 1000: not enough left
  buyIt('car', 'bolt'); // already owned: not charged twice
  buyIt('map', 'nowhere');
  expect(progress.coins).toBe(200);
  expect(progress.owned).toEqual(['car:bolt']);
});
