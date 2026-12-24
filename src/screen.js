// The room a game has to draw in: the window, less the strip for the ad.
import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';

export const AD_STRIP = 62; // a 50 banner with a little space above and below
export const AdSpace = createContext(0);

export function useScreenSize() {
  const { width, height } = useWindowDimensions();
  return { width, height: height - useContext(AdSpace) };
}
