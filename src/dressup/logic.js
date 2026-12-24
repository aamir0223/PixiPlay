/* eslint-disable no-bitwise */
// Dress Up rules: every level is a place to dress for (beach, school, party,
// snow, sports). The player picks a top, bottom, shoes and one extra; each one
// that suits the place counts. From level 11 there are color wishes too.
import { PIECES, WARDROBE } from './art';

export const SLOTS = ['top', 'bottom', 'shoes', 'extra'];
export const TABS = ['hair', 'top', 'bottom', 'shoes', 'extra'];
export const TAB_NAMES = {
  hair: 'Hair',
  top: 'Top',
  bottom: 'Bottom',
  shoes: 'Shoes',
  extra: 'Accessories',
};

export const CLOTH_COLORS = [
  '#e5484d',
  '#ff8fb1',
  '#ffcf3f',
  '#5fbf4a',
  '#4aa3ff',
  '#8b5cf6',
  '#ffffff',
  '#2d2340',
];
// Tops are only wished for in colors both wardrobes have.
const TOP_WISHES = ['#e5484d', '#ffcf3f', '#5fbf4a', '#4aa3ff', '#8b5cf6'];
// Every boy's bottom comes in these three.
const BOTTOM_WISHES = ['#e5484d', '#5fbf4a', '#4aa3ff'];
// Shoes come in fewer colors: the ones both wardrobes have for each place.
const SHOE_WISHES = {
  beach: ['#ffcf3f', '#4aa3ff'],
  school: ['#e5484d', '#ffcf3f', '#5fbf4a', '#4aa3ff'],
  party: ['#e5484d', '#ffcf3f', '#4aa3ff'],
  winter: ['#ffcf3f', '#ffffff', '#2d2340'],
  sport: ['#e5484d', '#ffcf3f', '#5fbf4a', '#4aa3ff'],
  pirate: ['#ffcf3f', '#ffffff', '#2d2340'],
  space: ['#ffcf3f', '#ffffff', '#2d2340'],
  fire: ['#ffcf3f', '#ffffff', '#2d2340'],
  knight: ['#ffcf3f', '#ffffff', '#2d2340'],
  cowboy: ['#ffcf3f', '#ffffff', '#2d2340'],
  karate: ['#ffcf3f', '#4aa3ff'],
};
export const COLOR_NAMES = {
  '#e5484d': 'Red',
  '#ff8fb1': 'Pink',
  '#ffcf3f': 'Yellow',
  '#5fbf4a': 'Green',
  '#4aa3ff': 'Blue',
  '#8b5cf6': 'Purple',
  '#ffffff': 'White',
  '#2d2340': 'Black',
};
export const HAIR_COLORS = [
  '#2d1b12',
  '#6b3e26',
  '#c68642',
  '#f2d16b',
  '#e5484d',
  '#8b5cf6',
  '#ff8fb1',
  '#4aa3ff',
];

export const PLACES = {
  beach: {
    emoji: '🏖️',
    name: 'Beach day',
    task: 'Dress for a sunny day at the beach',
    stage: '#6cc6ee',
  },
  school: {
    emoji: '🏫',
    name: 'School day',
    task: 'Get ready for school',
    stage: '#d9b77a',
  },
  party: {
    emoji: '🎉',
    name: 'Party time',
    task: 'Dress up for a birthday party',
    stage: '#b06be8',
  },
  winter: {
    emoji: '❄️',
    name: 'Snow day',
    task: 'Keep warm for playing in the snow',
    stage: '#a9d4f5',
  },
  sport: {
    emoji: '⚽',
    name: 'Sports day',
    task: 'Get ready to run and play sports',
    stage: '#6fc35e',
  },
  pirate: {
    emoji: '🏴‍☠️',
    name: 'Pirate day',
    task: 'Dress up as a pirate and find the treasure',
    stage: '#4fb0d8',
  },
  space: {
    emoji: '🚀',
    name: 'Space day',
    task: 'Suit up for a trip to space',
    stage: '#2b2a63',
  },
  fire: {
    emoji: '🚒',
    name: 'Fire station',
    task: 'Get ready to help as a firefighter',
    stage: '#e8a08a',
  },
  knight: {
    emoji: '🏰',
    name: 'Knight day',
    task: 'Dress up as a brave knight',
    stage: '#a9c8f0',
  },
  cowboy: {
    emoji: '🤠',
    name: 'Cowboy day',
    task: 'Dress up for a day on the ranch',
    stage: '#f0b46a',
  },
  karate: {
    emoji: '🥋',
    name: 'Karate class',
    task: 'Get ready for karate class',
    stage: '#e9d3a6',
  },
};
const ORDER = [
  'beach',
  'school',
  'party',
  'winter',
  'sport',
  'pirate',
  'space',
  'fire',
  'knight',
  'cowboy',
  'karate',
];

