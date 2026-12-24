// Board Race: roll the dice and race your 4 tokens home. 2–4 players on one
// phone, any of them played by the computer.
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from '../screen';
import { Text } from '../text';
import Svg, {
  Ellipse,
  G,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { HowToPlay } from '../GameMenu';
import {
  Background,
  Button,
  CoinPill,
  Confetti,
  THEMES,
  shared,
  Popup,
  QuitPopup,
} from '../ui';
import { SettingsPanel } from '../SettingsPage';
import {
  COLORS,
  HOME,
  LANE_CELLS,
  START,
  STARS,
  TRACK_CELLS,
  YARDS,
  cellOf,
  cpuMove,
  legalMoves,
  move,
  newGame,
  roll,
} from './logic';
import { NAVY } from '../premium';
import { skin, skinned } from '../skin';
import { Icon as AppIcon } from '../icons';
import { Icon as AppIcon2 } from '../designIcons';

export const WIN_COINS = 15; // for beating the computer

const rules = [
  ['🎲', 'Players take turns: tap the dice to roll it.'],
  [
    '6️⃣',
    'Roll a 6 to bring a token out of your corner onto your start square.',
  ],
  [
    '👆',
    'Then tap one of your glowing tokens to move it that many squares, round the board clockwise.',
  ],
  ['🔁', 'Rolling a 6 gives you another roll!'],
  [
    '💥',
    "Land on another player's token to send it back to its corner – and roll again.",
  ],
  [
    '⭐',
    'Start squares and star squares are safe: nobody can be sent back there.',
  ],
  [
    '🏠',
    'After going round, turn into your own colored lane. You need the exact number to reach the middle.',
  ],
  ['🏆', 'The first player to get all 4 tokens home wins!'],
];

const DOTS = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
  5: [
    [0, 0],
    [2, 0],
    [1, 1],
    [0, 2],
    [2, 2],
  ],
  6: [
    [0, 0],
    [2, 0],
    [0, 1],
    [2, 1],
    [0, 2],
    [2, 2],
  ],
};

function Dice({ value, size }) {
  const pip = size * 0.17;
  return (
    <View
      style={[
        styles.dice,
        {
          width: size,
          height: size,
          borderRadius: size * 0.18,
        },
      ]}
    >
      {!DOTS[value] && (
        <Text
          style={[
            styles.diceQ,
            { fontSize: size * 0.5, lineHeight: size * 0.8 },
          ]}
        >
          ?
        </Text>
      )}
      {(DOTS[value] ?? []).map(([cx, cy], i) => (
        <View
          key={i}
          style={[
            styles.pip,
            {
              width: pip,
              height: pip,
              borderRadius: pip / 2,
              left: size * (0.2 + cx * 0.3) - pip / 2,
              top: size * (0.2 + cy * 0.3) - pip / 2,
            },
          ]}
        />
      ))}
    </View>
  );
}

// Which way each player's start square points (the way tokens walk off it).
const START_ARROWS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
// The board's own, brighter shades of the four colors, and their pale floors.
const PAINT = ['#e71d36', '#23a82b', '#f7b80d', '#1683e2'];
const FLOOR = ['#ffdfe4', '#d9fbdc', '#fff2d2', '#d6edff'];

