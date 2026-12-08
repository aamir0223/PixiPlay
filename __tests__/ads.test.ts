import {
  INTERSTITIAL_EVERY,
  INTERSTITIAL_MIN_GAP_MS,
  REWARD_COINS,
  shouldShowInterstitial,
} from '../src/adsLogic';

describe('when ads may show', () => {
  const base = {
    levelsDone: INTERSTITIAL_EVERY,
    ready: true,
    now: 1e6,
    last: null,
  };

  test('shows when an ad is ready and none showed yet', () => {
    expect(shouldShowInterstitial(base)).toBe(true);
  });

  test('never shows when no ad is ready, so play is never blocked', () => {
    expect(shouldShowInterstitial({ ...base, ready: false })).toBe(false);
  });

  test('waits for the minimum gap since the last ad', () => {
    const last = base.now - (INTERSTITIAL_MIN_GAP_MS - 1);
    expect(shouldShowInterstitial({ ...base, last })).toBe(false);
    expect(
      shouldShowInterstitial({
        ...base,
        last: base.now - INTERSTITIAL_MIN_GAP_MS,
      }),
    ).toBe(true);
  });

  test('only every Nth level', () => {
    if (INTERSTITIAL_EVERY > 1)
      expect(
        shouldShowInterstitial({ ...base, levelsDone: INTERSTITIAL_EVERY + 1 }),
      ).toBe(false);
  });

  test('a rewarded ad pays a small whole number of coins', () => {
    expect(Number.isInteger(REWARD_COINS)).toBe(true);
    expect(REWARD_COINS).toBeGreaterThan(0);
    expect(REWARD_COINS).toBeLessThanOrEqual(50);
  });
});
