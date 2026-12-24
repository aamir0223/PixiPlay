// A glossy balloon with its knot and string, and the little sum icon.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { Text } from '../text';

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

const KEYS = [
  ['+', '#1f6fe0'],
  ['−', '#1f6fe0'],
  ['×', '#1f6fe0'],
  ['=', '#ff9a1f'],
];

export function SumIcon() {
  return (
    <View style={styles.icon}>
      {KEYS.map(([sign, color]) => (
        <View key={sign} style={[styles.key, { backgroundColor: color }]}>
          <Text style={styles.sign}>{sign}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 34,
    height: 34,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    padding: 2,
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  key: {
    width: 14,
    height: 14,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sign: { color: '#ffffff', fontSize: 11, lineHeight: 13, fontWeight: '900' },
});
