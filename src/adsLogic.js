// Rules for when ads may show. No phone code here, so it can be tested with plain Node.

export const INTERSTITIAL_EVERY = 1; // a full-screen ad after every N levels won
export const INTERSTITIAL_MIN_GAP_MS = 60 * 1000; // but never twice within this time
export const REWARD_COINS = 20; // coins for watching one rewarded ad

// Should the full-screen ad show now? `levelsDone` counts levels finished in
// this run of the app (this one included); `last` is when one last showed.
export function shouldShowInterstitial({ levelsDone, ready, now, last }) {
  if (!ready) return false;
  if (levelsDone % INTERSTITIAL_EVERY !== 0) return false;
  return last === null || now - last >= INTERSTITIAL_MIN_GAP_MS;
}
