// "Share with friends": the phone's own share sheet with the store link.
import { Share } from 'react-native';

export const STORE_LINK =
  'https://play.google.com/store/apps/details?id=com.pixiplay.app';

export function shareApp() {
  return Share.share({
    message: `Play PixiPlay with me! Puzzles, racing and more: ${STORE_LINK}`,
  }).catch(() => {}); // no app to share with, or the sheet could not open
}
