// Each theme's panel, bar and text colors. The screens are styled in the
// purple of the Space theme; skinned() swaps those purples (and the gold of
// buttons) for the current theme's colors.

// [card, bottom bar, main text, second text, accent, text on the accent]
const TABLE = {
  ocean: ['#063B7A', '#032D5E', '#FFFFFF', '#CFE8FF', '#FFD400', '#1b1305'],
  forest: ['#14532D', '#0D3B22', '#FFFFFF', '#D4F5DC', '#FFD23F', '#1b1305'],
  candy: ['#8A148C', '#6A0D8B', '#FFFFFF', '#FFE4FF', '#FFDB33', '#1b1305'],
  sunset: ['#7A2E04', '#5A1F03', '#FFF9E6', '#FFD7B3', '#FFAB00', '#1b1305'],
  winter: ['#0D3A66', '#082B4D', '#FFFFFF', '#D4ECFF', '#3DBFFF', '#04203a'],
  galaxy: ['#2A0C6B', '#1A064B', '#FFFFFF', '#D7C8FF', '#A763FF', '#ffffff'],
  neon: ['#0B1B4D', '#071234', '#FFFFFF', '#B8D9FF', '#00E7FF', '#04203a'],
  desert: ['#7A3E0A', '#5A2C07', '#FFF9FF', '#FFE0B2', '#FFC107', '#1b1305'],
  volcano: ['#5C0A0A', '#420707', '#FFFFFF', '#FFCCCC', '#FF3D00', '#ffffff'],
  jungle: ['#0A5D2E', '#074820', '#FFFFFF', '#C8FAD7', '#22C55E', '#04230f'],
  aurora: ['#0F2B5C', '#0B1E42', '#FFFFFF', '#CFE7FF', '#7C3AED', '#ffffff'],
};

const parse = color => {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex)
    return [...[0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16)), 1];
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(color);
  if (!rgb) return null;
  const [r, g, b, a = 1] = rgb[1].split(',').map(Number);
  return [r, g, b, a];
};

export const rgba = (hex, alpha) => {
  const [r, g, b] = parse(hex);
  return `rgba(${r},${g},${b},${alpha})`;
};

const mix = (hex, amount) => {
  const [r, g, b] = parse(hex).map(v => Math.round(v + (255 - v) * amount));
  return `rgb(${r},${g},${b})`;
};

export const SKINS = Object.fromEntries(
  Object.entries(TABLE).map(
    ([key, [card, nav, text, soft, accent, onAccent]]) => [
      key,
      { card, nav, text, soft, accent, onAccent },
    ],
  ),
);

const GOLDS = ['#ffd23f', '#ffd84d', '#ffe066', '#ffcf3f'];
const INKS = ['#1b1305'];

// One color of a style, in the theme's colors.
export function recolor(skin, property, value) {
  if (typeof value !== 'string') return value;
  const lower = value.toLowerCase();
  const isText = property === 'color';
  if (GOLDS.includes(lower)) return isText ? value : skin.accent;
  if (INKS.includes(lower)) return isText ? skin.onAccent : value;
  const parts = parse(value);
  if (!parts) return value;
  const [r, g, b, a] = parts;
  if (isText && r + g + b === 765 && a === 1) return skin.text;
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const light = (max + min) / 2;
  if (max === min) return value;
  const d = (max - min) * 255;
  const hue =
    60 *
    (max * 255 === r
      ? ((g - b) / d + 6) % 6
      : max * 255 === g
      ? (b - r) / d + 2
      : (r - g) / d + 4);
  if (hue < 225 || hue > 292) return value; // not one of the purples
  const solid =
    light < 0.16
      ? skin.nav
      : light < 0.36
      ? skin.card
      : light < 0.6
      ? mix(skin.card, 0.2)
      : light < 0.74
      ? mix(skin.card, 0.38)
      : skin.soft;
  if (a >= 1) return solid;
  const [sr, sg, sb] = parse(solid);
  return `rgba(${sr},${sg},${sb},${a})`;
}

let current = 'space';

// Set by the app before its screens draw.
export const setSkin = key => {
  current = key;
};

export const skin = () => SKINS[current];

// Wraps a StyleSheet so that reading a style gives the current theme's colors.
export function skinned(sheet) {
  const cache = {};
  return new Proxy(sheet, {
    get(target, name) {
      const chosen = SKINS[current];
      const style = target[name];
      if (!chosen || !style || typeof style !== 'object') return style;
      const made = (cache[current] ??= {});
      made[name] ??= Object.fromEntries(
        Object.entries(style).map(([property, value]) => [
          property,
          /color$/i.test(property) ? recolor(chosen, property, value) : value,
        ]),
      );
      return made[name];
    },
  });
}
