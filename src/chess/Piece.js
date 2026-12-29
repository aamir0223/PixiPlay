// PixiPlay's own chess pieces: chunky rounded shapes on a 45 x 45 grid.
import React from 'react';
import Svg, { Path } from 'react-native-svg';

const circle = (x, y, r) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const BASE = 'M10 41v-3q0-3 3-3h19q3 0 3 3v3Z';

export const SHAPES = {
  p: [
    circle(22.5, 14, 6),
    'M15 35q0-7 4.5-12.5h6Q30 28 30 35Z',
    'M16 21h13v3H16Z',
    BASE,
  ],
  r: ['M12 8h5v4h3V8h5v4h3V8h5v10H12Z', 'M15 18h15l1.5 17h-18Z', BASE],
  n: ['M13 35q0-9 9-14l-8 3q-4 1-5-3 0-3 3-5l8-6 1-5 4 4q10 3 10 16v10Z', BASE],
  b: [
    circle(22.5, 7, 2.6),
    'M22.5 10q9 7 8 14-1 5-5 6h-6q-4-1-5-6-1-7 8-14Z',
    'M17 30h11l2 5H15Z',
    BASE,
  ],
  q: [
    circle(8, 14, 2.8),
    circle(15.5, 9, 2.8),
    circle(22.5, 7, 2.8),
    circle(29.5, 9, 2.8),
    circle(37, 14, 2.8),
    'M13 35l-4-19 8 9-1.5-14 7 13 7-13-1.5 14 8-9-4 19Z',
    BASE,
  ],
  k: [
    'M21 3h3v3h3v3h-3v13h-3V9h-3V6h3Z',
    'M13 35q-7-9-4-15 5-6 13.5 1 8.500-7 13.500-1 3 6-4 15Z',
    BASE,
  ],
};

export const LOOK = {
  w: { fill: '#fdf6e3', edge: '#4a3420' },
  b: { fill: '#3b2a5c', edge: '#f1e6ff' },
};

export default function Piece({ piece, size }) {
  const look = LOOK[piece === piece.toUpperCase() ? 'w' : 'b'];
  return (
    <Svg width={size} height={size} viewBox="0 0 45 45">
      {SHAPES[piece.toLowerCase()].map((d, i) => (
        <Path
          key={i}
          d={d}
          fill={look.fill}
          stroke={look.edge}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
