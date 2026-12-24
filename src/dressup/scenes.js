// The picture behind the character: one simple drawing for each place.
import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

const Cloud = ({ x, y, s = 1 }) => (
  <G
    transform={`translate(${x} ${y}) scale(${s})`}
    fill="#ffffff"
    opacity={0.9}
  >
    <Circle cx="0" cy="0" r="16" />
    <Circle cx="18" cy="-8" r="20" />
    <Circle cx="38" cy="0" r="15" />
    <Rect x="0" y="0" width="38" height="16" />
  </G>
);

const Balloon = ({ x, y, color }) => (
  <G>
    <Path d={`M${x} ${y + 26} q-8 24 2 50`} stroke="#ffffff" fill="none" />
    <Ellipse cx={x} cy={y} rx="20" ry="26" fill={color} />
    <Ellipse cx={x - 7} cy={y - 9} rx="5" ry="8" fill="#ffffff" opacity={0.5} />
  </G>
);

const Tree = ({ x, y }) => (
  <G>
    <Rect x={x - 6} y={y} width="12" height="40" fill="#8a5a3b" />
    <Path
      d={`M${x} ${y - 70} L${x - 34} ${y + 8} L${x + 34} ${y + 8} Z`}
      fill="#2f8f6b"
    />
    <Path
      d={`M${x} ${y - 70} L${x - 14} ${y - 38} L${x + 14} ${y - 38} Z`}
      fill="#ffffff"
    />
  </G>
);

const SCENES = {
  beach: (
    <>
      <Circle cx="66" cy="62" r="30" fill="#ffe066" />
      <Cloud x={250} y={64} />
      <Rect x="0" y="212" width="380" height="72" fill="#2f9fd8" />
      <Path
        d="M0 226 q24 -10 48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0"
        stroke="#ffffff"
        strokeWidth="3"
        fill="none"
      />
      <Path d="M0 276 Q190 254 380 276 L380 370 L0 370 Z" fill="#f6dc9c" />
      <Circle cx="318" cy="322" r="20" fill="#e5484d" />
      <Path d="M318 302 a20 20 0 0 1 0 40 Z" fill="#ffffff" />
    </>
  ),
  school: (
    <>
      <Cloud x={40} y={56} s={0.8} />
      <Path d="M20 140 L110 82 L200 140 Z" fill="#c0503c" />
      <Rect x="34" y="138" width="152" height="140" fill="#f4e3c1" />
      <Circle cx="110" cy="122" r="13" fill="#ffffff" />
      <Path
        d="M110 114 V122 H117"
        stroke="#2d2340"
        strokeWidth="2.5"
        fill="none"
      />
      {[52, 92, 132].map(x => (
        <Rect key={x} x={x} y="160" width="30" height="30" fill="#6cc6ee" />
      ))}
      <Rect x="94" y="226" width="34" height="52" fill="#8a5a3b" />
      <Tree x={328} y={238} />
      <Rect x="0" y="276" width="380" height="94" fill="#9ccf6a" />
    </>
  ),
  party: (
    <>
      <Path
        d="M0 36 Q95 80 190 36 T380 36"
        stroke="#ffffff"
        strokeWidth="2"
        fill="none"
      />
      {[24, 72, 120, 168, 216, 264, 312, 356].map((x, i) => (
        <Path
          key={x}
          d={`M${x - 9} ${i % 4 < 2 ? 52 : 46} h18 l-9 20 Z`}
          fill={['#ffcf3f', '#ff8fb1', '#4aa3ff', '#5fbf4a'][i % 4]}
        />
      ))}
      <Balloon x={46} y={140} color="#e5484d" />
      <Balloon x={84} y={190} color="#ffcf3f" />
      <Balloon x={322} y={130} color="#4aa3ff" />
      <Balloon x={340} y={200} color="#5fbf4a" />
      <Rect x="0" y="286" width="380" height="84" fill="#7b3fb5" />
    </>
  ),
  winter: (
    <>
      <Tree x={50} y={240} />
      <Tree x={334} y={222} />
      <Path
        d="M0 270 Q120 236 240 270 T380 262 L380 370 L0 370 Z"
        fill="#ffffff"
      />
      {[
        [30, 40],
        [96, 90],
        [150, 30],
        [230, 64],
        [290, 26],
        [350, 92],
        [70, 160],
        [310, 156],
        [180, 110],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#ffffff" />
      ))}
    </>
  ),
  sport: (
    <>
      <Cloud x={60} y={52} />
      <Cloud x={270} y={84} s={0.7} />
      <Rect x="0" y="240" width="380" height="130" fill="#3f9e3a" />
      <Line
        x1="0"
        y1="292"
        x2="380"
        y2="292"
        stroke="#ffffff"
        strokeWidth="3"
      />
      <Path
        d="M20 240 V170 H104 V240"
        stroke="#ffffff"
        strokeWidth="6"
        fill="none"
      />
      <Circle cx="322" cy="318" r="21" fill="#ffffff" />
      <Path d="M322 309 l9 7 -4 10 h-10 l-4 -10 Z" fill="#2d2340" />
    </>
  ),
};

export function Scene({ place }) {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox="0 0 380 370"
      preserveAspectRatio="xMidYMid slice"
    >
      {SCENES[place]}
    </Svg>
  );
}
