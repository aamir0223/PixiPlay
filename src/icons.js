// Small vector icons used across the app, so they look the same on every
// phone (emoji differ from one phone maker to another).
import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

function Gear({ size, color }) {
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G fill={color}>
        {teeth.map(a => (
          <Rect
            key={a}
            x={10}
            y={1.5}
            width={4}
            height={5}
            rx={1.2}
            transform={`rotate(${a} 12 12)`}
          />
        ))}
        <Circle cx={12} cy={12} r={7.2} />
      </G>
      <Circle cx={12} cy={12} r={3} fill="#1a1030" opacity={0.35} />
    </Svg>
  );
}

function Back({ size, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M15.5 4 L7.5 12 L15.5 20"
        stroke={color}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function Coin({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={11} fill="#e0960f" />
      <Circle cx={12} cy={11.2} r={10} fill="#ffc83d" />
      <Circle
        cx={12}
        cy={11.2}
        r={6.6}
        fill="none"
        stroke="#e0960f"
        strokeWidth={1.6}
      />
      <Path
        d="M12 7.4 L13.2 10 L16 10.3 L13.9 12.2 L14.5 15 L12 13.6 L9.5 15 L10.1 12.2 L8 10.3 L10.8 10 Z"
        fill="#e0960f"
      />
      <Path
        d="M5.5 8 A7.5 7.5 0 0 1 10 3.9"
        stroke="#fff3c4"
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

function Lock({ size, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M7.5 11 V7.8 A4.5 4.5 0 0 1 16.5 7.8 V11"
        stroke={color}
        strokeWidth={2.6}
        fill="none"
      />
      <Rect x={4.5} y={10} width={15} height={11.5} rx={3} fill={color} />
      <Circle cx={12} cy={15.2} r={1.7} fill="#1a1030" opacity={0.45} />
    </Svg>
  );
}

function Sound({ size, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3.5 9 H7.5 L12.5 4.8 V19.2 L7.5 15 H3.5 Z" fill={color} />
      <Path
        d="M15.5 8.5 A5 5 0 0 1 15.5 15.5 M18.3 5.8 A8.8 8.8 0 0 1 18.3 18.2"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

function Vibrate({ size, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={7.5} y={3} width={9} height={18} rx={2.4} fill={color} />
      <Rect
        x={9.3}
        y={5.2}
        width={5.4}
        height={11.6}
        rx={1}
        fill="#1a1030"
        opacity={0.3}
      />
      <Path
        d="M4.5 8 V16 M2 10 V14 M19.5 8 V16 M22 10 V14"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function Check({ size, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M5 12.5 L10 17.5 L19 7"
        stroke={color}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function Levels({ size, color }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={3} width={8} height={8} rx={2.4} fill={color} />
      <Rect x={13} y={3} width={8} height={8} rx={2.4} fill={color} />
      <Rect x={3} y={13} width={8} height={8} rx={2.4} fill={color} />
      <Rect x={13} y={13} width={8} height={8} rx={2.4} fill={color} />
    </Svg>
  );
}

const ICONS = {
  levels: Levels,
  settings: Gear,
  back: Back,
  coin: Coin,
  lock: Lock,
  sound: Sound,
  vibrate: Vibrate,
  check: Check,
};

export function Icon({ name, size = 20, color = '#ffffff' }) {
  const Comp = ICONS[name];
  return Comp ? <Comp size={size} color={color} /> : null;
}
