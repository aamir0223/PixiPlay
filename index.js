/**
 * @format
 */

import React, { useCallback, useState } from 'react';
import { AppRegistry, View } from 'react-native';
import App from './App';
import LaunchScreen from './src/LaunchScreen';
import { name as appName } from './app.json';

// The launch picture lies over the app while it gets ready underneath.
function Root() {
  const [launching, setLaunching] = useState(true);
  const done = useCallback(() => setLaunching(false), []);
  return (
    <View style={{ flex: 1 }}>
      <App />
      {launching && <LaunchScreen onDone={done} />}
    </View>
  );
}

AppRegistry.registerComponent(appName, () => Root);
