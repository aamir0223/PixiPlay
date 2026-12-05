/* eslint-disable no-bitwise */
// Drawings for the dress-up game, all in one 200×340 picture space:
// a big-headed character (head at the top, feet at the bottom), and every
// piece of clothing, hair and extra, each drawn in a color the player picks.
import React from 'react';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

export const SKIN = '#f6cba8';
const SKIN_DARK = '#e7ae88';
const INK = '#2d2340';

// A darker (amount < 0) or lighter (amount > 0) version of a #rrggbb color.
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = c =>
    Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// ---- Shared shapes --------------------------------------------------------

const ARM_L = 'rotate(10 64 136)';
const ARM_R = 'rotate(-10 136 136)';
const TORSO = 'M70 130 Q100 121 130 130 L128 207 Q100 213 72 207 Z';
const NECKLINE = 'M88 128 Q100 142 112 128 Z';

const Sleeves = ({ color, length }) => (
  <G>
    <Rect
      x={56}
      y={130}
      width={16}
      height={length}
      rx={7}
      fill={color}
      transform={ARM_L}
    />
    <Rect
      x={128}
      y={130}
      width={16}
      height={length}
      rx={7}
      fill={color}
      transform={ARM_R}
    />
  </G>
);

// Shoes are drawn on both feet: `left` is a path for the left foot, mirrored for the right.
const mirror = 'translate(200 0) scale(-1 1)';
const Pair = ({ children }) => (
  <G>
    {children}
    <G transform={mirror}>{children}</G>
  </G>
);
const FOOT =
  'M80 312 H99 V324 Q99 331 92 331 H73 Q68 331 69 326 Q71 318 80 318 Z';
const LOW_FOOT =
  'M80 318 H99 V325 Q99 331 92 331 H73 Q68 331 69 327 Q71 321 80 321 Z';

// ---- The body -------------------------------------------------------------

export function Body() {
  return (
    <G>
      <Rect x={81} y={198} width={17} height={122} rx={8} fill={SKIN} />
      <Rect x={102} y={198} width={17} height={122} rx={8} fill={SKIN} />
      <Path d={FOOT} fill={SKIN} />
      <Path d={FOOT} fill={SKIN} transform={mirror} />
      <Rect
        x={58}
        y={134}
        width={13}
        height={80}
        rx={6.5}
        fill={SKIN}
        transform={ARM_L}
      />
      <Rect
        x={129}
        y={134}
        width={13}
        height={80}
        rx={6.5}
        fill={SKIN}
        transform={ARM_R}
      />
      <Circle cx={50} cy={216} r={8} fill={SKIN} />
      <Circle cx={150} cy={216} r={8} fill={SKIN} />
      <Path d={TORSO} fill={SKIN} />
      <Rect x={92} y={110} width={16} height={24} fill={SKIN_DARK} />
    </G>
  );
}

export function Head({ girl }) {
  return (
    <G>
      <Circle cx={55} cy={84} r={8} fill={SKIN_DARK} />
      <Circle cx={145} cy={84} r={8} fill={SKIN_DARK} />
      <Circle cx={100} cy={76} r={46} fill={SKIN} />
      <Ellipse cx={82} cy={88} rx={6} ry={8} fill={INK} />
      <Ellipse cx={118} cy={88} rx={6} ry={8} fill={INK} />
      <Circle cx={84} cy={85} r={2.3} fill="#fff" />
      <Circle cx={120} cy={85} r={2.3} fill="#fff" />
      {girl && (
        <G stroke={INK} strokeWidth={2} strokeLinecap="round">
          <Line x1={76} y1={83} x2={72} y2={80} />
          <Line x1={124} y1={83} x2={128} y2={80} />
        </G>
      )}
      <Ellipse cx={72} cy={101} rx={7} ry={4} fill="#ff8fa0" opacity={0.45} />
      <Ellipse cx={128} cy={101} rx={7} ry={4} fill="#ff8fa0" opacity={0.45} />
      <Path
        d="M92 104 Q100 112 108 104"
        stroke="#a0524d"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
    </G>
  );
}

// ---- Hair: { back, front } drawings ---------------------------------------

const BANGS =
  'M54 74 Q58 28 100 27 Q142 28 146 74 Q132 52 112 56 Q100 42 88 56 Q68 52 54 74 Z';
