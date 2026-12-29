// Shop rules: what can be claimed or bought, and the progress afterwards.
// No phone code here.
import { PRICES, buy, owns } from '../../shop.js';
import { DAILY } from './products.js';

// How long until the daily reward can be taken again (0 = now). Moving the
// phone's clock back never makes the wait longer than one day.
export function dailyWait(progress, now) {
  const last = progress.turboShop?.claimedAt;
  if (!last) return 0;
  return Math.max(0, Math.min(DAILY.everyMs, last + DAILY.everyMs - now));
}

export function claimDaily(progress, now) {
  if (dailyWait(progress, now) > 0) return progress;
  return {
    ...progress,
    coins: progress.coins + DAILY.coins,
    gems: (progress.gems ?? 0) + DAILY.gems,
    turboShop: { ...progress.turboShop, claimedAt: now },
  };
}

// Why a car can't be bought, or null if it can.
export function carProblem(progress, id) {
  if (owns(progress.owned, 'car', id)) return 'You already have this car.';
  const short = PRICES.car[id] - progress.coins;
  return short > 0 ? `You need ${short} more coins.` : null;
}

export const buyCar = (progress, id) => buy(progress, 'car', id);

export function timeLeft(ms) {
  const minutes = Math.ceil(ms / 60000);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
