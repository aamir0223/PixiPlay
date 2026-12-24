// What coins can buy. Levels still open by winning; only extras are sold.
// No phone code here, so it can be tested with plain Node.

export const PRICES = {
  theme: {
    forest: 400,
    candy: 600,
    sunset: 800,
    winter: 1000,
    galaxy: 1200,
    neon: 1500,
    desert: 1800,
    volcano: 2000,
    jungle: 2200,
    aurora: 2500,
  },
  car: { bolt: 600, viper: 1000, comet: 1500 },
  map: { night: 400, mountain: 600, valley: 600, desert: 800, snow: 1000 },
};

// `owned` is a list of 'kind:id' strings in the saved progress.
const isItem = (kind, id) =>
  Object.prototype.hasOwnProperty.call(PRICES, kind) &&
  Object.prototype.hasOwnProperty.call(PRICES[kind], id);

export const validOwned = list =>
  Array.isArray(list)
    ? list.filter(
        item => typeof item === 'string' && isItem(...item.split(':', 2)),
      )
    : [];

// Anything without a price is free.
export const owns = (owned, kind, id) =>
  !isItem(kind, id) || (owned ?? []).includes(`${kind}:${id}`);

// The progress after buying, or the same progress if it can't be bought.
export function buy(progress, kind, id) {
  if (!isItem(kind, id) || owns(progress.owned, kind, id)) return progress;
  const price = PRICES[kind][id];
  if (progress.coins < price) return progress;
  return {
    ...progress,
    coins: progress.coins - price,
    owned: [...(progress.owned ?? []), `${kind}:${id}`],
  };
}
