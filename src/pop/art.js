// A glossy balloon with its knot and string.
import React from 'react';
import Svg, {
  Defs,
  Ellipse,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

// Drawn once per balloon; only its place changes while it floats.
export const BalloonArt = React.memo(function BalloonArt({ id, d, color }) {
  const gloss = `gloss${id}`;
  return (
    <Svg width={d} height={d * 1.75} viewBox="0 0 100 175">
      <Defs>
        <RadialGradient id={gloss} cx="35%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <Stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </RadialGradient>
      </Defs>
      <Path
        d="M50 120q-12 14 0 27t-3 27"
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Path d="M50 108L40 122H60Z" fill={color} />
      <Ellipse cx={50} cy={57} rx={48} ry={55} fill={color} />
      <Ellipse cx={50} cy={57} rx={48} ry={55} fill={`url(#${gloss})`} />
      <Path
        d="M18 42Q24 18 46 12"
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.85}
        strokeWidth={7}
        strokeLinecap="round"
      />
    </Svg>
  );
});