export const HAIR = {
  long: {
    name: 'Long',
    back: c => (
      <Path
        d="M52 76 Q50 28 100 26 Q150 28 148 76 L154 168 Q100 180 46 168 Z"
        fill={c}
      />
    ),
    front: c => <Path d={BANGS} fill={c} />,
  },
  ponytail: {
    name: 'Ponytail',
    back: c => <Path d="M136 46 Q182 58 170 150 Q160 112 140 80 Z" fill={c} />,
    front: c => (
      <G>
        <Path
          d="M54 72 Q56 26 100 26 Q144 26 146 72 Q128 46 100 44 Q72 46 54 72 Z"
          fill={c}
        />
        <Circle cx={140} cy={48} r={7} fill={shade(c, 0.3)} />
      </G>
    ),
  },
  buns: {
    name: 'Buns',
    back: c => (
      <G>
        <Circle cx={62} cy={36} r={18} fill={c} />
        <Circle cx={138} cy={36} r={18} fill={c} />
      </G>
    ),
    front: c => <Path d={BANGS} fill={c} />,
  },
  braids: {
    name: 'Braids',
    back: c => (
      <G>
        {[0, 1, 2, 3, 4].map(k => (
          <G key={k}>
            <Ellipse
              cx={56}
              cy={112 + k * 16}
              rx={10}
              ry={9}
              fill={k % 2 ? shade(c, -0.15) : c}
            />
            <Ellipse
              cx={144}
              cy={112 + k * 16}
              rx={10}
              ry={9}
              fill={k % 2 ? shade(c, -0.15) : c}
            />
          </G>
        ))}
      </G>
    ),
    front: c => (
      <Path
        d="M52 80 Q52 26 100 26 Q148 26 148 80 Q140 50 100 46 Q60 50 52 80 Z"
        fill={c}
      />
    ),
  },
  bob: {
    name: 'Bob',
    back: c => (
      <Path
        d="M50 78 Q48 26 100 25 Q152 26 150 78 L150 122 Q100 132 50 122 Z"
        fill={c}
      />
    ),
    front: c => <Path d={BANGS} fill={c} />,
  },
  short: {
    name: 'Short',
    back: () => null,
    front: c => (
      <Path
        d="M53 72 Q54 26 100 25 Q146 26 147 72 Q140 50 120 48 Q100 40 80 48 Q60 50 53 72 Z"
        fill={c}
      />
    ),
  },
  spiky: {
    name: 'Spiky',
    back: () => null,
    front: c => (
      <Path
        d="M53 72 L50 44 L64 50 L64 24 L80 38 L88 14 L100 34 L112 14 L120 38 L136 24 L136 50 L150 44 L147 72 Q130 52 100 50 Q70 52 53 72 Z"
        fill={c}
      />
    ),
  },
  sidepart: {
    name: 'Side part',
    back: () => null,
    front: c => (
      <Path
        d="M53 74 Q50 26 100 24 Q150 26 147 74 Q144 52 128 46 Q96 40 70 62 Q60 66 53 74 Z"
        fill={c}
      />
    ),
  },
  curly: {
    name: 'Curly',
    back: () => null,
    front: c => (
      <G>
        {[
          [58, 60],
          [64, 42],
          [78, 30],
          [96, 24],
          [114, 26],
          [130, 34],
          [142, 48],
          [144, 64],
        ].map(([x, y], k) => (
          <Circle
            key={k}
            cx={x}
            cy={y}
            r={15}
            fill={k % 2 ? shade(c, -0.12) : c}
          />
        ))}
      </G>
    ),
  },
  buzz: {
    name: 'Buzz cut',
    back: () => null,
    front: c => (
      <Path
        d="M56 66 Q58 28 100 28 Q142 28 144 66 Q100 46 56 66 Z"
        fill={c}
        opacity={0.85}
      />
    ),
  },
};

// ---- Clothes ----------------------------------------------------------------
// Each piece: { name, slot, tags, full (a dress: no bottom), draw(color) }.
// Tags say which themes the piece suits.