// The board picture: corners, track, lanes, stars and the middle. The corner
// of the player whose turn it is (`active`) gets a gold ring.
function BoardArt({ size, active }) {
  const sq = size / 15;
  const square = (key, c, r, fill) => (
    <Rect
      key={key}
      x={c * sq}
      y={r * sq}
      width={sq}
      height={sq}
      fill={fill}
      stroke="#cfd3e4"
      strokeWidth={0.8}
    />
  );
  const cells = [];
  TRACK_CELLS.forEach(([c, r], i) => {
    const startOf = START.indexOf(i);
    const star = STARS.includes(i);
    cells.push(
      square(
        `t${i}`,
        c,
        r,
        startOf >= 0 ? PAINT[startOf] : star ? '#fff1c9' : '#f8f9fe',
      ),
    );
    if (startOf >= 0) {
      // A white arrow showing the way out.
      const [dx, dy] = START_ARROWS[startOf];
      const cx = (c + 0.5) * sq;
      const cy = (r + 0.5) * sq;
      const a = sq * 0.32;
      const pts = [
        [cx + dx * a, cy + dy * a],
        [cx - dx * a * 0.6 - dy * a * 0.8, cy - dy * a * 0.6 + dx * a * 0.8],
        [cx - dx * a * 0.6 + dy * a * 0.8, cy - dy * a * 0.6 - dx * a * 0.8],
      ]
        .map(pt => pt.join(','))
        .join(' ');
      cells.push(<Polygon key={`a${i}`} points={pts} fill="#ffffff" />);
    }
    if (star)
      cells.push(
        <SvgText
          key={`s${i}`}
          x={(c + 0.5) * sq}
          y={(r + 0.78) * sq}
          fontSize={sq * 0.86}
          fill="#ffae00"
          textAnchor="middle"
        >
          ★
        </SvgText>,
      );
  });
  LANE_CELLS.forEach((lane, pl) =>
    lane.forEach(([c, r], i) =>
      cells.push(square(`l${pl}-${i}`, c, r, PAINT[pl])),
    ),
  );
  const m = 7.5 * sq;
  const tri = [
    `${6 * sq},${6 * sq} ${6 * sq},${9 * sq} ${m},${m}`,
    `${6 * sq},${6 * sq} ${9 * sq},${6 * sq} ${m},${m}`,
    `${9 * sq},${6 * sq} ${9 * sq},${9 * sq} ${m},${m}`,
    `${6 * sq},${9 * sq} ${9 * sq},${9 * sq} ${m},${m}`,
  ];
  return (
    <Svg width={size} height={size}>
      <Rect x={0} y={0} width={size} height={size} fill="#ffffff" />
      {YARDS.map(([ox, oy], pl) => (
        <G key={`y${pl}`}>
          <Rect
            x={ox * sq}
            y={oy * sq}
            width={6 * sq}
            height={6 * sq}
            fill={PAINT[pl]}
          />
          <Rect
            x={(ox + 0.6) * sq}
            y={(oy + 0.6) * sq}
            width={4.8 * sq}
            height={4.8 * sq}
            rx={sq * 0.8}
            fill={FLOOR[pl]}
            stroke={active === pl ? '#ffe14d' : '#ffffff'}
            strokeWidth={active === pl ? 5 : 3}
          />
          {[
            [2, 2],
            [4, 2],
            [2, 4],
            [4, 4],
          ].map(([x, y], k) => (
            <Ellipse
              key={k}
              cx={(ox + x) * sq}
              cy={(oy + y + 0.62) * sq}
              rx={sq * 0.82}
              ry={sq * 0.34}
              fill="rgba(255,255,255,0.6)"
              stroke={PAINT[pl]}
              strokeWidth={2}
              opacity={0.55}
            />
          ))}
        </G>
      ))}
      {cells}
      {tri.map((pts, pl) => (
        <Polygon
          key={`m${pl}`}
          points={pts}
          fill={PAINT[pl]}
          stroke="#ffffff"
          strokeWidth={1.5}
        />
      ))}
    </Svg>
  );
}

// A player standing on their square. It hops to each new square, and the ones
// that can move have a pulsing ring at their feet.
function Token({
  x,
  y,
  h,
  art,
  run,
  walking,
  feetAt,
  glow,
  front,
  onPress,
  label,
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  // While walking, the running pictures play; the child faces the way they go.
  const [step, setStep] = useState(0);
  const lastX = useRef(x);
  const facing = useRef(1);
  if (Math.abs(x - lastX.current) > 1) {
    facing.current = x < lastX.current ? -1 : 1;
    lastX.current = x;
  }
  if (!walking) facing.current = 1;
  useEffect(() => {
    if (!walking) return;
    const id = setInterval(() => setStep(n => (n + 1) % run.length), 60);
    return () => clearInterval(id);
  }, [walking, run]);
  useEffect(() => {
    if (!glow) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(0);
    };
  }, [glow, pulse]);
  useEffect(() => {
    const jump = Animated.sequence([
      Animated.timing(hop, {
        toValue: 1,
        duration: 65,
        useNativeDriver: true,
      }),
      Animated.timing(hop, {
        toValue: 0,
        duration: 70,
        useNativeDriver: true,
      }),
    ]);
    jump.start();
    return () => jump.stop();
  }, [x, y, hop]);
  const w = (h * 132) / 142;
  const [fx, fy] = feetAt;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={[
        styles.tokenBox,
        {
          left: x - w * fx,
          top: y - h * fy,
          width: w,
          height: h,
          zIndex: Math.round(y) + (front ? 1000 : 0),
        },
      ]}
    >
      {/* a child who can move pops up: grows and bounces from their feet */}
      <Animated.Image
        source={walking ? run[step] : art}
        fadeDuration={0}
        style={{
          width: w,
          height: h,
          transformOrigin: [w * fx, h * fy, 0],
          transform: [
            {
              translateY: hop.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -h * 0.1],
              }),
            },
            {
              translateY: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -h * 0.14],
              }),
            },
            {
              scale: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.3],
              }),
            },
            { scaleX: facing.current },
          ],
        }}
      />
    </Pressable>
  );
}

