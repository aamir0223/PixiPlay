const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  // Watchman hangs on this Mac, so use Metro's built-in file watcher instead.
  resolver: { useWatchman: false },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
