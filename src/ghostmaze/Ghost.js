import React from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

// A little ghost, tinted with its run's color.
export default function Ghost({ size, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path
        d="M20 3C11 3 7 10 7 18v17c2 3 5 1 6.500-1c2 3 5 3.500 6.500 0c1.500 3.500 4.500 3 6.500 0c1.500 2 4.500 4 6.500 1V18C33 10 29 3 20 3Z"
        fill="#ffffff"
        stroke={color}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Ellipse cx={15} cy={17} rx={2.6} ry={3.6} fill="#2b1d5c" />
      <Ellipse cx={25} cy={17} rx={2.6} ry={3.6} fill="#2b1d5c" />
      <Circle cx={15.8} cy={15.6} r={0.9} fill="#ffffff" />
      <Circle cx={25.8} cy={15.6} r={0.9} fill="#ffffff" />
      <Path
        d="M16 23q4 4 8 0"
        fill="none"
        stroke="#2b1d5c"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}
