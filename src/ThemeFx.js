// A little movement over each theme's picture: bubbles, snow, fireflies…
// Native-driven loops, so they cost the game screens very little.
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

// kind: 'rise' floats up, 'fall' drifts down, 'glow' hovers and blinks.
const LOOKS = {
  space: { kind: 'glow', colors: ['#ffffff'], count: 18, size: 3, star: true },
  ocean: { kind: 'rise', colors: ['#dff6ff'], count: 14, size: 14, ring: true },
  forest: { kind: 'glow', colors: ['#fff59a'], count: 14, size: 5 },
  candy: {
    kind: 'fall',
    colors: ['#ff6fae', '#ffd23f', '#6fd8ff', '#ffffff'],
    count: 16,
    size: 7,
  },
  sunset: {
    kind: 'fall',
    colors: ['#ff9a2e', '#ffc23d', '#f2641f'],
    count: 10,
    size: 11,
    leaf: true,
  },
  winter: { kind: 'fall', colors: ['#ffffff'], count: 28, size: 5 },
  galaxy: {
    kind: 'glow',
    colors: ['#ffffff', '#ffd9a0', '#b9d4ff'],
    count: 20,
    size: 3,
    star: true,
  },
  neon: {
    kind: 'fall',
    colors: ['#ff9ce0', '#ffc4ee'],
    count: 12,
    size: 9,
    leaf: true,
  },
  desert: { kind: 'glow', colors: ['#ffe9b0'], count: 14, size: 3 },
  volcano: {
    kind: 'rise',
    colors: ['#ffb02e', '#ff6a1f', '#ffe066'],
    count: 20,
    size: 5,
  },
  jungle: { kind: 'glow', colors: ['#fff59a', '#c8ff8a'], count: 14, size: 5 },
  aurora: { kind: 'fall', colors: ['#ffffff'], count: 20, size: 4 },
};

function Particle({ look, seed, width, height }) {
  const t = useRef(new Animated.Value(0)).current;
  const p = useMemo(() => {
    let s = seed * 7919 + 11;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return {
      x: r() * width,
      y: r() * height,
      size: look.size * (0.6 + r() * 0.8),
      time: (look.kind === 'glow' ? 2200 : 7000) * (0.8 + r()),
      delay: r() * 3000,
      sway: 10 + r() * 24,
      color: look.colors[seed % look.colors.length],
    };
  }, [look, seed, width, height]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(t, {
        toValue: 1,
        duration: p.time,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const start = setTimeout(() => loop.start(), p.delay);
    return () => {
      clearTimeout(start);
      loop.stop();
    };
  }, [t, p]);

  const glow = look.kind === 'glow';
  // A rising or falling particle starts part-way down and wraps at the edge.
  const travel = look.kind === 'rise' ? -height * 0.5 : height * 0.5;
  const top = glow ? p.y : look.kind === 'rise' ? p.y + height * 0.2 : p.y - 80;
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: p.x,
        top,
        width: p.size,
        height: look.leaf ? p.size * 0.65 : p.size,
        borderRadius: look.leaf ? p.size * 0.4 : p.size / 2,
        backgroundColor: look.ring ? 'rgba(255,255,255,0.12)' : p.color,
        borderColor: p.color,
        borderWidth: look.ring ? 1.5 : 0,
        opacity: t.interpolate({
          inputRange: [0, 0.2, 0.5, 0.8, 1],
          outputRange: glow ? [0.1, 0.6, 1, 0.6, 0.1] : [0, 0.9, 0.9, 0.7, 0],
        }),
        transform: [
          {
            translateY: t.interpolate({
              inputRange: [0, 1],
              outputRange: [0, glow ? (look.star ? 0 : -18) : travel],
            }),
          },
          {
            translateX: t.interpolate({
              inputRange: [0, 0.25, 0.75, 1],
              outputRange: look.star ? [0, 0, 0, 0] : [0, p.sway, -p.sway, 0],
            }),
          },
          {
            rotate: t.interpolate({
              inputRange: [0, 1],
              outputRange: ['0deg', look.leaf ? '540deg' : '0deg'],
            }),
          },
        ],
      }}
    />
  );
}

export default function ThemeFx({ themeKey, width, height }) {
  const look = LOOKS[themeKey];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: look.count }, (_, i) => (
        <Particle
          key={`${themeKey}-${i}`}
          look={look}
          seed={i + 1}
          width={width}
          height={height}
        />
      ))}
    </View>
  );
}
