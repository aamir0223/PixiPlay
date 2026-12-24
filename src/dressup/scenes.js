// The picture behind the character: one drawing for each place. The window is
// tall and narrow, so each is drawn 240 × 390 with the ground at the bottom.
import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

const FLAGS = ['#ff5d73', '#ffcf3f', '#4aa3ff', '#5fbf4a'];

const Sky = ({ id, top, bottom }) => (
  <>
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={top} />
        <Stop offset="1" stopColor={bottom} />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="240" height="390" fill={`url(#${id})`} />
  </>
);

const Sun = ({ x, y }) => (
  <G>
    <Circle cx={x} cy={y} r="34" fill="#fff3a8" opacity={0.35} />
    <Circle cx={x} cy={y} r="26" fill="#fff3a8" opacity={0.6} />
    <Circle cx={x} cy={y} r="18" fill="#ffd83d" />
  </G>
);

const Cloud = ({ x, y, s = 1 }) => (
  <G transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff">
    <Circle cx="0" cy="0" r="13" />
    <Circle cx="16" cy="-8" r="17" />
    <Circle cx="33" cy="0" r="12" />
    <Rect x="0" y="0" width="33" height="13" />
  </G>
);

// A round leafy tree standing on y.
const Tree = ({ x, y, s = 1 }) => (
  <G transform={`translate(${x} ${y}) scale(${s})`}>
    <Rect x="-5" y="-34" width="10" height="36" rx="3" fill="#8a5a3b" />
    <Circle cx="-14" cy="-44" r="18" fill="#3f9e4a" />
    <Circle cx="14" cy="-46" r="19" fill="#3f9e4a" />
    <Circle cx="0" cy="-64" r="22" fill="#52b85a" />
    <Circle cx="-8" cy="-70" r="8" fill="#7fd07a" />
  </G>
);

const Pine = ({ x, y, s = 1 }) => (
  <G transform={`translate(${x} ${y}) scale(${s})`}>
    <Rect x="-4" y="-12" width="8" height="14" fill="#8a5a3b" />
    <Path d="M0 -92 L-24 -52 H24 Z" fill="#2f8f6b" />
    <Path d="M0 -68 L-30 -30 H30 Z" fill="#2a8061" />
    <Path d="M0 -46 L-35 -10 H35 Z" fill="#247055" />
    <Path d="M0 -92 L-12 -72 L-4 -76 L2 -70 L12 -72 Z" fill="#ffffff" />
    <Path d="M-30 -30 q8 -7 16 -1 M14 -31 q8 -6 16 1" stroke="#ffffff" />
  </G>
);

const Flower = ({ x, y, color }) => (
  <G>
    {[
      [0, -4],
      [4, 0],
      [0, 4],
      [-4, 0],
    ].map(([dx, dy]) => (
      <Circle key={`${dx}${dy}`} cx={x + dx} cy={y + dy} r="3.4" fill={color} />
    ))}
    <Circle cx={x} cy={y} r="2.6" fill="#ffd83d" />
  </G>
);

const Balloon = ({ x, y, color }) => (
  <G>
    <Path
      d={`M${x} ${y + 24} q-9 22 1 48`}
      stroke="#ffffff"
      strokeWidth="1.4"
      fill="none"
    />
    <Ellipse cx={x} cy={y} rx="18" ry="23" fill={color} />
    <Path d={`M${x - 4} ${y + 26} l4 -5 4 5 Z`} fill={color} />
    <Ellipse
      cx={x - 6}
      cy={y - 8}
      rx="4"
      ry="7"
      fill="#ffffff"
      opacity={0.55}
    />
  </G>
);

