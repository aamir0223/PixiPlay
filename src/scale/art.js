// The gold scale and the weights, drawn to match the design.
import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { Text } from '../text';
import { StyleSheet, View } from 'react-native';

export const GOLD = '#ffc21a';
const DARK = '#d98a00';
const LIGHT = '#ffe27a';

// A color for each place in the tray.
export const COLORS = [
  ['#8d4bf0', '#b98bff'],
  ['#1493ef', '#5cc4ff'],
  ['#f23d8f', '#ff8cc0'],
  ['#4cbb1f', '#8fe35c'],
  ['#ff9d0a', '#ffc65c'],
];
export const LOCKED = ['#6b6a86', '#9c9bb8'];

// A weight with a handle, showing its number.
export function Weight({ value, size, colors, lifted }) {
  const [body, light] = colors;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path
          d="M32 34V22Q32 8 50 8T68 22V34"
          fill="none"
          stroke={body}
          strokeWidth={13}
        />
        <Path
          d="M22 30H78Q86 30 88 40L96 84Q98 96 85 96H15Q2 96 4 84L12 40Q14 30 22 30Z"
          fill={body}
          stroke={lifted ? '#ffffff' : light}
          strokeWidth={lifted ? 6 : 3}
        />
        <Path d="M22 37H78" stroke={light} strokeWidth={6} />
      </Svg>
      <View style={styles.label} pointerEvents="none">
        <Text style={[styles.number, { fontSize: size * 0.44 }]}>{value}</Text>
      </View>
    </View>
  );
}

// The post, the rock it stands on and a starfish.
export function Stand({ width, height, pivotY }) {
  const x = width / 2;
  return (
    <Svg width={width} height={height}>
      <Ellipse
        cx={x}
        cy={height - 16}
        rx={width * 0.25}
        ry={15}
        fill="#2b4d99"
      />
      <Ellipse
        cx={x}
        cy={height - 21}
        rx={width * 0.2}
        ry={11}
        fill="#3f66b8"
      />
      <Path
        d={`M${x - 8} ${pivotY}H${x + 8}L${x + 13} ${height - 34}H${x - 13}Z`}
        fill={GOLD}
        stroke={DARK}
        strokeWidth={2}
      />
      <Rect
        x={x - 5}
        y={pivotY}
        width={4}
        height={height - 36 - pivotY}
        fill={LIGHT}
      />
      <Rect
        x={x - 19}
        y={height - 38}
        width={38}
        height={10}
        rx={5}
        fill="#1f6fe0"
      />
      <Rect
        x={x - 30}
        y={height - 30}
        width={60}
        height={11}
        rx={5}
        fill={GOLD}
        stroke={DARK}
        strokeWidth={1.5}
      />
      <Path
        d="M0-11 3-3 11-3 5 2 7 10 0 5-7 10-5 2-11-3-3-3Z"
        transform={`translate(${x + width * 0.14} ${height - 17})`}
        fill="#ff7a2f"
      />
    </Svg>
  );
}

// The beam, with curled ends and a star in the middle.
export function Beam({ width }) {
  const x = width / 2;
  return (
    <Svg width={width} height={50}>
      <Path
        d={`M12 24Q${x * 0.5} 30 ${x} 14Q${x * 1.5} 30 ${width - 12} 24V32Q${
          x * 1.5
        } 38 ${x} 30Q${x * 0.5} 38 12 32Z`}
        fill={GOLD}
        stroke={DARK}
        strokeWidth={2}
      />
      <Circle cx={12} cy={27} r={9} fill={GOLD} stroke={DARK} strokeWidth={2} />
      <Circle
        cx={width - 12}
        cy={27}
        r={9}
        fill={GOLD}
        stroke={DARK}
        strokeWidth={2}
      />
      <Circle
        cx={x}
        cy={25}
        r={22}
        fill={GOLD}
        stroke={DARK}
        strokeWidth={2.5}
      />
      <Circle cx={x} cy={25} r={15} fill="#f0a800" />
      <Path
        d="M0-13 4-4 13-4 6 2 8 11 0 6-8 11-6 2-13-4-4-4Z"
        transform={`translate(${x} 25)`}
        fill="#fff08a"
      />
    </Svg>
  );
}

// The strings and bowl of one pan.
export function Pan({ width, height }) {
  const top = height - 24;
  return (
    <Svg width={width} height={height}>
      <Path
        d={`M6 ${top}L${width / 2} 3L${width - 6} ${top}`}
        fill="none"
        stroke={DARK}
        strokeWidth={3}
      />
      <Circle cx={width / 2} cy={4} r={4} fill={GOLD} />
      <Path
        d={`M2 ${top}Q${width / 2} ${top + 44} ${width - 2} ${top}Z`}
        fill={GOLD}
        stroke={DARK}
        strokeWidth={2}
      />
      <Ellipse cx={width / 2} cy={top} rx={width / 2 - 2} ry={5} fill={LIGHT} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  label: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '32%',
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: { color: '#ffffff', fontWeight: '900' },
});
