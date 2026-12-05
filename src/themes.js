// Which themes exist and how many stars open each one. The colors live in
// ColorSort.js; this file has no phone code, so it can be tested with plain Node.

// In the order they are shown in Settings.
export const THEME_UNLOCKS = {
  space: 0,
  ocean: 0,
  forest: 10,
  candy: 25,
  sunset: 45,
};

// Stars from numbered levels (the daily puzzle doesn't count).
export const totalStars = stars =>
  Object.values(stars).reduce((a, b) => a + b, 0);

export const themeUnlocked = (key, total) =>
  key in THEME_UNLOCKS && total >= THEME_UNLOCKS[key];

// The theme opened by going from `before` to `after` total stars, or null.
export function newlyUnlockedTheme(before, after) {
  const key = Object.keys(THEME_UNLOCKS).find(
    k => THEME_UNLOCKS[k] > before && THEME_UNLOCKS[k] <= after,
  );
  return key ?? null;
}
