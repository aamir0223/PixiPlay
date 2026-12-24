// The picture shown while PixiPlay opens, with a turning ring of dots.
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

const ART = require('./art/launch.jpg');
// The artwork's size, and where its ring of dots belongs.
const W = 941;
const H = 1672;
const RING = { x: 470, y: 1231, radius: 56, dot: 24 };
const COLORS = [
  '#ffd23f',
  '#bfeaff',
  '#8fdcff',
  '#6fd0ff',
  '#4fc0ff',
  '#35b0ff',
  '#2f9dff',
  '#2a8cf0',
];
const SHOWN_MS = 1800;

export default function LaunchScreen({ onDone }) {
  const { width, height } = useWindowDimensions();
  const turn = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const spin = Animated.loop(
      Animated.timing(turn, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    spin.start();
    const leave = setTimeout(
      () =>
        Animated.timing(fade, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }).start(onDone),
      SHOWN_MS,
    );
    return () => {
      clearTimeout(leave);
      spin.stop();
    };
  }, [turn, fade, onDone]);

  // The picture fills the screen, so the ring moves and scales with it.
  const scale = Math.max(width / W, height / H);
  const radius = RING.radius * scale;
  const dot = RING.dot * scale;
  const size = 2 * radius + dot;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
      <StatusBar barStyle="light-content" translucent />
      <Image
        source={ART}
        style={{ width, height }}
        resizeMode="cover"
        accessibilityLabel="PixiPlay is opening"
      />
      <Animated.View
        style={{
          position: 'absolute',
          left: width / 2 + (RING.x - W / 2) * scale - size / 2,
          top: height / 2 + (RING.y - H / 2) * scale - size / 2,
          width: size,
          height: size,
          transform: [
            {
              rotate: turn.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', '360deg'],
              }),
            },
          ],
        }}
      >
        {COLORS.map((color, i) => {
          const angle = (-i * Math.PI) / 4;
          return (
            <View
              key={color}
              style={{
                position: 'absolute',
                left: radius + radius * Math.cos(angle),
                top: radius + radius * Math.sin(angle),
                width: dot,
                height: dot,
                borderRadius: dot / 2,
                backgroundColor: color,
              }}
            />
          );
        })}
      </Animated.View>
    </Animated.View>
  );
}
