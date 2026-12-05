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
  extra: 'Extra',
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
};
const ORDER = ['beach', 'school', 'party', 'winter', 'sport'];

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
    const color = CLOTH_COLORS[rand(level, 10 + k) % CLOTH_COLORS.length];
    wishes.push({ slot, color });
  }
  return { place, wishes, hints: level <= HINT_LEVELS };
}

// Every level starts in pajamas and bunny slippers.
export function startOutfit(girl) {
  return {
    hair: { id: girl ? 'long' : 'short', color: '#6b3e26' },
    top: { id: 'pjtop', color: girl ? '#8b5cf6' : '#4aa3ff' },
    bottom: { id: 'pjpants', color: girl ? '#8b5cf6' : '#4aa3ff' },
    shoes: { id: 'slippers', color: girl ? '#ff8fb1' : '#ffffff' },
    extra: { id: 'none', color: '#e5484d' },
  };
}

export const isDress = outfit => !!PIECES[outfit.top.id].full;

export function fits(id, place) {
  return PIECES[id].tags.includes(place);
}

// The color a slot shows: a dress is both top and bottom.
function shownColor(outfit, slot) {
  return slot === 'bottom' && isDress(outfit)
    ? outfit.top.color
    : outfit[slot].color;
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
    const name = PIECES[id].name;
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
