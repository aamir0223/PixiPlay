// Coins: earned by winning, spent on hints. No phone code here, so it can be
// tested with plain Node.

export const START_COINS = 50; // a new player can take 5 hints
export const HINT_COST = 10;
export const DAILY_REWARD = 30; // once per day
export const BOTTLE_COST = 30; // one extra empty bottle, once per level
export const UNDO_COST = 10; // Merge Numbers: take back one swipe

// Coins a level is worth with this many stars: 1★ 10, 2★ 15, 3★ 20.
const levelValue = stars => (stars > 0 ? 5 + 5 * stars : 0);

// Coins for a win. `before` is the best stars already won here (0 = never won).
// Replaying pays only the extra for beating your old stars, so coins can't be farmed.
// The daily puzzle pays once per day.
export function winReward(daily, before, stars) {
  if (daily) return before > 0 ? 0 : DAILY_REWARD;
  return Math.max(0, levelValue(stars) - levelValue(before));
}