const Gift = ({ x, y, w, color }) => (
  <G>
    <Rect x={x} y={y} width={w} height={w * 0.82} rx="3" fill={color} />
    <Rect
      x={x - 2}
      y={y - 5}
      width={w + 4}
      height="9"
      rx="3"
      fill={color}
      stroke="#ffffff"
    />
    <Rect
      x={x + w / 2 - 3}
      y={y - 5}
      width="6"
      height={w * 0.82 + 5}
      fill="#fff3a8"
    />
    <Path
      d={`M${x + w / 2} ${y - 5} q-16 -16 -10 -1 M${x + w / 2} ${
        y - 5
      } q16 -16 10 -1`}
      stroke="#ffcf3f"
      strokeWidth="3"
      fill="none"
    />
  </G>
);

const SCENES = {
  beach: (
    <>
      <Sky id="sky-beach" top="#4fb6f2" bottom="#c9efff" />
      <Sun x={44} y={62} />
      <Cloud x={164} y={52} s={0.9} />
      <Path d="M150 236 q22 -20 46 0 Z" fill="#59a86a" />
      <Rect x="0" y="235" width="240" height="70" fill="#1fa0d8" />
      <Rect x="0" y="262" width="240" height="43" fill="#38bfe0" />
      {[250, 274, 292].map(y => (
        <Path
          key={y}
          d={`M0 ${y} q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0`}
          stroke="#ffffff"
          strokeWidth="2"
          fill="none"
          opacity={0.7}
        />
      ))}
      <Path d="M0 306 Q60 290 120 302 T240 296 V390 H0 Z" fill="#f7dd9b" />
      <Path
        d="M20 330 q-6 -100 12 -168"
        stroke="#9c6b3f"
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
      />
      <Path d="M32 162 q-36 -18 -52 12 q30 -12 52 -12 Z" fill="#2f9e5b" />
      <Path d="M32 162 q-18 -38 -48 -24 q30 2 48 24 Z" fill="#3cb46a" />
      <Path d="M32 162 q12 -40 46 -28 q-30 4 -46 28 Z" fill="#2f9e5b" />
      <Path d="M32 162 q40 -16 50 18 q-26 -16 -50 -18 Z" fill="#3cb46a" />
      <Circle cx="29" cy="168" r="6" fill="#8a5a3b" />
      <Circle cx="39" cy="170" r="6" fill="#8a5a3b" />
      <Path d="M192 300 a30 22 0 0 1 58 2 Z" fill="#ff5d73" />
      <Path d="M212 280 q8 8 8 22 h10 q-2 -18 -18 -22 Z" fill="#ffffff" />
      <Path d="M221 300 L214 358" stroke="#8a5a3b" strokeWidth="3" />
      <Circle cx="30" cy="358" r="17" fill="#ff5d73" />
      <Path d="M30 341 a17 17 0 0 1 0 34 q-12 -17 0 -34 Z" fill="#ffffff" />
      <Path d="M30 341 a17 17 0 0 1 16 24 q-16 -4 -16 -24 Z" fill="#ffcf3f" />
      <Path
        d="M206 362 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1 Z"
        fill="#ff8f4d"
      />
    </>
  ),
  school: (
    <>
      <Sky id="sky-school" top="#7ccdf7" bottom="#e3f6ff" />
      <Cloud x={24} y={50} s={0.8} />
      <Cloud x={176} y={76} s={0.7} />
      <Rect x="16" y="176" width="208" height="132" fill="#ffe2a8" />
      <Path d="M8 180 L60 140 H180 L232 180 Z" fill="#d65545" />
      <Rect x="86" y="112" width="68" height="70" fill="#ffd27d" />
      <Path d="M78 116 L120 82 L162 116 Z" fill="#d65545" />
      <Path d="M120 82 V52" stroke="#7a5230" strokeWidth="3" />
      <Path d="M121 54 h28 l-7 9 7 9 h-28 Z" fill="#ff5d73" />
      <Circle cx="120" cy="142" r="17" fill="#ffffff" stroke="#7a5230" />
      <Path
        d="M120 131 V142 H129"
        stroke="#2d2340"
        strokeWidth="3"
        fill="none"
      />
      {[28, 62, 156, 190].map(x =>
        [194, 242].map(y => (
          <G key={`${x}-${y}`}>
            <Rect x={x} y={y} width="24" height="30" rx="3" fill="#6cc6ee" />
            <Path
              d={`M${x + 12} ${y} v30 M${x} ${y + 15} h24`}
              stroke="#ffffff"
              strokeWidth="2.5"
            />
          </G>
        )),
      )}
      <Path d="M100 308 V250 a20 20 0 0 1 40 0 V308 Z" fill="#8a5a3b" />
      <Path d="M120 232 V308" stroke="#6b4329" strokeWidth="2" />
      <Rect x="0" y="306" width="240" height="84" fill="#8fce62" />
      <Tree x={16} y={322} />
      <Tree x={226} y={322} />
      <Flower x={24} y={356} color="#ff8fb1" />
      <Flower x={50} y={372} color="#ffffff" />
      <Flower x={196} y={368} color="#ff8fb1" />
      <Flower x={218} y={348} color="#ffffff" />
    </>
  ),
  party: (
    <>
      <Sky id="sky-party" top="#8b4fd0" bottom="#f0a6df" />
      {[34, 70].map((y, row) => (
        <G key={y}>
          <Path
            d={`M0 ${y} Q60 ${y + 34} 120 ${y} T240 ${y}`}
            stroke="#ffffff"
            strokeWidth="1.5"
            fill="none"
          />
          {[14, 42, 70, 98, 134, 162, 190, 218].map((x, i) => (
            <Path
              key={x}
              d={`M${x - 8} ${
                y + (i % 4 === 0 || i % 4 === 3 ? 7 : 15)
              } h16 l-8 18 Z`}
              fill={FLAGS[(i + row) % 4]}
            />
          ))}
        </G>
      ))}
      <Balloon x={24} y={146} color="#ff5d73" />
      <Balloon x={44} y={196} color="#ffcf3f" />
      <Balloon x={216} y={142} color="#4aa3ff" />
      <Balloon x={198} y={198} color="#5fbf4a" />
      {[
        [60, 130],
        [186, 112],
        [20, 250],
        [224, 244],
        [50, 100],
        [208, 270],
        [32, 290],
      ].map(([x, y], i) => (
        <Rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="6"
          height="10"
          rx="2"
          fill={FLAGS[i % 4]}
          transform={`rotate(${i * 37} ${x} ${y})`}
        />
      ))}
      <Rect x="0" y="312" width="240" height="78" fill="#6b3aa0" />
      <Ellipse cx="120" cy="360" rx="84" ry="20" fill="#9b63d0" />
      <Gift x={6} y={312} w={38} color="#4aa3ff" />
      <Gift x={28} y={340} w={26} color="#ff5d73" />
      <Rect x="186" y="312" width="48" height="30" rx="5" fill="#ff8fb1" />
      <Rect x="194" y="290" width="32" height="24" rx="5" fill="#fff3d6" />
      <Path
        d="M186 318 q8 10 16 0 t16 0 t16 0"
        stroke="#ffffff"
        strokeWidth="4"
        fill="none"
      />
      <Path d="M210 290 V276" stroke="#4aa3ff" strokeWidth="4" />
      <Circle cx="210" cy="272" r="4" fill="#ffd83d" />
      <Rect x="180" y="342" width="60" height="6" rx="3" fill="#ffffff" />
    </>
  ),
  winter: (
    <>
      <Sky id="sky-winter" top="#6fa8e8" bottom="#dff1ff" />
      <Path d="M-20 262 L52 150 L124 262 Z" fill="#9fc3ea" />
      <Path
        d="M34 178 L52 150 L70 178 L60 172 L52 182 L44 172 Z"
        fill="#ffffff"
      />
      <Path d="M96 270 L178 134 L260 270 Z" fill="#8fb6e4" />
      <Path
        d="M157 169 L178 134 L199 169 L188 162 L178 174 L168 162 Z"
        fill="#ffffff"
      />
      <Path d="M0 268 Q70 236 140 262 T240 254 V390 H0 Z" fill="#e8f5ff" />
      <Pine x={22} y={306} />
      <Pine x={222} y={296} s={1.1} />
      <Pine x={196} y={282} s={0.6} />
      <Path d="M0 310 Q80 290 160 312 T240 306 V390 H0 Z" fill="#ffffff" />
      <G>
        <Circle cx="30" cy="350" r="19" fill="#ffffff" stroke="#b9d6f0" />
        <Circle cx="30" cy="322" r="13" fill="#ffffff" stroke="#b9d6f0" />
        <Circle cx="26" cy="319" r="1.8" fill="#2d2340" />
        <Circle cx="35" cy="319" r="1.8" fill="#2d2340" />
        <Path d="M30 323 l11 3 -11 2 Z" fill="#ff8f4d" />
        <Path
          d="M18 332 q12 8 24 0"
          stroke="#ff5d73"
          strokeWidth="5"
          fill="none"
        />
        <Rect x="20" y="304" width="20" height="8" rx="2" fill="#2d2340" />
        <Rect x="24" y="292" width="12" height="14" rx="2" fill="#2d2340" />
      </G>
      {[
        [18, 40],
        [66, 88],
        [104, 34],
        [150, 70],
        [196, 30],
        [224, 100],
        [40, 140],
        [210, 178],
        [14, 210],
        [120, 116],
        [86, 190],
        [160, 214],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#ffffff" />
      ))}
    </>
  ),
  sport: (
    <>
      <Sky id="sky-sport" top="#4fb0f5" bottom="#d3f0ff" />
      <Sun x={198} y={58} />
      <Cloud x={20} y={62} s={0.9} />
      <Cloud x={120} y={112} s={0.6} />
      <Rect x="0" y="206" width="240" height="66" fill="#8d9bc4" />
      {[214, 228, 242, 256].map((y, row) =>
        [8, 26, 44, 62, 80, 98, 116, 134, 152, 170, 188, 206, 224].map(
          (x, i) => (
            <Circle
              key={`${x}-${y}`}
              cx={x + (row % 2) * 6}
              cy={y}
              r="5.5"
              fill={FLAGS[(i * 3 + row) % 4]}
            />
          ),
        ),
      )}
      <Rect x="0" y="266" width="240" height="8" fill="#ffffff" />
      <Rect x="0" y="272" width="240" height="118" fill="#5ab84a" />
      {[292, 332, 372].map(y => (
        <Rect key={y} x="0" y={y} width="240" height="20" fill="#4ca83e" />
      ))}
      <Path
        d="M-6 306 V244 H50 V306"
        stroke="#ffffff"
        strokeWidth="5"
        fill="none"
      />
      <Path
        d="M2 244 V304 M14 244 V304 M26 244 V304 M38 244 V304 M0 260 H48 M0 276 H48 M0 292 H48"
        stroke="#ffffff"
        opacity={0.6}
      />
      <Ellipse
        cx="120"
        cy="356"
        rx="88"
        ry="22"
        stroke="#ffffff"
        strokeWidth="3"
        fill="none"
      />
      <Circle cx="212" cy="350" r="18" fill="#ffffff" stroke="#2d2340" />
      <Path d="M212 342 l8 6 -3 9 h-10 l-3 -9 Z" fill="#2d2340" />
      <Path d="M186 312 l9 -26 9 26 Z" fill="#ff8f4d" />
      <Path d="M189 303 h12" stroke="#ffffff" strokeWidth="3" />
    </>
  ),
  pirate: (
    <>
      <Sky id="sky-pirate" top="#3f9fe0" bottom="#ffd9a0" />
      <Sun x={46} y={58} />
      <Cloud x={150} y={50} s={0.9} />
      <Rect x="0" y="228" width="240" height="80" fill="#1d83b8" />
      <Path
        d="M0 252 q15 -7 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0"
        stroke="#ffffff"
        strokeWidth="2"
        fill="none"
        opacity={0.7}
      />
      <Path d="M2 224 H66 L54 246 H14 Z" fill="#7a4a2b" />
      <Path d="M32 224 V128" stroke="#5b3a22" strokeWidth="4" />
      <Path d="M34 134 q34 26 2 78 Z" fill="#fff3d6" />
      <Path d="M30 140 q-30 30 -2 66 Z" fill="#fff3d6" />
      <Path d="M33 128 h26 v17 h-26 Z" fill="#2d2340" />
      <Circle cx="46" cy="134" r="3.4" fill="#ffffff" />
      <Path d="M0 302 Q70 286 130 300 T240 290 V390 H0 Z" fill="#f3d38a" />
      <Path
        d="M214 318 q8 -90 -8 -160"
        stroke="#9c6b3f"
        strokeWidth="9"
        fill="none"
      />
      <Path d="M206 160 q-36 -18 -52 14 q30 -14 52 -14 Z" fill="#2f9e5b" />
      <Path d="M206 160 q-8 -40 -40 -32 q28 6 40 32 Z" fill="#3cb46a" />
      <Path d="M206 160 q20 -36 42 -20 q-24 0 -42 20 Z" fill="#2f9e5b" />
      <Path d="M206 160 q34 -8 36 24 q-16 -20 -36 -24 Z" fill="#3cb46a" />
      <Rect x="8" y="338" width="50" height="28" rx="3" fill="#8a5a3b" />
      <Path d="M8 340 q25 -26 50 0 Z" fill="#a06d44" />
      <Path d="M8 344 H58 M33 338 V366" stroke="#ffcf3f" strokeWidth="4" />
      {[
        [66, 368],
        [76, 360],
        [186, 370],
      ].map(([x, y]) => (
        <Circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="6"
          fill="#ffd83d"
          stroke="#c99a12"
        />
      ))}
    </>
  ),
  space: (
    <>
      <Sky id="sky-space" top="#141238" bottom="#4b3a8f" />
      {[
        [20, 30],
        [58, 64],
        [96, 22],
        [140, 52],
        [186, 20],
        [222, 66],
        [30, 120],
        [206, 130],
        [16, 190],
        [226, 210],
        [48, 232],
        [178, 244],
        [120, 84],
        [70, 160],
      ].map(([x, y], i) => (
        <Circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={i % 3 ? 1.8 : 3}
          fill="#ffffff"
        />
      ))}
      <Circle cx="44" cy="80" r="24" fill="#ff9f5a" />
      <Ellipse
        cx="44"
        cy="80"
        rx="40"
        ry="8"
        stroke="#ffe3a8"
        strokeWidth="4"
        fill="none"
      />
      <Circle cx="200" cy="66" r="20" fill="#5fc4ff" />
      <Path
        d="M188 56 q12 4 8 14 q-10 2 -14 -4 Z M204 70 q10 -2 10 8 q-8 6 -10 -8 Z"
        fill="#5fbf4a"
      />
      <G transform="rotate(24 208 196)">
        <Path d="M208 158 q16 18 12 56 h-24 q-4 -38 12 -56 Z" fill="#f4f6ff" />
        <Circle cx="208" cy="184" r="7" fill="#4aa3ff" />
        <Path
          d="M196 200 l-12 20 h14 Z M220 200 l12 20 h-14 Z"
          fill="#ff5d73"
        />
        <Path d="M200 216 q8 28 16 0 Z" fill="#ffcf3f" />
      </G>
      <Path d="M0 300 Q60 278 120 298 T240 292 V390 H0 Z" fill="#b9b4d6" />
      {[
        [34, 340, 18],
        [204, 326, 14],
        [178, 368, 22],
        [62, 376, 9],
        [220, 372, 8],
      ].map(([x, y, r]) => (
        <Ellipse
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          rx={r}
          ry={r * 0.45}
          fill="#948ebc"
        />
      ))}
    </>
  ),
  fire: (
    <>
      <Sky id="sky-fire" top="#7ccdf7" bottom="#e3f6ff" />
      <Cloud x={20} y={52} s={0.8} />
      <Cloud x={178} y={42} s={0.7} />
      <Rect x="12" y="108" width="216" height="200" fill="#d6604a" />
      <Path d="M4 112 L120 70 L236 112 Z" fill="#8f3b2f" />
      <Rect x="58" y="116" width="124" height="28" rx="5" fill="#fff3d6" />
      <Path d="M120 120 q10 10 0 20 q-10 -10 0 -20 Z" fill="#ff7a2f" />
      {[24, 188].map(x => (
        <G key={x}>
          <Rect x={x} y="162" width="28" height="34" rx="3" fill="#6cc6ee" />
          <Path
            d={`M${x + 14} 162 v34 M${x} 179 h28`}
            stroke="#ffffff"
            strokeWidth="2.5"
          />
        </G>
      ))}
      <Path d="M62 308 V196 q58 -36 116 0 V308 Z" fill="#5a3b35" />
      <Rect x="0" y="306" width="240" height="84" fill="#8d8f9c" />
      <Path
        d="M0 330 H240"
        stroke="#ffffff"
        strokeWidth="3"
        strokeDasharray="18 14"
      />
      <G>
        <Rect x="0" y="300" width="56" height="42" rx="5" fill="#e53935" />
        <Rect x="34" y="307" width="16" height="14" rx="2" fill="#bfe8ff" />
        <Path
          d="M2 297 H48 M8 291 V297 M22 291 V297 M36 291 V297 M2 291 H48"
          stroke="#ffffff"
          strokeWidth="2.5"
        />
        <Circle cx="14" cy="344" r="9" fill="#2d2340" />
        <Circle cx="42" cy="344" r="9" fill="#2d2340" />
      </G>
      <Rect x="202" y="320" width="20" height="34" rx="5" fill="#e53935" />
      <Circle cx="212" cy="320" r="10" fill="#ff6b5e" />
      <Rect x="194" y="330" width="36" height="9" rx="4" fill="#ff6b5e" />
    </>
  ),
  knight: (
    <>
      <Sky id="sky-knight" top="#79bdf5" bottom="#e8f6ff" />
      <Cloud x={94} y={40} s={0.8} />
      <Rect x="0" y="170" width="240" height="132" fill="#c9cbd9" />
      {[0, 30, 60, 90, 120, 150, 180, 210].map(x => (
        <Rect key={x} x={x + 4} y="156" width="18" height="16" fill="#c9cbd9" />
      ))}
      {[0, 186].map(x => (
        <G key={x}>
          <Rect x={x} y="118" width="54" height="186" fill="#b5b8cc" />
          <Path
            d={`M${x - 4} 120 L${x + 27} 72 L${x + 58} 120 Z`}
            fill="#4a6fd6"
          />
          <Path d={`M${x + 27} 72 V52`} stroke="#5b3a22" strokeWidth="2.5" />
          <Path d={`M${x + 28} 54 h20 l-6 6 6 6 h-20 Z`} fill="#ff5d73" />
          <Path
            d={`M${x + 18} 178 v-14 a9 9 0 0 1 18 0 v14 Z`}
            fill="#4b4f6b"
          />
        </G>
      ))}
      <Path d="M84 302 V232 a36 36 0 0 1 72 0 V302 Z" fill="#6b4329" />
      <Path
        d="M102 202 V302 M120 196 V302 M138 202 V302"
        stroke="#4f301c"
        strokeWidth="2"
      />
      <Rect x="0" y="300" width="240" height="90" fill="#8fce62" />
      <Path d="M92 300 H148 L166 340 H74 Z" fill="#a9abbd" />
      <Tree x={16} y={368} s={0.7} />
      <Flower x={196} y={350} color="#ff8fb1" />
      <Flower x={216} y={372} color="#ffffff" />
      <Flower x={54} y={376} color="#ffffff" />
    </>
  ),
  cowboy: (
    <>
      <Sky id="sky-cowboy" top="#f59b57" bottom="#ffe6ad" />
      <Sun x={190} y={66} />
      <Cloud x={24} y={56} s={0.8} />
      <Path d="M-10 270 L6 176 H58 L76 270 Z" fill="#c2673f" />
      <Path d="M150 270 L168 150 H214 L236 270 Z" fill="#b85d38" />
      <Path d="M168 150 H214 L217 166 H166 Z" fill="#d07c50" />
      <Path d="M0 264 Q90 244 160 266 T240 260 V390 H0 Z" fill="#e8b466" />
      {[
        [26, 320, 1],
        [214, 306, 0.8],
      ].map(([x, y, k]) => (
        <G key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <Rect x="-8" y="-84" width="16" height="86" rx="8" fill="#3f9e4a" />
          <Path
            d="M-8 -36 h-12 v-28 M8 -48 h12 v-24"
            stroke="#3f9e4a"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
        </G>
      ))}
      <Path
        d="M0 318 H64 M0 334 H64 M10 308 V346 M34 308 V346 M58 308 V346"
        stroke="#8a5a3b"
        strokeWidth="5"
      />
      <Ellipse cx="200" cy="362" rx="20" ry="8" fill="#c98a42" />
      <Circle cx="40" cy="368" r="6" fill="#b0773a" />
    </>
  ),
  karate: (
    <>
      <Rect x="0" y="0" width="240" height="390" fill="#f2e3c2" />
      {[0, 48, 96, 144, 192].map(x => (
        <Rect
          key={x}
          x={x + 3}
          y="92"
          width="42"
          height="200"
          fill="#fffaf0"
          stroke="#8a5a3b"
          strokeWidth="3"
        />
      ))}
      {[142, 192, 242].map(y => (
        <Path key={y} d={`M0 ${y} H240`} stroke="#8a5a3b" strokeWidth="2" />
      ))}
      <Rect x="0" y="78" width="240" height="14" fill="#8a5a3b" />
      <Rect
        x="92"
        y="18"
        width="56"
        height="52"
        rx="4"
        fill="#fffaf0"
        stroke="#8a5a3b"
        strokeWidth="4"
      />
      <Circle cx="120" cy="44" r="15" fill="#e53935" />
      {[14, 186].map((x, i) => (
        <G key={x}>
          <Path d={`M${x + 20} 0 V30`} stroke="#8a5a3b" strokeWidth="2" />
          <Ellipse
            cx={x + 20}
            cy="48"
            rx="18"
            ry="20"
            fill={i ? '#ffcf3f' : '#ff5d73'}
          />
          <Path
            d={`M${x + 6} 40 H${x + 34} M${x + 3} 50 H${x + 37}`}
            stroke="#ffffff"
            opacity={0.6}
          />
        </G>
      ))}
      <Rect x="0" y="292" width="240" height="98" fill="#d9a55c" />
      {[316, 342, 368].map(y => (
        <Path key={y} d={`M0 ${y} H240`} stroke="#bd8a45" strokeWidth="2" />
      ))}
      <Ellipse
        cx="120"
        cy="358"
        rx="90"
        ry="24"
        fill="#4aa3ff"
        opacity={0.85}
      />
    </>
  ),
};

export function Scene({ place }) {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox="0 0 240 390"
      preserveAspectRatio="xMidYMax slice"
    >
      {SCENES[place]}
    </Svg>
  );
}
