// Saves progress on the phone with AsyncStorage. Works offline.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { decodeProgress, encodeProgress } from './progress';

const KEY = 'colorsort.progress';

export async function loadProgress() {
  try {
    return decodeProgress(await AsyncStorage.getItem(KEY));
  } catch {
    return null; // storage unavailable: start fresh rather than crash
  }
}

// Saves are queued so an older save can never land after a newer one.
let queue = Promise.resolve();
export function saveProgress(progress) {
  const text = encodeProgress(progress);
  queue = queue.then(() => AsyncStorage.setItem(KEY, text)).catch(() => {});
  return queue;
}
