// Effects for the dress-up stage: a burst of sparkles when something new goes
// on, and stars floating up after a good outfit.
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { skinned } from '../skin';

const Star = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 20 20">
    <Path
      d="M10 0 Q11.5 8.5 20 10 Q11.5 11.5 10 20 Q8.5 11.5 0 10 Q8.5 8.5 10 0 Z"
      fill={color}
    />
  </Svg>
);

const COLORS = ['#fff6b0', '#ffffff', '#ff9ecb', '#9ee7ff'];
const BITS = Array.from({ length: 12 }, (_, k) => ({
  angle: (k / 12) * Math.PI * 2,
  reach: 70 + (k % 3) * 28,
  size: 14 + (k % 4) * 5,
  color: COLORS[k % COLORS.length],
  left: 8 + ((k * 37) % 84),
}));

function useRun(trigger, duration) {
  const t = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!trigger) return;
    t.setValue(0);
    const run = Animated.timing(t, {
      toValue: 1,
      duration,
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [trigger, duration, t]);
  return t;
}

export function Burst({ trigger }) {
  const t = useRun(trigger, 650);
  if (!trigger) return null;
  return (
    <View pointerEvents="none" style={styles.middle}>
      {BITS.map((b, k) => (
        <Animated.View
          key={k}
          style={[
            styles.bit,
            {
              opacity: t.interpolate({
                inputRange: [0, 0.6, 1],
                outputRange: [1, 0.9, 0],
              }),
              transform: [
                {
                  translateX: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, Math.cos(b.angle) * b.reach],
                  }),
                },
                {
                  translateY: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, Math.sin(b.angle) * b.reach * 1.3],
                  }),
                },
                {
                  scale: t.interpolate({
                    inputRange: [0, 0.3, 1],
                    outputRange: [0.2, 1.2, 0.4],
                  }),
                },
              ],
            },
          ]}
        >
          <Star size={b.size} color={b.color} />
        </Animated.View>
      ))}
    </View>
  );
}

export function WinStars({ show, height }) {
  const t = useRun(show ? 1 : 0, 1400);
  if (!show) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {BITS.map((b, k) => (
        <Animated.View
          key={k}
          style={[
            styles.riser,
            {
              left: `${b.left}%`,
              opacity: t.interpolate({
                inputRange: [0, 0.15, 0.8, 1],
                outputRange: [0, 1, 1, 0],
              }),
              transform: [
                {
                  translateY: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -height * (0.35 + (k % 5) * 0.13)],
                  }),
                },
              ],
            },
          ]}
        >
          <Star size={b.size + 4} color={b.color} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = skinned(
  StyleSheet.create({
    middle: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bit: { position: 'absolute' },
    riser: { position: 'absolute', bottom: 0 },
  }),
);
