// What the Turbo Ridge shop sells. Change amounts, prices and product ids here;
// the screen draws whatever is listed. No phone code here.

// Real-money packs need Google Play Billing, the products made in Play Console
// and a server that checks each receipt. None of that exists yet, so the shop
// shows them as "Coming soon", with no price and nothing to buy.
export const BILLING_READY = false;

// Once a day, free.
export const DAILY = { coins: 50, gems: 10, everyMs: 24 * 60 * 60 * 1000 };

// The four cars in the race. `top`, `acc` and `turn` match tools/turbo/game.html.
// Coin prices are in shop.js.
export const CARS = [
  {
    id: 'falcon',
    name: 'Falcon',
    rarity: 'Common',
    note: 'Balanced',
    top: 64,
    acc: 26,
    turn: 1.9,
  },
  {
    id: 'bolt',
    name: 'Bolt',
    rarity: 'Rare',
    note: 'Quick start',
    top: 63,
    acc: 33,
    turn: 2.0,
  },
  {
    id: 'viper',
    name: 'Viper',
    rarity: 'Epic',
    note: 'Top speed',
    top: 70,
    acc: 25,
    turn: 1.8,
  },
  {
    id: 'comet',
    name: 'Comet',
    rarity: 'Legendary',
    note: 'Sharp turning',
    top: 67,
    acc: 29,
    turn: 2.2,
  },
];

// Real-money packs. `productId` is the name to create in Play Console; `price`
// is only a note until Google Play supplies the real one.
export const MONEY_PACKS = {
  starter: {
    productId: 'turbo_starter',
    name: 'Starter Pack',
    coins: 10000,
    gems: 500,
    price: '₹599',
    once: true,
  },
  coins: [
    {
      productId: 'turbo_coins_1',
      name: 'Handful of coins',
      coins: 5000,
      bonus: 0,
      price: '₹79',
    },
    {
      productId: 'turbo_coins_2',
      name: 'Bag of coins',
      coins: 20000,
      bonus: 2000,
      price: '₹199',
    },
    {
      productId: 'turbo_coins_3',
      name: 'Chest of coins',
      coins: 50000,
      bonus: 8000,
      price: '₹399',
    },
  ],
  gems: [
    {
      productId: 'turbo_gems_1',
      name: 'Handful of gems',
      gems: 100,
      bonus: 0,
      price: '₹99',
    },
    {
      productId: 'turbo_gems_2',
      name: 'Bag of gems',
      gems: 500,
      bonus: 50,
      price: '₹299',
    },
    {
      productId: 'turbo_gems_3',
      name: 'Chest of gems',
      gems: 1000,
      bonus: 150,
      price: '₹499',
    },
  ],
};