// What suits each costume day, by piece name (on top of the pieces' own tags).
const THEMES = {
  pirate: [
    'Pirate shirt',
    'Pirate shorts',
    'Patched breeches',
    'Chain shorts',
    'Boots',
    'Pirate hat',
  ],
  space: [
    'Space jacket',
    'Cargo trousers',
    'Cargo joggers',
    'Jogger pants',
    'Boots',
    'Space helmet',
    'Jet pack',
  ],
  fire: ['Firefighter jacket', 'Firefighter pants', 'Boots', 'Fire helmet'],
  knight: [
    'Knight tunic',
    'Patched breeches',
    'Trousers with braces',
    'Boots',
    'Knight helmet',
    'Warrior helmet',
    'Cape',
  ],
  cowboy: [
    'Cowboy shirt',
    'Jeans',
    'Blue jeans',
    'Work jeans',
    'Flared jeans',
    'Ripped jeans',
    'Boots',
    'Cowboy hat',
    'Scarf',
    'Belt',
  ],
  karate: ['Karate jacket', 'Karate pants', 'Sandals', 'Belt'],
};

// Items a level can ask for by name.
export const KINDS = {
  hoodie: { slot: 'top', say: 'a hoodie', match: /hoodie/i },
  jacket: { slot: 'top', say: 'a jacket', match: /jacket/i },
  tee: { slot: 'top', say: 'a T-shirt', match: /\btee\b/i },
  coat: { slot: 'top', say: 'a coat', match: /coat|parka/i },
  sweater: { slot: 'top', say: 'a sweater', match: /sweater|cardigan/i },
  skirt: { slot: 'bottom', say: 'a skirt', match: /skirt|skort/i },
  shorts: { slot: 'bottom', say: 'shorts', match: /shorts/i },
  jeans: { slot: 'bottom', say: 'jeans', match: /jeans/i },
  trousers: {
    slot: 'bottom',
    say: 'trousers',
    match: /trousers|pants|chinos|joggers/i,
  },
  boots: { slot: 'shoes', say: 'boots', match: /boots/i },
  sneakers: { slot: 'shoes', say: 'sneakers', match: /sneakers/i },
  sandals: { slot: 'shoes', say: 'sandals', match: /sandals/i },
  hat: { slot: 'extra', say: 'a hat', match: /\b(hat|cap)\b/i },
  glasses: { slot: 'extra', say: 'glasses', match: /glasses|goggles/i },
  bag: { slot: 'extra', say: 'a bag', match: /bag|backpack|purse/i },
  helmet: { slot: 'extra', say: 'a helmet', match: /helmet/i },
};

const baseName = id => PIECES[id].name.replace(/ \d+$/, '');
export const isKind = (id, kind) => KINDS[kind].match.test(baseName(id));

// Can girl and boy both wear one that suits the place? Then 1, or 2 when one
// of them also has a fitting piece that is not one (so there is a choice).
function canAsk(kind, place) {
  // (Helmets suit party costumes, but asking for one there reads oddly.)
  if (kind === 'helmet' && place === 'party') return 0;
  const { slot } = KINDS[kind];
  let choice = false;
  for (const gender of ['girl', 'boy']) {
    const fitting = WARDROBE[gender][slot].filter(id => fits(id, place));
    const matching = fitting.filter(id => isKind(id, kind)).length;
    if (!matching) return 0;
    choice = choice || matching < fitting.length;
  }
  return choice ? 2 : 1;
}

// Levels 1–5 show ✨ on things that fit; from level 11 one color wish,
// from level 21 two.
export const HINT_LEVELS = 5;