// The players: four children in each color, in the order of the tokens.
const KIDS = [
  [
    require('../art/ludo/kidRed0.png'),
    require('../art/ludo/kidRed1.png'),
    require('../art/ludo/kidRed2.png'),
    require('../art/ludo/kidRed3.png'),
  ],
  [
    require('../art/ludo/kidGreen0.png'),
    require('../art/ludo/kidGreen1.png'),
    require('../art/ludo/kidGreen2.png'),
    require('../art/ludo/kidGreen3.png'),
  ],
  [
    require('../art/ludo/kidYellow0.png'),
    require('../art/ludo/kidYellow1.png'),
    require('../art/ludo/kidYellow2.png'),
    require('../art/ludo/kidYellow3.png'),
  ],
  [
    require('../art/ludo/kidBlue0.png'),
    require('../art/ludo/kidBlue1.png'),
    require('../art/ludo/kidBlue2.png'),
    require('../art/ludo/kidBlue3.png'),
  ],
];

// Six running pictures for each child, shown in turn while they walk.
const RUN = [
  [
    [
      require('../art/ludo/run/kidRed0_0.png'),
      require('../art/ludo/run/kidRed0_1.png'),
      require('../art/ludo/run/kidRed0_2.png'),
      require('../art/ludo/run/kidRed0_3.png'),
      require('../art/ludo/run/kidRed0_4.png'),
      require('../art/ludo/run/kidRed0_5.png'),
    ],
    [
      require('../art/ludo/run/kidRed1_0.png'),
      require('../art/ludo/run/kidRed1_1.png'),
      require('../art/ludo/run/kidRed1_2.png'),
      require('../art/ludo/run/kidRed1_3.png'),
      require('../art/ludo/run/kidRed1_4.png'),
      require('../art/ludo/run/kidRed1_5.png'),
    ],
    [
      require('../art/ludo/run/kidRed2_0.png'),
      require('../art/ludo/run/kidRed2_1.png'),
      require('../art/ludo/run/kidRed2_2.png'),
      require('../art/ludo/run/kidRed2_3.png'),
      require('../art/ludo/run/kidRed2_4.png'),
      require('../art/ludo/run/kidRed2_5.png'),
    ],
    [
      require('../art/ludo/run/kidRed3_0.png'),
      require('../art/ludo/run/kidRed3_1.png'),
      require('../art/ludo/run/kidRed3_2.png'),
      require('../art/ludo/run/kidRed3_3.png'),
      require('../art/ludo/run/kidRed3_4.png'),
      require('../art/ludo/run/kidRed3_5.png'),
    ],
  ],
  [
    [
      require('../art/ludo/run/kidGreen0_0.png'),
      require('../art/ludo/run/kidGreen0_1.png'),
      require('../art/ludo/run/kidGreen0_2.png'),
      require('../art/ludo/run/kidGreen0_3.png'),
      require('../art/ludo/run/kidGreen0_4.png'),
      require('../art/ludo/run/kidGreen0_5.png'),
    ],
    [
      require('../art/ludo/run/kidGreen1_0.png'),
      require('../art/ludo/run/kidGreen1_1.png'),
      require('../art/ludo/run/kidGreen1_2.png'),
      require('../art/ludo/run/kidGreen1_3.png'),
      require('../art/ludo/run/kidGreen1_4.png'),
      require('../art/ludo/run/kidGreen1_5.png'),
    ],
    [
      require('../art/ludo/run/kidGreen2_0.png'),
      require('../art/ludo/run/kidGreen2_1.png'),
      require('../art/ludo/run/kidGreen2_2.png'),
      require('../art/ludo/run/kidGreen2_3.png'),
      require('../art/ludo/run/kidGreen2_4.png'),
      require('../art/ludo/run/kidGreen2_5.png'),
    ],
    [
      require('../art/ludo/run/kidGreen3_0.png'),
      require('../art/ludo/run/kidGreen3_1.png'),
      require('../art/ludo/run/kidGreen3_2.png'),
      require('../art/ludo/run/kidGreen3_3.png'),
      require('../art/ludo/run/kidGreen3_4.png'),
      require('../art/ludo/run/kidGreen3_5.png'),
    ],
  ],
  [
    [
      require('../art/ludo/run/kidYellow0_0.png'),
      require('../art/ludo/run/kidYellow0_1.png'),
      require('../art/ludo/run/kidYellow0_2.png'),
      require('../art/ludo/run/kidYellow0_3.png'),
      require('../art/ludo/run/kidYellow0_4.png'),
      require('../art/ludo/run/kidYellow0_5.png'),
    ],
    [
      require('../art/ludo/run/kidYellow1_0.png'),
      require('../art/ludo/run/kidYellow1_1.png'),
      require('../art/ludo/run/kidYellow1_2.png'),
      require('../art/ludo/run/kidYellow1_3.png'),
      require('../art/ludo/run/kidYellow1_4.png'),
      require('../art/ludo/run/kidYellow1_5.png'),
    ],
    [
      require('../art/ludo/run/kidYellow2_0.png'),
      require('../art/ludo/run/kidYellow2_1.png'),
      require('../art/ludo/run/kidYellow2_2.png'),
      require('../art/ludo/run/kidYellow2_3.png'),
      require('../art/ludo/run/kidYellow2_4.png'),
      require('../art/ludo/run/kidYellow2_5.png'),
    ],
    [
      require('../art/ludo/run/kidYellow3_0.png'),
      require('../art/ludo/run/kidYellow3_1.png'),
      require('../art/ludo/run/kidYellow3_2.png'),
      require('../art/ludo/run/kidYellow3_3.png'),
      require('../art/ludo/run/kidYellow3_4.png'),
      require('../art/ludo/run/kidYellow3_5.png'),
    ],
  ],
  [
    [
      require('../art/ludo/run/kidBlue0_0.png'),
      require('../art/ludo/run/kidBlue0_1.png'),
      require('../art/ludo/run/kidBlue0_2.png'),
      require('../art/ludo/run/kidBlue0_3.png'),
      require('../art/ludo/run/kidBlue0_4.png'),
      require('../art/ludo/run/kidBlue0_5.png'),
    ],
    [
      require('../art/ludo/run/kidBlue1_0.png'),
      require('../art/ludo/run/kidBlue1_1.png'),
      require('../art/ludo/run/kidBlue1_2.png'),
      require('../art/ludo/run/kidBlue1_3.png'),
      require('../art/ludo/run/kidBlue1_4.png'),
      require('../art/ludo/run/kidBlue1_5.png'),
    ],
    [
      require('../art/ludo/run/kidBlue2_0.png'),
      require('../art/ludo/run/kidBlue2_1.png'),
      require('../art/ludo/run/kidBlue2_2.png'),
      require('../art/ludo/run/kidBlue2_3.png'),
      require('../art/ludo/run/kidBlue2_4.png'),
      require('../art/ludo/run/kidBlue2_5.png'),
    ],
    [
      require('../art/ludo/run/kidBlue3_0.png'),
      require('../art/ludo/run/kidBlue3_1.png'),
      require('../art/ludo/run/kidBlue3_2.png'),
      require('../art/ludo/run/kidBlue3_3.png'),
      require('../art/ludo/run/kidBlue3_4.png'),
      require('../art/ludo/run/kidBlue3_5.png'),
    ],
  ],
];

