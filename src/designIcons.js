// Icons from the PixiPlay design sheet, drawn on a 24×24 grid.
import React from 'react';
import Svg, { Path } from 'react-native-svg';

// Drawn as lines.
const LINE = {
  home: 'M3.5 11 L12 3.5 L20.5 11 M6 9.5 V20 H10 V15 H14 V20 H18 V9.5',
  games:
    'M8 6.5 H16 C20 6.5 22 11 22.5 16 C23 19.500 20 21 18 18.500 L15.500 15.500 H8.500 L6 18.500 C4 21 1 19.500 1.500 16 C2 11 4 6.500 8 6.500 Z M8 9 V13 M6 11 H10 M15.500 10 H15.600 M17.500 12.500 H17.600',
  trophy:
    'M7 4 H17 V9 A5 5 0 0 1 7 9 Z M7 6 H4 Q4 11 8 11 M17 6 H20 Q20 11 16 11 M12 14 V18 M8 20 H16',
  profile:
    'M12 4 A4 4 0 1 1 11.9 4 M4.5 20 Q5 13.500 12 13.500 Q19 13.500 19.500 20 Z',
  search: 'M10.500 4 A6.5 6.5 0 1 1 10.4 4 M15.500 15.500 L20.500 20.500',
};

// Drawn as solid shapes. Holes come from the even-odd rule.
const SOLID = {
  all: 'M4 4 H10 V10 H4 Z M14 4 H20 V10 H14 Z M4 14 H10 V20 H4 Z M14 14 H20 V20 H14 Z',
  racing:
    'M8 6 H16 C20 6 22 11 22.500 16 C23 20 19.500 21 17.500 18.500 L15.500 16 H8.500 L6.500 18.500 C4.500 21 1 20 1.500 16 C2 11 4 6 8 6 Z M7 9 V11 H5 V13 H7 V15 H9 V13 H11 V11 H9 V9 Z M15 9 A1.3 1.3 0 1 0 15.1 9 Z M17.500 12 A1.3 1.3 0 1 0 17.6 12 Z',
  puzzle:
    'M4 7 H9 C7.500 2.500 15.500 2.500 14 7 H19 V11.500 C23.500 10 23.500 18 19 16.500 V21 H4 V16.500 C8.500 18 8.500 10 4 11.500 Z',
  arcade:
    'M21 3 C14 3 9 7 7.500 13 L11 16.500 C17 15 21 10 21 3 Z M15 7 A2 2 0 1 0 15.1 7 Z M8 9 L4 10 L2.500 14 L7 13.500 Z M15 16 L14 20 L10 21.500 L10.500 17 Z M6 15 L2.500 21.500 L9 18 Z',
  brain:
    'M12 2 A7 7 0 0 1 16 14.800 V17 H8 V14.800 A7 7 0 0 1 12 2 Z M9 18.500 H15 V20 Q15 22 12 22 Q9 22 9 20 Z',
  board:
    'M4 3 H20 Q21 3 21 4 V20 Q21 21 20 21 H4 Q3 21 3 20 V4 Q3 3 4 3 Z M8 6.5 A1.7 1.7 0 1 0 8.1 6.5 Z M16 6.5 A1.7 1.7 0 1 0 16.1 6.5 Z M12 10.3 A1.7 1.7 0 1 0 12.1 10.3 Z M8 14 A1.7 1.7 0 1 0 8.1 14 Z M16 14 A1.7 1.7 0 1 0 16.1 14 Z',
  words:
    'M10 3 H14 L21 21 H16.800 L15.600 17.500 H8.400 L7.200 21 H3 Z M9.600 14 H14.400 L12 7 Z',
  target:
    'M12 2 A10 10 0 1 1 11.9 2 Z M12 5.500 A6.5 6.5 0 1 0 12.1 5.500 Z M12 8.500 A3.5 3.5 0 1 1 11.9 8.500 Z',
  person:
    'M12 3 A4.5 4.5 0 1 1 11.9 3 Z M3.500 21 Q4 13.500 12 13.500 Q20 13.500 20.500 21 Z',
  computer:
    'M3 3 H21 Q22.500 3 22.500 4.500 V15.500 Q22.500 17 21 17 H14 V19 H17 V21.500 H7 V19 H10 V17 H3 Q1.500 17 1.500 15.500 V4.500 Q1.500 3 3 3 Z M4 5.500 V14.500 H20 V5.500 Z',
  crown: 'M3 7 L8 11 L12 4 L16 11 L21 7 L19 17.500 H5 Z M5 19 H19 V21 H5 Z',
  level: 'M3 12 H8 V21 H3 Z M9.500 4 H14.500 V21 H9.500 Z M16 9 H21 V21 H16 Z',
  players:
    'M9 4 A4 4 0 1 1 8.900 4 Z M1.500 20 Q2 13 9 13 Q16 13 16.500 20 Z M17 6 A3 3 0 1 1 16.900 6 Z M16.500 13 Q22.500 12.500 23 19 H18 Q18 15 16.500 13 Z',
};

export function Icon({ name, color = '#ffffff', size = 24 }) {
  const solid = SOLID[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={solid || LINE[name]}
        fill={solid ? color : 'none'}
        fillRule="evenodd"
        stroke={solid ? 'none' : color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