export const PIECES = {
  // Tops and dresses.
  pjtop: {
    name: 'Pajama top',
    slot: 'top',
    tags: [],
    draw: c => (
      <G>
        <Sleeves color={c} length={78} />
        <Path d={TORSO} fill={c} />
        {[
          [84, 152],
          [112, 166],
          [90, 186],
          [118, 194],
        ].map(([x, y], k) => (
          <SvgText
            key={k}
            x={x}
            y={y}
            fontSize={12}
            fill="#fff"
            textAnchor="middle"
          >
            ★
          </SvgText>
        ))}
        <Path d={NECKLINE} fill={SKIN} />
      </G>
    ),
  },
  tank: {
    name: 'Tank top',
    slot: 'top',
    tags: ['beach', 'sport'],
    draw: c => (
      <G>
        <Path
          d="M76 132 L86 130 L90 142 Q100 150 110 142 L114 130 L124 132 L128 207 Q100 213 72 207 Z"
          fill={c}
        />
      </G>
    ),
  },
  tee: {
    name: 'T-shirt',
    slot: 'top',
    tags: ['beach', 'sport'],
    draw: c => (
      <G>
        <Sleeves color={c} length={30} />
        <Path d={TORSO} fill={c} />
        <Path d={NECKLINE} fill={SKIN} />
      </G>
    ),
  },
  jersey: {
    name: 'Sports jersey',
    slot: 'top',
    tags: ['sport'],
    draw: c => (
      <G>
        <Sleeves color={shade(c, -0.2)} length={30} />
        <Path d={TORSO} fill={c} />
        <Rect x={70} y={196} width={58} height={8} fill={shade(c, -0.2)} />
        <SvgText
          x={100}
          y={182}
          fontSize={34}
          fontWeight="bold"
          fill="#fff"
          textAnchor="middle"
        >
          7
        </SvgText>
        <Path d="M86 128 L100 146 L114 128 Z" fill={SKIN} />
      </G>
    ),
  },
  beachshirt: {
    name: 'Beach shirt',
    slot: 'top',
    tags: ['beach'],
    draw: c => (
      <G>
        <Sleeves color={c} length={32} />
        <Path d={TORSO} fill={c} />
        {[
          [80, 150],
          [114, 146],
          [96, 172],
          [120, 182],
          [80, 192],
        ].map(([x, y], k) => (
          <G key={k}>
            <Circle cx={x} cy={y} r={6} fill="#fff" opacity={0.85} />
            <Circle cx={x} cy={y} r={2.2} fill="#ffcf3f" />
          </G>
        ))}
        <Path d="M86 128 L100 148 L114 128 Z" fill={SKIN} />
      </G>
    ),
  },
  schoolshirt: {
    name: 'School shirt',
    slot: 'top',
    tags: ['school'],
    draw: c => (
      <G>
        <Sleeves color={c} length={34} />
        <Path d={TORSO} fill={c} />
        <Path
          d="M86 126 L100 140 L92 146 Z M114 126 L100 140 L108 146 Z"
          fill="#fff"
        />
        <Path d="M98 140 L102 140 L104 176 L100 182 L96 176 Z" fill="#3c4a8a" />
      </G>
    ),
  },
  sweater: {
    name: 'Sweater',
    slot: 'top',
    tags: ['winter', 'school'],
    draw: c => (
      <G>
        <Sleeves color={c} length={80} />
        <Path d={TORSO} fill={c} />
        <Rect
          x={71}
          y={196}
          width={57}
          height={11}
          rx={4}
          fill={shade(c, -0.18)}
        />
        <Path
          d="M86 126 Q100 140 114 126 L112 132 Q100 146 88 132 Z"
          fill={shade(c, -0.18)}
        />
        <Path
          d="M76 160 H124 M76 172 H124"
          stroke={shade(c, 0.35)}
          strokeWidth={3}
          strokeDasharray="5 5"
        />
      </G>
    ),
  },
  coat: {
    name: 'Winter coat',
    slot: 'top',
    tags: ['winter'],
    draw: c => (
      <G>
        <Sleeves color={c} length={82} />
        <Path
          d="M67 130 Q100 120 133 130 L136 246 Q100 252 64 246 Z"
          fill={c}
        />
        <Line
          x1={100}
          y1={134}
          x2={100}
          y2={248}
          stroke={shade(c, -0.25)}
          strokeWidth={2}
        />
        {[154, 178, 202, 226].map(y => (
          <Circle key={y} cx={108} cy={y} r={3} fill={shade(c, -0.3)} />
        ))}
        <Path
          d="M80 122 Q100 138 120 122 L124 136 Q100 150 76 136 Z"
          fill="#fff"
        />
      </G>
    ),
  },
  sparkle: {
    name: 'Sparkly top',
    slot: 'top',
    tags: ['party'],
    draw: c => (
      <G>
        <Path
          d="M74 134 Q100 128 126 134 L128 207 Q100 213 72 207 Z"
          fill={c}
        />
        <Path
          d="M74 134 L82 124 M126 134 L118 124"
          stroke={c}
          strokeWidth={4}
        />
        {[
          [84, 150],
          [110, 158],
          [94, 176],
          [118, 186],
          [82, 196],
          [104, 200],
        ].map(([x, y], k) => (
          <Path
            key={k}
            d={`M${x} ${y - 5} L${x + 1.5} ${y - 1.5} L${x + 5} ${y} L${
              x + 1.5
            } ${y + 1.5} L${x} ${y + 5} L${x - 1.5} ${y + 1.5} L${
              x - 5
            } ${y} L${x - 1.5} ${y - 1.5} Z`}
            fill="#fff"
          />
        ))}
      </G>
    ),
  },
  blazer: {
    name: 'Party jacket',
    slot: 'top',
    tags: ['party'],
    draw: c => (
      <G>
        <Sleeves color={c} length={80} />
        <Path d={TORSO} fill="#fff" />
        <Path
          d="M70 130 Q82 124 92 126 L100 176 L96 210 Q84 210 72 207 Z"
          fill={c}
        />
        <Path
          d="M130 130 Q118 124 108 126 L100 176 L104 210 Q116 210 128 207 Z"
          fill={c}
        />
        <Path
          d="M92 126 L84 154 L98 166 Z M108 126 L116 154 L102 166 Z"
          fill={shade(c, -0.25)}
        />
        <Path
          d="M90 128 L100 134 L90 140 Z M110 128 L100 134 L110 140 Z"
          fill="#e5484d"
        />
        <Circle cx={100} cy={134} r={3} fill="#b3262b" />
      </G>
    ),
  },
  sundress: {
    name: 'Sundress',
    slot: 'top',
    full: true,
    tags: ['beach'],
    draw: c => (
      <G>
        <Path
          d="M76 134 L84 130 L88 140 Q100 146 112 140 L116 130 L124 134 L127 196 L142 262 Q100 272 58 262 L73 196 Z"
          fill={c}
        />
        {[
          [78, 240],
          [100, 226],
          [122, 244],
          [92, 256],
          [112, 258],
        ].map(([x, y], k) => (
          <Circle key={k} cx={x} cy={y} r={4} fill="#fff" opacity={0.8} />
        ))}
        <Rect x={73} y={192} width={54} height={7} fill={shade(c, -0.2)} />
      </G>
    ),
  },
  gown: {
    name: 'Party gown',
    slot: 'top',
    full: true,
    tags: ['party'],
    draw: c => (
      <G>
        <Ellipse cx={72} cy={138} rx={12} ry={10} fill={shade(c, 0.2)} />
        <Ellipse cx={128} cy={138} rx={12} ry={10} fill={shade(c, 0.2)} />
        <Path
          d="M72 132 Q100 140 128 132 L126 196 L156 314 Q100 326 44 314 L74 196 Z"
          fill={c}
        />
        <Path
          d="M74 196 Q100 204 126 196"
          stroke={shade(c, -0.25)}
          strokeWidth={4}
          fill="none"
        />
        {[
          [70, 280],
          [94, 250],
          [120, 270],
          [104, 296],
          [134, 300],
          [80, 304],
        ].map(([x, y], k) => (
          <Circle key={k} cx={x} cy={y} r={2.5} fill="#fff" />
        ))}
      </G>
    ),
  },
  pinafore: {
    name: 'School dress',
    slot: 'top',
    full: true,
    tags: ['school'],
    draw: c => (
      <G>
        <Sleeves color="#fff" length={34} />
        <Path d={TORSO} fill="#fff" />
        <Path
          d="M78 140 L122 140 L126 198 L138 256 Q100 264 62 256 L74 198 Z"
          fill={c}
        />
        <Path
          d="M80 140 L84 128 M120 140 L116 128"
          stroke={c}
          strokeWidth={5}
        />
        <Path
          d="M86 126 L100 138 L90 144 Z M114 126 L100 138 L110 144 Z"
          fill="#fff"
          stroke="#ddd"
          strokeWidth={1}
        />
        {[228, 244].map(y => (
          <Path
            key={y}
            d={`M66 ${y} Q100 ${y + 8} 134 ${y}`}
            stroke={shade(c, 0.35)}
            strokeWidth={2}
            fill="none"
          />
        ))}
      </G>
    ),
  },

  // Bottoms.
  pjpants: {
    name: 'Pajama pants',
    slot: 'bottom',
    tags: [],
    draw: c => (
      <G>
        <Path d="M74 198 H126 L123 314 H103 L100 232 L97 314 H77 Z" fill={c} />
        <SvgText x={88} y={262} fontSize={11} fill="#fff" textAnchor="middle">
          ★
        </SvgText>
        <SvgText x={112} y={292} fontSize={11} fill="#fff" textAnchor="middle">
          ★
        </SvgText>
      </G>
    ),
  },
  shorts: {
    name: 'Shorts',
    slot: 'bottom',
    tags: ['beach', 'sport'],
    draw: c => (
      <Path d="M74 198 H126 L128 240 H103 L100 222 L97 240 H72 Z" fill={c} />
    ),
  },
  skirt: {
    name: 'Skirt',
    slot: 'bottom',
    tags: ['party', 'school'],
    draw: c => (
      <G>
        <Path d="M75 198 H125 L140 252 Q100 260 60 252 Z" fill={c} />
        <Path
          d="M88 204 L82 252 M100 204 V256 M112 204 L118 252"
          stroke={shade(c, -0.18)}
          strokeWidth={2}
        />
      </G>
    ),
  },
  jeans: {
    name: 'Jeans',
    slot: 'bottom',
    tags: ['school', 'winter'],
    draw: c => (
      <G>
        <Path d="M74 198 H126 L123 314 H103 L100 232 L97 314 H77 Z" fill={c} />
        <Path
          d="M82 208 Q88 214 96 208 M104 208 Q112 214 118 208"
          stroke={shade(c, 0.4)}
          strokeWidth={2}
          fill="none"
        />
        <Rect x={74} y={198} width={52} height={6} fill={shade(c, -0.2)} />
      </G>
    ),
  },
  track: {
    name: 'Track pants',
    slot: 'bottom',
    tags: ['sport'],
    draw: c => (
      <G>
        <Path d="M74 198 H126 L123 314 H103 L100 232 L97 314 H77 Z" fill={c} />
        <Path
          d="M76 204 L79 312 M124 204 L121 312"
          stroke="#fff"
          strokeWidth={4}
        />
      </G>
    ),
  },
  snowpants: {
    name: 'Snow pants',
    slot: 'bottom',
    tags: ['winter'],
    draw: c => (
      <G>
        <Path d="M71 196 H129 L128 316 H102 L100 236 L98 316 H72 Z" fill={c} />
        <Path
          d="M74 250 H98 M102 250 H126 M74 284 H98 M102 284 H126"
          stroke={shade(c, -0.2)}
          strokeWidth={3}
        />
      </G>
    ),
  },
  trousers: {
    name: 'Smart trousers',
    slot: 'bottom',
    tags: ['party', 'school'],
    draw: c => (
      <G>
        <Path d="M74 198 H126 L123 316 H103 L100 232 L97 316 H77 Z" fill={c} />
        <Path
          d="M88 214 V314 M112 214 V314"
          stroke={shade(c, 0.2)}
          strokeWidth={1.5}
        />
      </G>
    ),
  },

  // Shoes.
  slippers: {
    name: 'Bunny slippers',
    slot: 'shoes',
    tags: [],
    draw: c => (
      <Pair>
        <Path d={LOW_FOOT} fill={c} />
        <Ellipse
          cx={80}
          cy={312}
          rx={3.5}
          ry={9}
          fill={c}
          transform="rotate(-15 80 312)"
        />
        <Ellipse
          cx={88}
          cy={311}
          rx={3.5}
          ry={9}
          fill={c}
          transform="rotate(10 88 311)"
        />
        <Circle cx={78} cy={324} r={1.6} fill={INK} />
      </Pair>
    ),
  },
  sandals: {
    name: 'Sandals',
    slot: 'shoes',
    tags: ['beach'],
    draw: c => (
      <Pair>
        <Rect
          x={68}
          y={329}
          width={32}
          height={4}
          rx={2}
          fill={shade(c, -0.25)}
        />
        <Rect x={79} y={316} width={20} height={4} rx={2} fill={c} />
        <Rect x={72} y={323} width={14} height={4} rx={2} fill={c} />
      </Pair>
    ),
  },
  sneakers: {
    name: 'Sneakers',
    slot: 'shoes',
    tags: ['sport', 'school'],
    draw: c => (
      <Pair>
        <Path d={FOOT} fill={c} />
        <Rect x={68} y={327} width={32} height={5} rx={2.5} fill="#fff" />
        <Path
          d="M82 318 L94 318 M80 322 L94 322"
          stroke="#fff"
          strokeWidth={1.6}
        />
      </Pair>
    ),
  },
  boots: {
    name: 'Boots',
    slot: 'shoes',
    tags: ['winter'],
    draw: c => (
      <Pair>
        <Path
          d="M78 278 H100 V324 Q100 332 92 332 H72 Q67 332 68 326 Q70 318 78 316 Z"
          fill={c}
        />
        <Rect x={76} y={276} width={26} height={10} rx={5} fill="#f4efe6" />
      </Pair>
    ),
  },
  partyshoes: {
    name: 'Party shoes',
    slot: 'shoes',
    tags: ['party'],
    draw: c => (
      <Pair>
        <Path d={LOW_FOOT} fill={c} />
        <Ellipse cx={80} cy={324} rx={4} ry={1.5} fill="#fff" opacity={0.7} />
        <Circle cx={90} cy={320} r={3} fill={shade(c, 0.4)} />
      </Pair>
    ),
  },
  schoolshoes: {
    name: 'School shoes',
    slot: 'shoes',
    tags: ['school'],
    draw: c => (
      <Pair>
        <Rect x={81} y={292} width={17} height={30} rx={4} fill="#fff" />
        <Path d={LOW_FOOT} fill={c} />
        <Rect
          x={84}
          y={320}
          width={10}
          height={2.5}
          rx={1}
          fill={shade(c, 0.4)}
        />
      </Pair>
    ),
  },

  // Extras.
  none: { name: 'None', slot: 'extra', tags: [], draw: () => null },
  sunhat: {
    name: 'Sun hat',
    slot: 'extra',
    tags: ['beach'],
    draw: c => (
      <G>
        <Ellipse cx={100} cy={44} rx={72} ry={14} fill={c} />
        <Path d="M66 44 Q68 8 100 7 Q132 8 134 44 Z" fill={c} />
        <Rect x={66} y={34} width={68} height={8} fill={shade(c, -0.25)} />
      </G>
    ),
  },
  sunglasses: {
    name: 'Sunglasses',
    slot: 'extra',
    tags: ['beach'],
    draw: c => (
      <G>
        <Rect
          x={70}
          y={78}
          width={24}
          height={16}
          rx={6}
          fill="#1d1a26"
          stroke={c}
          strokeWidth={3}
        />
        <Rect
          x={106}
          y={78}
          width={24}
          height={16}
          rx={6}
          fill="#1d1a26"
          stroke={c}
          strokeWidth={3}
        />
        <Line x1={94} y1={84} x2={106} y2={84} stroke={c} strokeWidth={3} />
        <Line
          x1={74}
          y1={82}
          x2={80}
          y2={82}
          stroke="#fff"
          strokeWidth={2}
          opacity={0.6}
        />
      </G>
    ),
  },
  cap: {
    name: 'Cap',
    slot: 'extra',
    tags: ['sport', 'beach'],
    draw: c => (
      <G>
        <Path d="M54 58 Q56 16 100 15 Q144 16 146 58 Z" fill={c} />
        <Path
          d="M54 56 Q24 58 30 66 Q60 64 100 60 L100 56 Z"
          fill={shade(c, -0.25)}
        />
        <Circle cx={100} cy={16} r={4} fill={shade(c, -0.25)} />
      </G>
    ),
  },
  tiara: {
    name: 'Tiara',
    slot: 'extra',
    tags: ['party'],
    draw: c => (
      <G>
        <Path
          d="M70 40 L76 20 L88 34 L100 12 L112 34 L124 20 L130 40 Z"
          fill="#ffcf3f"
          stroke="#d9a400"
          strokeWidth={1.5}
        />
        <Circle cx={100} cy={30} r={4} fill={c} />
        <Circle cx={80} cy={34} r={3} fill={c} />
        <Circle cx={120} cy={34} r={3} fill={c} />
      </G>
    ),
  },
  partyhat: {
    name: 'Party hat',
    slot: 'extra',
    tags: ['party'],
    draw: c => (
      <G>
        <Path d="M76 40 L100 -6 L124 40 Z" fill={c} />
        <Path d="M84 26 L116 26 M90 14 L110 14" stroke="#fff" strokeWidth={3} />
        <Circle cx={100} cy={-6} r={6} fill="#ffcf3f" />
      </G>
    ),
  },
  bowtie: {
    name: 'Bow tie',
    slot: 'extra',
    tags: ['party'],
    draw: c => (
      <G>
        <Path
          d="M86 124 L100 132 L86 140 Z M114 124 L100 132 L114 140 Z"
          fill={c}
        />
        <Circle cx={100} cy={132} r={3.5} fill={shade(c, -0.3)} />
      </G>
    ),
  },
  necklace: {
    name: 'Necklace',
    slot: 'extra',
    tags: ['party'],
    draw: c => (
      <G>
        <Path
          d="M84 124 Q100 146 116 124"
          stroke="#ffd84d"
          strokeWidth={2.5}
          fill="none"
        />
        <Path
          d="M100 132 L106 139 L100 146 L94 139 Z"
          fill={c}
          stroke="#ffd84d"
          strokeWidth={1.5}
        />
      </G>
    ),
  },
  hairbow: {
    name: 'Hair bow',
    slot: 'extra',
    tags: ['party', 'school'],
    draw: c => (
      <G>
        <Path
          d="M124 34 L108 22 L110 46 Z M124 34 L140 22 L138 46 Z"
          fill={c}
        />
        <Circle cx={124} cy={34} r={5} fill={shade(c, -0.25)} />
      </G>
    ),
  },
  beanie: {
    name: 'Beanie',
    slot: 'extra',
    tags: ['winter'],
    draw: c => (
      <G>
        <Path d="M53 62 Q54 16 100 14 Q146 16 147 62 Z" fill={c} />
        <Rect
          x={50}
          y={54}
          width={100}
          height={14}
          rx={7}
          fill={shade(c, -0.2)}
        />
        <Circle cx={100} cy={13} r={10} fill="#fff" />
      </G>
    ),
  },
  scarf: {
    name: 'Scarf',
    slot: 'extra',
    tags: ['winter'],
    draw: c => (
      <G>
        <Path
          d="M78 114 Q100 128 122 114 L124 132 Q100 146 76 132 Z"
          fill={c}
        />
        <Rect
          x={106}
          y={128}
          width={15}
          height={44}
          rx={4}
          fill={shade(c, -0.12)}
        />
        <Path
          d="M108 166 V174 M113 166 V174 M118 166 V174"
          stroke={shade(c, -0.3)}
          strokeWidth={2}
        />
      </G>
    ),
  },
  earmuffs: {
    name: 'Earmuffs',
    slot: 'extra',
    tags: ['winter'],
    draw: c => (
      <G>
        <Path
          d="M56 80 Q54 20 100 20 Q146 20 144 80"
          stroke={shade(c, -0.3)}
          strokeWidth={6}
          fill="none"
        />
        <Circle cx={54} cy={84} r={14} fill={c} />
        <Circle cx={146} cy={84} r={14} fill={c} />
      </G>
    ),
  },
  backpack: {
    name: 'School bag',
    slot: 'extra',
    tags: ['school'],
    draw: c => (
      <G>
        <Rect x={36} y={140} width={28} height={50} rx={8} fill={c} />
        <Rect x={136} y={140} width={28} height={50} rx={8} fill={c} />
        <Rect
          x={74}
          y={128}
          width={9}
          height={74}
          rx={4}
          fill={shade(c, -0.2)}
        />
        <Rect
          x={117}
          y={128}
          width={9}
          height={74}
          rx={4}
          fill={shade(c, -0.2)}
        />
      </G>
    ),
  },
  glasses: {
    name: 'Glasses',
    slot: 'extra',
    tags: ['school'],
    draw: c => (
      <G fill="rgba(255,255,255,0.15)" stroke={c} strokeWidth={3}>
        <Circle cx={82} cy={88} r={12} />
        <Circle cx={118} cy={88} r={12} />
        <Line x1={94} y1={86} x2={106} y2={86} />
      </G>
    ),
  },
  headband: {
    name: 'Sweatband',
    slot: 'extra',
    tags: ['sport'],
    draw: c => (
      <Path d="M54 62 Q100 22 146 62 L146 72 Q100 34 54 72 Z" fill={c} />
    ),
  },
  medal: {
    name: 'Medal',
    slot: 'extra',
    tags: ['sport'],
    draw: c => (
      <G>
        <Path
          d="M88 126 L100 160 L112 126"
          stroke={c}
          strokeWidth={6}
          fill="none"
        />
        <Circle
          cx={100}
          cy={166}
          r={10}
          fill="#ffcf3f"
          stroke="#d9a400"
          strokeWidth={2}
        />
        <SvgText
          x={100}
          y={170}
          fontSize={10}
          fontWeight="bold"
          fill="#a07800"
          textAnchor="middle"
        >
          1
        </SvgText>
      </G>
    ),
  },
  watch: {
    name: 'Watch',
    slot: 'extra',
    tags: ['sport', 'school'],
    draw: c => (
      <G>
        <Rect
          x={44}
          y={200}
          width={14}
          height={8}
          rx={2}
          fill={c}
          transform="rotate(10 51 204)"
        />
        <Circle
          cx={51}
          cy={204}
          r={4.5}
          fill="#fff"
          stroke={shade(c, -0.3)}
          strokeWidth={1.5}
        />
      </G>
    ),
  },
};

