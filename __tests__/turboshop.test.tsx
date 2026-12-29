import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import ShopScreen from '../src/turbo/shop/ShopScreen';
import { buyCar, claimDaily, dailyWait } from '../src/turbo/shop/logic';
import { DAILY } from '../src/turbo/shop/products';
import { decodeProgress, encodeProgress } from '../src/progress';

const start = (more: object = {}): any => ({
  coins: 700,
  gems: 0,
  owned: [],
  ...more,
});

test('the daily reward waits 24 hours, whatever the clock says', () => {
  const now = 1_000_000_000_000;
  const once = claimDaily(start(), now);
  expect([once.coins, once.gems]).toEqual([700 + DAILY.coins, DAILY.gems]);
  expect(claimDaily(once, now + DAILY.everyMs - 1)).toBe(once);
  expect(dailyWait(once, now - 10 * DAILY.everyMs)).toBe(DAILY.everyMs);
  expect(claimDaily(once, now + DAILY.everyMs).gems).toBe(2 * DAILY.gems);
});

test('nothing is bought twice or without enough money', () => {
  const bolt = buyCar(start(), 'bolt');
  expect([bolt.coins, bolt.owned]).toEqual([100, ['car:bolt']]);
  expect(buyCar(bolt, 'bolt')).toBe(bolt);
  expect(buyCar(bolt, 'viper')).toBe(bolt);
});

test('gems and the daily claim are saved', () => {
  const saved = { levelNumber: 1, ...claimDaily(start(), 123456) };
  const back = decodeProgress(encodeProgress(saved))!;
  expect([back.gems, back.turboShop]).toEqual([
    DAILY.gems,
    { claimedAt: 123456 },
  ]);
});

test('every tab draws, buying asks first, and an ad pays only when earned', async () => {
  let progress = start();
  let earned: () => void = () => {};
  const ad = { ready: true, watch: (onEarned: any) => (earned = onEarned) };
  let root: any;
  const draw = () => (
    <ShopScreen
      progress={progress}
      setProgress={(fn: any) => (progress = fn(progress))}
      ad={ad}
      selected="falcon"
      onSelect={() => {}}
      onClose={() => {}}
    />
  );
  await act(async () => {
    root = ReactTestRenderer.create(draw());
  });
  const press = async (label: string) => {
    await act(async () => {
      root.root
        .findAll(
          (n: any) => n.props.accessibilityLabel === label && n.props.onPress,
        )[0]
        .props.onPress();
    });
    await act(async () => root.update(draw()));
  };
  await press('Watch a video for coins');
  expect(progress.coins).toBe(700); // pressing gives nothing
  await act(async () => earned());
  expect(progress.coins).toBe(720);
  for (const tab of ['Coins', 'Gems', 'Cars']) await press(tab);
  await press('Buy Bolt');
  expect(progress.owned).toEqual([]); // not before "Buy"
  await press('Cancel');
  await press('Buy Bolt');
  await press('Confirm purchase');
  expect([progress.coins, progress.owned]).toEqual([120, ['car:bolt']]);
  await act(async () => root.unmount());
});

test('the shop still opens once the daily reward has been taken', async () => {
  const progress = claimDaily(start(), Date.now());
  let root: any;
  await act(async () => {
    root = ReactTestRenderer.create(
      <ShopScreen
        progress={progress}
        setProgress={() => {}}
        ad={{ ready: false, watch: () => {} }}
        selected="falcon"
        onSelect={() => {}}
        onClose={() => {}}
      />,
    );
  });
  for (const tab of ['Offers', 'Gems']) {
    await act(async () => {
      root.root
        .findAll(
          (n: any) => n.props.accessibilityLabel === tab && n.props.onPress,
        )[0]
        .props.onPress();
    });
    expect(JSON.stringify(root.toJSON())).toMatch(/Again in \d+h \d+m/);
  }
  await act(async () => root.unmount());
});