// Where each picture's feet are, as a share of its width and height, so that
// every child stands in the middle of their circle.
const FEET = [
  [
    [0.585, 0.919],
    [0.53, 0.923],
    [0.617, 0.891],
    [0.534, 0.898],
  ],
  [
    [0.578, 0.912],
    [0.597, 0.919],
    [0.644, 0.898],
    [0.616, 0.895],
  ],
  [
    [0.616, 0.821],
    [0.562, 0.838],
    [0.642, 0.859],
    [0.589, 0.863],
  ],
  [
    [0.583, 0.817],
    [0.559, 0.835],
    [0.614, 0.859],
    [0.555, 0.859],
  ],
];

const nameOf = (seats, pl) => {
  const humans = seats.filter(s => s === 'human').length;
  if (seats[pl] === 'cpu') return `${COLORS[pl].name} 🤖`;
  return humans === 1 ? 'You' : COLORS[pl].name;
};

function Match({ progress, setProgress, onMenu }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [game, setGameState] = useState(
    () => progress.ludo.game ?? newGame(progress.ludo.seats),
  );
  const [anim, setAnim] = useState(null); // { pl, t, path, i, res } while a token walks
  const [rolling, setRolling] = useState(null); // dice face shown while rolling
  // Each player's last roll. A saved game still shows the roll waiting to be used.
  const [lastRolls, setLastRolls] = useState(() =>
    [0, 1, 2, 3].map(k => (game.rolled && game.turn === k ? game.dice : null)),
  );
  const [showEnd, setShowEnd] = useState(false);
  const [held, setHeld] = useState(null); // whose roll had no move, shown briefly
  const [asking, setAsking] = useState(false); // "Quit or resume?" is showing
  const pl = game.turn;
  const isCpu = game.seats[pl] === 'cpu';
  // Nothing new happens while the player is being asked about quitting.
  const busy =
    !!anim ||
    asking ||
    rolling !== null ||
    held !== null ||
    game.winner !== null;
  // The card stays on a player for a moment so their roll can be seen.
  const shown = held ?? pl;
  useEffect(() => {
    if (held === null) return;
    const id = setTimeout(() => setHeld(null), 900);
    return () => clearTimeout(id);
  }, [held]);
  // The card with the die pulses while it waits to be tapped.
  const canRoll = !busy && !game.rolled && !isCpu;
  const nudge = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!canRoll) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(nudge, {
          toValue: 1,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(nudge, {
          toValue: 0,
          duration: 420,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      nudge.setValue(0);
    };
  }, [canRoll, nudge]);

  const setGame = g => {
    setGameState(g);
    setProgress(p => ({
      ...p,
      ludo: { ...p.ludo, game: g.winner === null ? g : null },
    }));
  };

  // Back asks first; once the game is won there is nothing to lose.
  const leave = () => {
    if (game.winner !== null) onMenu();
    else setAsking(true);
  };
  const quit = () => {
    setProgress(p => ({ ...p, ludo: { ...p.ludo, game: null } }));
    onMenu();
  };
  const onBack = useRef(leave);
  onBack.current = asking ? () => setAsking(false) : leave;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  // A roll still tumbling when the player quits must not save the game again.
  const tumble = useRef(null);
  useEffect(() => () => clearInterval(tumble.current), []);

  // Rolls with a short tumble of faces first.
  const doRoll = () => {
    if (busy || game.rolled) return;
    feedback.dice();
    let n = 0;
    setRolling(1 + Math.floor(Math.random() * 6));
    tumble.current = setInterval(() => {
      n++;
      setRolling(1 + Math.floor(Math.random() * 6));
      if (n >= 6) {
        clearInterval(tumble.current);
        const v = 1 + Math.floor(Math.random() * 6);
        setRolling(null);
        setLastRolls(r => r.map((x, k) => (k === pl ? v : x)));
        const g = roll(game, v);
        setGame(g);
        if (g.passed) setHeld(pl);
      }
    }, 70);
  };

  const doMove = t => {
    if (anim || !game.rolled) return;
    const res = move(game, t);
    if (!res) return;
    feedback.hop(); // the first step; the rest sound as the child walks
    setAnim({ pl, t, path: res.path, i: 0, res });
  };

  // A walking token, one square at a time; then the move counts.
  useEffect(() => {
    if (!anim) return;
    if (anim.i < anim.path.length - 1) {
      const id = setTimeout(() => {
        setAnim(a => ({ ...a, i: a.i + 1 }));
        feedback.hop();
      }, 220);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => {
      const { res } = anim;
      setAnim(null);
      setGame(res.game);
      if (res.game.winner !== null) {
        feedback.win();
        const humanWon = game.seats[res.game.winner] === 'human';
        const vsCpu = game.seats.includes('cpu');
        setProgress(p => ({
          ...p,
          coins: p.coins + (humanWon && vsCpu ? WIN_COINS : 0),
          ludo: {
            ...p.ludo,
            game: null,
            played: p.ludo.played + 1,
            won: p.ludo.won + (humanWon && vsCpu ? 1 : 0),
          },
        }));
        setShowEnd(true);
      } else if (res.captured.length) {
        feedback.caught();
      } else if (res.home) {
        feedback.bottleDone();
      }
    }, 160);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim]);

  // The computer rolls and moves by itself; a player with only one choice
  // moves by itself too.
  useEffect(() => {
    if (busy) return;
    if (!game.rolled) {
      if (!isCpu) return;
      const id = setTimeout(doRoll, 650);
      return () => clearTimeout(id);
    }
    const moves = legalMoves(game, game.dice);
    const same = moves.every(
      t => game.tokens[pl][t] === game.tokens[pl][moves[0]],
    );
    if (isCpu || same) {
      const id = setTimeout(
        () => doMove(isCpu ? cpuMove(game) : moves[0]),
        isCpu ? 550 : 350,
      );
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, busy]);

  const size = Math.min(
    width - 20,
    480,
    height - insets.top - insets.bottom - 290,
  );
  const sq = size / 15;
  const movable =
    game.rolled && !anim && !isCpu ? legalMoves(game, game.dice) : [];

  // Where every token is drawn; tokens sharing a square get smaller and spread out.
  const placed = [];
  game.tokens.forEach((row, p) => {
    // Colors that aren't playing keep their children in their corner too.
    row.forEach((pos, t) => {
      const at =
        anim && anim.pl === p && anim.t === t ? anim.path[anim.i] : pos;
      placed.push({ p, t, pos: at, ...cellOf(p, at, t) });
    });
  });
  const groups = {};
  placed.forEach(tk => {
    if (tk.pos < 0 || tk.pos >= HOME) return;
    const k = `${tk.x},${tk.y}`;
    (groups[k] = groups[k] || []).push(tk);
  });

  // A playing color's card: its face and last roll. The one whose turn it is
  // has a white edge, and is tapped to roll.
  const card = p => {
    if (!game.seats[p]) return <View style={styles.cardEmpty} />;
    const now = p === shown && game.winner === null;
    const tap = now && canRoll;
    return (
      <Pressable
        onPress={tap ? doRoll : null}
        disabled={!tap}
        accessibilityRole="button"
        accessibilityLabel={now ? 'Roll the dice' : `${COLORS[p].name} dice`}
        accessibilityState={{ disabled: !tap }}
        hitSlop={12}
      >
        <Animated.View
          style={[
            styles.turnCard,
            {
              backgroundColor: PAINT[p],
              borderColor: now ? '#ffffff' : FLOOR[p],
            },
            tap && {
              transform: [
                {
                  scale: nudge.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.1],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.face, { backgroundColor: FLOOR[p] }]}>
            <Image source={KIDS[p][0]} style={styles.faceArt} />
          </View>
          <View style={styles.smallDice}>
            <Dice
              value={now && rolling !== null ? rolling : lastRolls[p]}
              size={38}
            />
          </View>
        </Animated.View>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        shared.root,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <Background themeKey={progress.themeKey} width={width} height={height} />
      <View style={shared.header}>
        <Pressable
          onPress={leave}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={styles.back}
        >
          <AppIcon name="back" size={22} color="#3a1a9e" />
        </Pressable>
        <CoinPill coins={progress.coins} theme={theme} />
      </View>

      <View style={styles.playArea}>
        {/* red and green sit above their corners, blue and yellow below */}
        <View style={[styles.cardRow, { width: size + 12 }]}>
          {card(0)}
          {card(1)}
        </View>

        <View style={styles.frame}>
          <View style={{ width: size, height: size }}>
            <View style={styles.board}>
              <BoardArt size={size} active={game.winner === null ? pl : null} />
            </View>
            {placed.map(tk => {
              const group = groups[`${tk.x},${tk.y}`];
              const many = group && group.length > 1;
              const k = many ? group.indexOf(tk) : 0;
              const shift = many
                ? [
                    [-0.22, -0.18],
                    [0.22, -0.18],
                    [-0.22, 0.2],
                    [0.22, 0.2],
                  ][k % 4]
                : [0, 0];
              const home = tk.pos >= HOME;
              const yard = tk.pos < 0;
              const tall = home ? 0.95 : yard ? 1.9 : many ? 1.25 : 1.65;
              const feet = home ? 0.3 : yard ? 0.62 : 0.34;
              const can = tk.p === pl && movable.includes(tk.t);
              return (
                <Token
                  key={`${tk.p}-${tk.t}`}
                  x={(tk.x + shift[0]) * sq}
                  y={(tk.y + shift[1] + feet) * sq}
                  h={sq * tall}
                  art={KIDS[tk.p][tk.t]}
                  feetAt={FEET[tk.p][tk.t]}
                  run={RUN[tk.p][tk.t]}
                  walking={!!anim && anim.pl === tk.p && anim.t === tk.t}
                  glow={can}
                  front={can || (anim && anim.pl === tk.p && anim.t === tk.t)}
                  onPress={can ? () => doMove(tk.t) : null}
                  label={`${COLORS[tk.p].name} token ${tk.t + 1}`}
                />
              );
            })}
          </View>
        </View>

        <View style={[styles.cardRow, { width: size + 12 }]}>
          {card(3)}
          {card(2)}
        </View>
      </View>

      {asking && game.winner === null && (
        <QuitPopup
          theme={theme}
          onQuit={quit}
          onResume={() => setAsking(false)}
        />
      )}

      {showEnd && game.winner !== null && (
        <Popup>
          <Confetti
            width={width}
            height={height}
            colors={[COLORS[game.winner].color, '#ffd84d', '#ffffff']}
          />
          <View style={[shared.card]}>
            <Text
              style={[shared.winTitle, { color: COLORS[game.winner].color }]}
            >
              {nameOf(game.seats, game.winner) === 'You'
                ? 'You win!'
                : `${nameOf(game.seats, game.winner)} wins!`}
            </Text>
            {game.seats[game.winner] === 'human' &&
              game.seats.includes('cpu') && (
                <Text style={[shared.coinsWon, styles.gold]}>
                  +{WIN_COINS} 🪙
                </Text>
              )}
            <View style={shared.winButtons}>
              <Pressable
                onPress={onMenu}
                accessibilityRole="button"
                accessibilityLabel="Menu"
                style={[shared.button, shared.popSecondary]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  Menu
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setShowEnd(false);
                  setGame(newGame(game.seats));
                }}
                accessibilityRole="button"
                accessibilityLabel="Play again"
                style={[shared.button, shared.popPrimary]}
              >
                <Text style={[shared.buttonText, styles.darkText]}>
                  Play again
                </Text>
              </Pressable>
            </View>
          </View>
        </Popup>
      )}
    </View>
  );
}

// The menu: who plays each color, and Start.
// Who sits where for each of the buttons above the colors.
const PRESETS = [
  { label: '2 Players', icon: 'person', seats: ['human', null, 'human', null] },
  {
    label: '3 Players',
    icon: 'players',
    seats: ['human', 'human', 'human', null],
  },
  {
    label: '4 Players',
    icon: 'players',
    seats: ['human', 'human', 'human', 'human'],
  },
  { label: 'Computer', icon: 'computer', seats: ['human', null, 'cpu', null] },
];
// Tapping a color steps through these.
const NEXT_KIND = { off: 'human', human: 'cpu', cpu: null };
const KIND_NAMES = { off: 'Off', human: 'Person', cpu: 'Computer' };
const LOOKS = {
  red: { art: require('../art/pawnRed.png'), bg: '#f02c45', ink: '#ffffff' },
  green: {
    art: require('../art/pawnGreen.png'),
    bg: '#a6f2b4',
    ink: '#0d3b1e',
  },
  yellow: {
    art: require('../art/pawnYellow.png'),
    bg: '#ffe071',
    ink: '#4a2600',
  },
  blue: {
    art: require('../art/pawnBlue.png'),
    bg: '#b5dcff',
    ink: '#0a2050',
  },
};
const TITLE = require('../art/ludoTitle.png');
const START_ART = require('../art/startGame.png');

function Menu({ progress, setProgress, onHome, onPlay }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [showSettings, setShowSettings] = useState(false);
  const { seats } = progress.ludo;
  const active = seats.filter(Boolean).length;
  const vsCpu = seats.includes('cpu');
  const column = Math.min(width, 480);
  const titleWidth = Math.min(column * 0.82, height * 0.4);

  const setSeats = next =>
    setProgress(pr => ({ ...pr, ludo: { ...pr.ludo, seats: next } }));
  const start = () => {
    setProgress(pr => ({ ...pr, ludo: { ...pr.ludo, game: null } }));
    onPlay();
  };

  return (
    <View
      style={[
        shared.root,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <Background themeKey={progress.themeKey} width={width} height={height} />
      <View style={shared.header}>
        <Pressable
          onPress={onHome}
          accessibilityRole="button"
          accessibilityLabel="Home"
          hitSlop={8}
          style={styles.back}
        >
          <AppIcon name="back" size={22} color="#3a1a9e" />
        </Pressable>
        <View style={shared.headerButtons}>
          <CoinPill coins={progress.coins} theme={theme} />
          <Button
            icon="settings"
            accessibilityLabel="Settings"
            theme={theme}
            onPress={() => setShowSettings(true)}
            small
          />
        </View>
      </View>
      <ScrollView
        style={styles.menuScroll}
        contentContainerStyle={styles.menuContent}
      >
        <Image
          source={TITLE}
          style={{ width: titleWidth, height: (titleWidth * 728) / 1288 }}
          accessibilityLabel="Ludo"
        />
        <View style={styles.selectPill}>
          <Text style={styles.selectText}>Select Players</Text>
        </View>

        <View
          style={[styles.panel, { backgroundColor: skin()?.card ?? NAVY.card }]}
        >
          <View style={styles.presets}>
            {PRESETS.map(preset => {
              const on =
                preset.label === 'Computer'
                  ? vsCpu
                  : !vsCpu && preset.label === `${active} Players`;
              const ink = on ? '#3a2000' : '#0a2050';
              return (
                <Pressable
                  key={preset.label}
                  onPress={() => setSeats(preset.seats)}
                  accessibilityRole="button"
                  accessibilityLabel={preset.label}
                  accessibilityState={{ selected: on }}
                  style={[styles.preset, on && styles.presetOn]}
                >
                  <AppIcon2 name={preset.icon} size={28} color={ink} />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[styles.presetText, { color: ink }]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.colorGrid}>
            {COLORS.map((c, p) => {
              const kind = seats[p] ?? 'off';
              const look = LOOKS[c.key];
              return (
                <Pressable
                  key={c.key}
                  onPress={() =>
                    setSeats(
                      seats.map((old, i) => (i === p ? NEXT_KIND[kind] : old)),
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${c.name}: ${KIND_NAMES[kind]}`}
                  style={[styles.colorCard, { backgroundColor: look.bg }]}
                >
                  <Image source={look.art} style={styles.pawn} />
                  <View style={styles.colorText}>
                    <Text style={[styles.colorName, { color: look.ink }]}>
                      {c.name}
                    </Text>
                    <Text style={[styles.colorKind, { color: look.ink }]}>
                      {KIND_NAMES[kind]}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.mark,
                      { borderColor: look.ink },
                      kind === 'human' && styles.markPerson,
                      kind === 'cpu' && styles.markCpu,
                    ]}
                  >
                    {kind === 'human' && <Text style={styles.markTick}>✓</Text>}
                    {kind === 'cpu' && (
                      <AppIcon2 name="computer" size={15} color="#ffffff" />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {active < 2 && (
          <Text style={[styles.note, styles.warning]}>
            Choose at least 2 players
          </Text>
        )}

        <Pressable
          onPress={start}
          disabled={active < 2}
          accessibilityRole="button"
          accessibilityLabel="Start new game"
          accessibilityState={{ disabled: active < 2 }}
          style={({ pressed }) => [
            styles.startArtBox,
            pressed && styles.startPressed,
            active < 2 && styles.startOff,
          ]}
        >
          <Image source={START_ART} style={styles.startArt} />
        </Pressable>

        <HowToPlay
          gameKey="ludo"
          title="Board Race"
          rules={rules}
          progress={progress}
          setProgress={setProgress}
        />
      </ScrollView>
      {showSettings && (
        <SettingsPanel
          progress={progress}
          onChange={change => setProgress(p => ({ ...p, ...change }))}
          onClose={() => setShowSettings(false)}
        />
      )}
    </View>
  );
}

export default function Ludo({ progress, setProgress, onHome }) {
  // Not usePlaying: its Back leaves at once, and a match asks first.
  const [playing, setPlaying] = useState(null);
  if (playing === null) {
    return (
      <Menu
        progress={progress}
        setProgress={setProgress}
        onHome={onHome}
        onPlay={() => setPlaying(Date.now())}
      />
    );
  }
  return (
    <Match
      key={playing}
      progress={progress}
      setProgress={setProgress}
      onMenu={() => setPlaying(null)}
    />
  );
}

const styles = skinned(
  StyleSheet.create({
    menuContent: { alignItems: 'center', paddingBottom: 24 },
    back: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: '#ffffff',
      borderWidth: 3,
      borderColor: '#5a3ad8',
      alignItems: 'center',
      justifyContent: 'center',
    },
    selectPill: {
      marginTop: 4,
      marginBottom: 8,
      paddingHorizontal: 34,
      paddingVertical: 8,
      borderRadius: 24,
      borderWidth: 3,
      borderColor: '#5fa8ff',
      backgroundColor: '#0d2f8a',
    },
    selectText: { color: '#ffffff', fontSize: 20, fontWeight: '900' },
    panel: {
      width: '92%',
      maxWidth: 440,
      padding: 10,
      gap: 10,
      borderRadius: 22,
      borderWidth: 3,
      borderColor: '#5fa8ff',
      elevation: 8,
    },
    presets: { flexDirection: 'row', gap: 6 },
    preset: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 8,
      paddingHorizontal: 2,
      borderRadius: 14,
      backgroundColor: '#e3f1ff',
      borderBottomWidth: 4,
      borderColor: '#9cc4f0',
    },
    presetOn: { backgroundColor: '#ffd23f', borderColor: '#d98a00' },
    presetText: { fontSize: 12.5, fontWeight: '900' },
    colorGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 10,
      padding: 8,
      borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.3)',
    },
    colorCard: {
      width: '48.5%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 10,
      paddingHorizontal: 6,
      borderRadius: 16,
      borderWidth: 3,
      borderColor: 'rgba(255,255,255,0.8)',
      elevation: 4,
    },
    pawn: { width: 49, height: 60 },
    colorText: { flex: 1 },
    colorName: { fontSize: 18, fontWeight: '900' },
    colorKind: { fontSize: 11, fontWeight: '700', opacity: 0.8 },
    mark: {
      position: 'absolute',
      top: 5,
      right: 5,
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    markPerson: { backgroundColor: '#22b84a', borderColor: '#ffffff' },
    markCpu: { backgroundColor: '#2a2f6b', borderColor: '#ffffff' },
    markTick: { color: '#ffffff', fontSize: 14, fontWeight: '900' },
    startArtBox: {
      width: '54%',
      maxWidth: 250,
      marginTop: 12,
      marginBottom: 8,
    },
    startArt: { width: '100%', height: undefined, aspectRatio: 564 / 146 },
    startPressed: { transform: [{ scale: 0.97 }] },
    startOff: { opacity: 0.45 },
    warning: { color: '#ffffff' },
    cardRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginVertical: 8,
    },
    cardEmpty: { width: 106 },
    turnCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      padding: 5,
      borderRadius: 16,
      borderWidth: 3,
      borderColor: '#ffffff',
      elevation: 5,
    },
    face: {
      width: 46,
      height: 46,
      borderRadius: 11,
      overflow: 'hidden',
    },
    faceArt: {
      position: 'absolute',
      width: 72,
      height: 77,
      left: -13,
      top: -3,
    },
    smallDice: {
      padding: 4,
      borderRadius: 11,
      backgroundColor: '#1683e2',
    },
    board: { borderRadius: 8, overflow: 'hidden' },
    frame: {
      padding: 6,
      borderRadius: 16,
      backgroundColor: '#ffffff',
      elevation: 10,
    },
    tokenBox: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    playArea: {
      flex: 1,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 12,
    },
    dice: {
      backgroundColor: '#ffffff',
      borderBottomWidth: 4,
      borderRightWidth: 2,
      borderColor: '#cfc8dc',
      elevation: 3,
    },
    diceQ: { textAlign: 'center', fontWeight: '900', color: '#9b93ad' },
    pip: { position: 'absolute', backgroundColor: '#2a1f45' },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
    menuScroll: { width: '100%', maxWidth: 420, marginTop: 20 },
    note: {
      fontSize: 13,
      textAlign: 'center',
      marginTop: 6,
      marginHorizontal: 20,
    },
  }),
);
