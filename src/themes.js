// Which themes exist. Some are bought with coins (see shop.js). The colors live
// in ColorSort.js; this file has no phone code, so it can be tested with Node.

// In the order they are shown in Settings. The numbers are the stars that used
// to open each theme: players who had already earned one keep it.
export const THEME_UNLOCKS = {
  space: 0,
  ocean: 0,
  forest: 10,
  candy: 25,
  sunset: 45,
  // Sold for coins only: no number of stars gives these away.
  winter: Infinity,
  galaxy: Infinity,
  neon: Infinity,
  desert: Infinity,
  volcano: Infinity,
  jungle: Infinity,
  aurora: Infinity,
};

// Stars from numbered levels (the daily puzzle doesn't count).
export const totalStars = stars =>
  Object.values(stars).reduce((a, b) => a + b, 0);