// Which pieces and hair styles each character has, per tab.
export const WARDROBE = {
  girl: {
    hair: ['long', 'ponytail', 'buns', 'braids', 'bob'],
    top: [
      'pjtop',
      'tank',
      'tee',
      'jersey',
      'schoolshirt',
      'sweater',
      'coat',
      'sparkle',
      'sundress',
      'gown',
      'pinafore',
    ],
    bottom: ['pjpants', 'shorts', 'skirt', 'jeans', 'track', 'snowpants'],
    shoes: [
      'slippers',
      'sandals',
      'sneakers',
      'boots',
      'partyshoes',
      'schoolshoes',
    ],
    extra: [
      'none',
      'sunhat',
      'sunglasses',
      'cap',
      'tiara',
      'necklace',
      'hairbow',
      'beanie',
      'scarf',
      'earmuffs',
      'backpack',
      'glasses',
      'headband',
      'medal',
    ],
  },
  boy: {
    hair: ['short', 'spiky', 'sidepart', 'curly', 'buzz'],
    top: [
      'pjtop',
      'tank',
      'tee',
      'beachshirt',
      'jersey',
      'schoolshirt',
      'sweater',
      'coat',
      'blazer',
    ],
    bottom: ['pjpants', 'shorts', 'jeans', 'track', 'snowpants', 'trousers'],
    shoes: [
      'slippers',
      'sandals',
      'sneakers',
      'boots',
      'partyshoes',
      'schoolshoes',
    ],
    extra: [
      'none',
      'cap',
      'sunglasses',
      'partyhat',
      'bowtie',
      'beanie',
      'scarf',
      'earmuffs',
      'backpack',
      'glasses',
      'watch',
      'headband',
      'medal',
    ],
  },
};

