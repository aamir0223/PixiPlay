// Memory Match rules: cards lie face down in pairs. Turn two over; if they
// match they stay up, if not they turn back. Find every pair. Fewer wrong
// tries = more stars. No phone code here, so it can be tested with plain Node.
import { makeRandom, seedFromKey } from '../logic.js';

export const CARD_SETS = [
  {
    name: 'Animals',
    cards: [
      '🐶',
      '🐱',
      '🐭',
      '🐹',
      '🐰',
      '🦊',
      '🐻',
      '🐼',
      '🐨',
      '🐯',
      '🦁',
      '🐮',
      '🐷',
      '🐸',
      '🐵',
    ],
  },
  {
    name: 'Fruits',
    cards: [
      '🍎',
      '🍌',
      '🍇',
      '🍓',
      '🍒',
      '🍑',
      '🍍',
      '🥝',
      '🍉',
      '🍋',
      '🍐',
      '🥭',
      '🫐',
      '🥥',
      '🍊',
    ],
  },
  {
    name: 'Vehicles',
    cards: [
      '🚗',
      '🚕',
      '🚌',
      '🚓',
      '🚑',
      '🚒',
      '🚜',
      '🚲',
      '🛵',
      '🚂',
      '✈️',
      '🚁',
      '🚀',
      '⛵',
      '🚤',
    ],
  },
  {
    name: 'Treats',
    cards: [
      '🍕',
      '🍔',
      '🍟',
      '🌭',
      '🍿',
      '🧁',
      '🍩',
      '🍪',
      '🎂',
      '🍦',
      '🍫',
      '🍬',
      '🥨',
      '🧇',
      '🥞',
    ],
  },
  {
    name: 'Nature',
    cards: [
      '🌸',
      '🌻',
      '🌈',
      '⭐',
      '🌙',
      '☀️',
      '❄️',
      '🍀',
      '🌵',
      '🌴',
      '🍄',
      '🔥',
      '💧',
      '🌊',
      '⚡',
    ],
  },
  {
    name: 'Sports',
    cards: [
      '⚽',
      '🏀',
      '🏈',
      '⚾',
      '🎾',
      '🏐',
      '🏉',
      '🎱',
      '🏓',
      '🏸',
      '🥊',
      '⛳',
      '🛹',
      '🎳',
      '🥏',
    ],
  },
];

// How big level n is, which cards it uses, and how long all cards are shown
// at the start (seconds; 0 = no peek).
export function levelSettings(n) {
  const pairs =
    n <= 1
      ? 3
      : n <= 3
      ? 4
      : n <= 6
      ? 6
      : n <= 10
      ? 8
      : n <= 15
      ? 10
      : n <= 22
      ? 12
      : 15;
  const cards = pairs * 2;
  const cols =
    cards === 6 ? 3 : cards <= 16 ? 4 : cards === 20 ? 4 : cards === 24 ? 4 : 5;
  return {
    pairs,
    cols,
    set: CARD_SETS[(n - 1) % CARD_SETS.length],
    preview: n <= 3 ? 3 : n <= 10 ? 2 : n <= 15 ? 1 : 0,
  };
}

// A shuffled deck for level n: each picture twice.
export function makeDeck(n, rand) {
  const { pairs, set } = levelSettings(n);
  const pool = set.cards.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const deck = [...pool.slice(0, pairs), ...pool.slice(0, pairs)];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const makeRand = n =>
  makeRandom(seedFromKey(`memory:${n}:${Date.now()}`));

export function newRound(n, rand = makeRand(n)) {
  const deck = makeDeck(n, rand);
  return {
    level: n,
    deck,
    matched: deck.map(() => false),
    open: [],
    mistakes: 0,
  };
}

// Turns card i over. Returns { round, event } with event 'match', 'miss' or
// null (first card of two), or null if the card can't be turned now.
export function flip(round, i) {
  if (round.matched[i] || round.open.includes(i) || round.open.length >= 2)
    return null;
  const open = [...round.open, i];
  if (open.length < 2) return { round: { ...round, open }, event: null };
  const [a, b] = open;
  if (round.deck[a] === round.deck[b]) {
    const matched = round.matched.slice();
    matched[a] = true;
    matched[b] = true;
    return { round: { ...round, matched, open: [] }, event: 'match' };
  }
  return {
    round: { ...round, open, mistakes: round.mistakes + 1 },
    event: 'miss',
  };
}

// Turns two wrong cards back face down.
export const closeOpen = round =>
  round.open.length === 2 ? { ...round, open: [] } : round;

export const isDone = round => round.matched.every(Boolean);

// 3 stars for at most half as many wrong tries as pairs, 2 for at most as
// many as pairs, else 1.
export function starsFor(mistakes, pairs) {
  return mistakes <= Math.floor(pairs / 2) ? 3 : mistakes <= pairs ? 2 : 1;
}

// Is this saved round still a valid one?
export function validRound(r) {
  if (!r || typeof r !== 'object' || !Number.isInteger(r.level) || r.level < 1)
    return false;
  const { pairs } = levelSettings(r.level);
  return (
    Array.isArray(r.deck) &&
    r.deck.length === pairs * 2 &&
    r.deck.every(c => typeof c === 'string') &&
    Array.isArray(r.matched) &&
    r.matched.length === r.deck.length &&
    Array.isArray(r.open) &&
    r.open.length <= 2 &&
    Number.isInteger(r.mistakes) &&
    r.mistakes >= 0
  );
}