// A small fixed shuffle per level, so the same level always asks the same thing.
function rand(level, k) {
  let x = (level * 2654435761 + k * 40503) % 4294967296;
  x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export function levelTask(level) {
  const place = ORDER[(level - 1) % ORDER.length];
  const wishes = [];
  const count = level > 20 ? 2 : level > 10 ? 1 : 0;
  const slots = ['top', 'bottom', 'shoes'];
  const first = rand(level, 1) % 3;
  for (let k = 0; k < count; k++) {
    const slot = slots[(first + k) % 3];
    const list = {
      // (The firefighter jacket has no purple.)
      top: TOP_WISHES.filter(c => place !== 'fire' || c !== '#8b5cf6'),
      bottom: BOTTOM_WISHES,
      shoes: SHOE_WISHES[place],
    }[slot];
    const color = list[rand(level, 10 + k) % list.length];
    wishes.push({ slot, color });
  }
  // From level 6 an item is asked for, and two from level 25. Never on a slot
  // that already has a color wish.
  const wants = [];
  const asks = level >= 25 ? 2 : level >= 6 ? 1 : 0;
  const free = Object.keys(KINDS).filter(
    k => !wishes.some(w => w.slot === KINDS[k].slot) && canAsk(k, place),
  );
  // Costume days can have one piece per slot; ask for it all the same.
  const choices = free.filter(k => canAsk(k, place) === 2);
  const open = choices.length ? choices : free;
  while (wants.length < asks && open.length) {
    const kind = open.splice(
      rand(level, 20 + wants.length) % open.length,
      1,
    )[0];
    const { slot } = KINDS[kind];
    if (!wants.some(w => w.slot === slot)) wants.push({ slot, kind });
  }
  return { place, wishes, wants, hints: level <= HINT_LEVELS };
}

// Every level starts in the vest and shorts of the body picture.
export function startOutfit(girl) {
  return {
    hair: { id: girl ? 'gh1' : 'bh1', color: '#6b3e26' },
    top: { id: 'pjtop', color: girl ? '#8b5cf6' : '#4aa3ff' },
    bottom: { id: 'pjpants', color: girl ? '#8b5cf6' : '#4aa3ff' },
    shoes: { id: 'slippers', color: girl ? '#ff8fb1' : '#ffffff' },
    extra: { id: 'none', color: '#e5484d' },
  };
}

export const isDress = outfit => !!PIECES[outfit.top.id].full;

export function fits(id, place) {
  return (
    PIECES[id].tags.includes(place) || !!THEMES[place]?.includes(baseName(id))
  );
}

// The color a slot shows: a dress is both top and bottom.
function shownColor(outfit, slot) {
  const worn = slot === 'bottom' && isDress(outfit) ? 'top' : slot;
  const { id, color } = outfit[worn];
  // A top with several colors counts as the color name of the one worn.
  const own = PIECES[id].shades?.find(s => s.hex === color);
  return own ? own.like : color;
}

// Checks an outfit: one line per slot and per color wish, and the stars.
export function judge(outfit, task) {
  const { place, wishes } = task;
  const lines = [];
  let good = 0;
  for (const slot of SLOTS) {
    const id =
      slot === 'bottom' && isDress(outfit) ? outfit.top.id : outfit[slot].id;
    const ok = fits(id, place);
    if (ok) good++;
    // (Shoes and accessories are numbered in the list; not worth showing.)
    const name = PIECES[id].name.replace(/ \d+$/, '');
    lines.push({
      key: slot,
      ok,
      text:
        id === 'none'
          ? 'No extra – add one!'
          : ok
          ? `${name} – just right`
          : `${name} – not for ${PLACES[place].name.toLowerCase()}`,
    });
  }
  let wishesMet = true;
  for (const w of wishes) {
    const ok = shownColor(outfit, w.slot) === w.color;
    if (!ok) wishesMet = false;
    lines.push({
      key: `wish-${w.slot}`,
      ok,
      text: `${COLOR_NAMES[w.color]} ${w.slot}${ok ? '' : ' was wished for'}`,
    });
  }
  let stars = good === 4 ? 3 : good === 3 ? 2 : good === 2 ? 1 : 0;
  if (!wishesMet) stars = Math.min(stars, 2);
  for (const w of task.wants ?? []) {
    const id =
      w.slot === 'bottom' && isDress(outfit)
        ? outfit.top.id
        : outfit[w.slot].id;
    const ok = isKind(id, w.kind);
    if (!ok) stars = Math.min(stars, 2);
    const say = KINDS[w.kind].say;
    lines.push({
      key: `want-${w.slot}`,
      ok,
      text: ok ? `You wore ${say}` : `You did not wear ${say}`,
    });
  }
  return { lines, good, stars };
}

// Is this saved choice of things to wear still valid for this player?
export function validOutfit(o, girl) {
  if (!o || typeof o !== 'object') return false;
  const ward = WARDROBE[girl ? 'girl' : 'boy'];
  return TABS.every(
    t => o[t] && ward[t].includes(o[t].id) && typeof o[t].color === 'string',
  );
}

export const genderOf = g => (g === 'boy' ? 'boy' : 'girl');