// The whole character in an outfit. outfit = { hair, top, bottom, shoes, extra },
// each { id, color }. `size` is the picture's height in points.
export function Character({ girl, outfit, size }) {
  const top = PIECES[outfit.top.id];
  const hair = HAIR[outfit.hair.id];
  const extra = PIECES[outfit.extra.id];
  const onHead = [
    'sunhat',
    'cap',
    'tiara',
    'partyhat',
    'beanie',
    'earmuffs',
    'headband',
    'hairbow',
    'sunglasses',
    'glasses',
  ].includes(outfit.extra.id);
  const behind = outfit.extra.id === 'backpack';
  return (
    <Svg width={(size * 200) / 340} height={size} viewBox="0 -10 200 350">
      {behind && extra.draw(outfit.extra.color)}
      {hair.back(outfit.hair.color)}
      <Body />
      {!top.full && PIECES[outfit.bottom.id].draw(outfit.bottom.color)}
      {PIECES[outfit.shoes.id].draw(outfit.shoes.color)}
      {top.draw(outfit.top.color)}
      {!onHead && !behind && extra.draw(outfit.extra.color)}
      <Head girl={girl} />
      {hair.front(outfit.hair.color)}
      {onHead && extra.draw(outfit.extra.color)}
    </Svg>
  );
}

// Where each tab's pieces sit in the picture, for the small item pictures.
const THUMB_BOX = {
  hair: '30 -10 140 190',
  top: '30 100 140 180',
  bottom: '50 190 100 135',
  shoes: '56 270 88 70',
  extra: '20 -10 160 230',
};

// A small picture of one piece (or hair style) on its own.
export function Thumb({ tab, id, color, size }) {
  const box = THUMB_BOX[tab];
  return (
    <Svg width={size} height={size} viewBox={box}>
      {tab === 'hair' ? (
        <G>
          {HAIR[id].back(color)}
          <Circle cx={100} cy={76} r={46} fill={SKIN} />
          {HAIR[id].front(color)}
        </G>
      ) : (
        PIECES[id].draw(color)
      )}
    </Svg>
  );
}
