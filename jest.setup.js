// Tests run without a phone, so use the storage library's in-memory stand-in.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
);

// Safe-area stand-in: reports fixed screen edges so the app renders in tests.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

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
