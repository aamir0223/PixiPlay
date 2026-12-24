// Tests run without a phone, so use the storage library's in-memory stand-in.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
);

// Safe-area stand-in: reports fixed screen edges so the app renders in tests.
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

// Sound stand-in: tests have no speaker.
jest.mock('react-native-sound', () => {
  class Sound {
    static MAIN_BUNDLE = '';
    static setCategory() {}
    constructor(_name, _base, onLoad) {
      // Like a real phone, the sound finishes loading a moment later.
      if (onLoad) Promise.resolve().then(() => onLoad(null));
    }
    stop(cb) {
      if (cb) cb();
    }
    setVolume() {}
    play() {}
  }
  return { __esModule: true, default: Sound };
});

// Ads stand-in: tests have no ad network, so the banner renders nothing.
jest.mock('react-native-google-mobile-ads', () => {
  const fakeAd = () => ({
    addAdEventListener: () => () => {},
    load: () => {},
    show: () => {},
  });
  const mobileAds = () => ({
    setRequestConfiguration: () => Promise.resolve(),
    initialize: () => Promise.resolve([]),
  });
  return {
    __esModule: true,
    default: mobileAds,
    BannerAd: () => null,
    AdEventType: { LOADED: 'loaded', ERROR: 'error', CLOSED: 'closed' },
    RewardedAdEventType: { LOADED: 'rewarded_loaded', EARNED_REWARD: 'earned' },
    InterstitialAd: { createForAdRequest: () => fakeAd() },
    RewardedAd: { createForAdRequest: () => fakeAd() },
    BannerAdSize: { BANNER: 'BANNER' },
    MaxAdContentRating: { G: 'G' },
  };
});

jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));

// The theme's moving particles are decoration: their endless loops are left out.
jest.mock('./src/ThemeFx', () => () => null);
