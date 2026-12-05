// Board Race: roll the dice and race your 4 tokens home. 2–4 players on one
// phone, any of them played by the computer.
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text, AnimatedText } from '../text';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { HowToPlay, usePlaying } from '../GameMenu';
import {
  Background,
  Button,
  CoinPill,
  Confetti,
  SettingsPanel,
  THEMES,
  shared,
} from '../ui';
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

// A darker shade of a #rrggbb color (k = 0..1 of the way to black).
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.round(v * (1 - k));
  const r = f(n >> 16);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `rgb(${r},${g},${b})`;
};

// Which way each player's start square points (the way tokens walk off it).
const START_ARROWS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

// The board picture: corners, track, lanes, stars and the middle. The corner
// of the player whose turn it is (`active`) gets a gold ring.
function BoardArt({ size, active }) {
  const sq = size / 15;
  const cells = [];
  TRACK_CELLS.forEach(([c, r], i) => {
    const startOf = START.indexOf(i);
    const star = STARS.includes(i);
    cells.push(
      <Rect
        key={`t${i}`}
        x={c * sq}
        y={r * sq}
        width={sq}
        height={sq}
        fill={
          startOf >= 0
            ? `url(#g${startOf})`
            : star
            ? '#fff6d6'
            : (c + r) % 2
            ? '#ffffff'
            : '#f6f3fb'
        }
        stroke="#d6d0e2"
        strokeWidth={0.8}
      />,
    );
    if (startOf >= 0) {
      // A white arrow showing the way out.
      const [dx, dy] = START_ARROWS[startOf];
      const cx = (c + 0.5) * sq;
      const cy = (r + 0.5) * sq;
      const a = sq * 0.3;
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
          y={(r + 0.74) * sq}
          fontSize={sq * 0.72}
          fill="#f2b400"
          textAnchor="middle"
        >
          ★
        </SvgText>,
      );
  });
  LANE_CELLS.forEach((lane, pl) =>
    lane.forEach(([c, r], i) =>
      cells.push(
        <Rect
          key={`l${pl}-${i}`}
          x={c * sq}
          y={r * sq}
          width={sq}
          height={sq}
          fill={`url(#g${pl})`}
          stroke="#d6d0e2"
          strokeWidth={0.8}
        />,
      ),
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
      <Defs>
        {COLORS.map((col, pl) => (
          <LinearGradient key={pl} id={`g${pl}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={col.color} />
            <Stop offset="1" stopColor={shade(col.color, 0.22)} />
          </LinearGradient>
        ))}
      </Defs>
      <Rect x={0} y={0} width={size} height={size} fill="#ffffff" />
      {YARDS.map(([ox, oy], pl) => (
        <G key={`y${pl}`}>
          <Rect
            x={ox * sq}
            y={oy * sq}
            width={6 * sq}
            height={6 * sq}
            fill={`url(#g${pl})`}
          />
          <Rect
            x={(ox + 0.85) * sq}
            y={(oy + 0.95) * sq}
            width={4.3 * sq}
            height={4.3 * sq}
            rx={sq * 0.7}
            fill={shade(COLORS[pl].color, 0.35)}
            opacity={0.35}
          />
          <Rect
            x={(ox + 0.85) * sq}
            y={(oy + 0.85) * sq}
            width={4.3 * sq}
            height={4.3 * sq}
            rx={sq * 0.7}
            fill="#ffffff"
            stroke={active === pl ? '#ffd84d' : 'none'}
            strokeWidth={active === pl ? 3 : 0}
          />
          {[
            [2, 2],
            [4, 2],
            [2, 4],
            [4, 4],
          ].map(([x, y], k) => (
            <G key={k}>
              <Circle
                cx={(ox + x) * sq}
                cy={(oy + y) * sq}
                r={sq * 0.66}
                fill={COLORS[pl].light}
                stroke={COLORS[pl].color}
                strokeWidth={2}
              />
              <Circle
                cx={(ox + x) * sq}
                cy={(oy + y) * sq}
                r={sq * 0.38}
                fill="none"
                stroke={COLORS[pl].color}
                strokeWidth={1}
                opacity={0.4}
              />
            </G>
          ))}
        </G>
      ))}
      {cells}
      {tri.map((pts, pl) => (
        <Polygon
          key={`m${pl}`}
          points={pts}
          fill={`url(#g${pl})`}
          stroke="#ffffff"
          strokeWidth={1}
        />
      ))}
    </Svg>
  );
}

// A map-pin shaped token: a round head with a point that stands on its square.
function PinArt({ d, color }) {
  const r = d * 0.44;
  const cx = d / 2;
  const cy = r + 2.5;
  const tip = d * 1.2;
  const tail = (k, e) =>
    `${cx - k * 0.8},${cy + k * 0.6} ${cx + k * 0.8},${cy + k * 0.6} ${cx},${
      tip + e
    }`;
  return (
    <Svg width={d} height={d * 1.25} style={styles.pinSvg}>
      <Ellipse
        cx={cx}
        cy={tip - 1}
        rx={r * 0.7}
        ry={r * 0.28}
        fill="rgba(0,0,0,0.3)"
      />
      <Polygon points={tail(r + 2.5, 1.5)} fill="#ffffff" />
      <Circle cx={cx} cy={cy} r={r + 2.5} fill="#ffffff" />
      <Polygon points={tail(r, 0)} fill={color} />
      <Circle cx={cx} cy={cy} r={r} fill={color} />
      <Circle cx={cx} cy={cy} r={r * 0.5} fill="#ffffff" />
      <Circle cx={cx} cy={cy} r={r * 0.24} fill={color} />
    </Svg>
  );
}

// A token; tokens that can move glow.
function Token({ x, y, d, color, glow, onPress, label }) {
  const pulse = useRef(new Animated.Value(0)).current;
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
    return () => loop.stop();
  }, [glow, pulse]);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={[
        styles.tokenBox,
        { left: x - d / 2, top: y - d * 1.05, width: d, height: d * 1.25 },
      ]}
    >
      {glow && (
        <Animated.View
          style={[
            styles.glow,
            {
              width: d * 1.5,
              height: d * 1.5,
              borderRadius: d,
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.25, 0.9],
              }),
              transform: [
                {
                  scale: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1.15],
                  }),
                },
              ],
            },
          ]}
        />
      )}
      <PinArt d={d} color={color} />
    </Pressable>
  );
}

const nameOf = (seats, pl) => {
  const humans = seats.filter(s => s === 'human').length;
  if (seats[pl] === 'cpu') return `${COLORS[pl].name} 🤖`;
  return humans === 1 ? 'You' : COLORS[pl].name;
};

function Match({ progress, setProgress, onMenu }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [game, setGameState] = useState(
    () => progress.ludo.game ?? newGame(progress.ludo.seats),
  );
  const [anim, setAnim] = useState(null); // { pl, t, path, i, res } while a token walks
  const [rolling, setRolling] = useState(null); // dice face shown while rolling
  const [lastRolls, setLastRolls] = useState([null, null, null, null]); // each player's last roll
  const [showSettings, setShowSettings] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const pl = game.turn;
  const isCpu = game.seats[pl] === 'cpu';
  const busy = !!anim || rolling !== null || game.winner !== null;
  // Bounces the arrow by the player whose turn it is, and their dice.
  const nudge = useRef(new Animated.Value(0)).current;
  useEffect(() => {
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
    return () => loop.stop();
  }, [nudge]);

  const setGame = g => {
    setGameState(g);
    setProgress(p => ({
      ...p,
      ludo: { ...p.ludo, game: g.winner === null ? g : null },
    }));
  };

  // Rolls with a short tumble of faces first.
  const doRoll = () => {
    if (busy || game.rolled) return;
    feedback.pour();
    let n = 0;
    setRolling(1 + Math.floor(Math.random() * 6));
    const timer = setInterval(() => {
      n++;
      setRolling(1 + Math.floor(Math.random() * 6));
      if (n >= 6) {
        clearInterval(timer);
        const v = 1 + Math.floor(Math.random() * 6);
        setRolling(null);
        setLastRolls(r => r.map((x, k) => (k === pl ? v : x)));
        const g = roll(game, v);
        setGame(g);
      }
    }, 70);
  };

  const doMove = t => {
    if (anim || !game.rolled) return;
    const res = move(game, t);
    if (!res) return;
    setAnim({ pl, t, path: res.path, i: 0, res });
  };

  // A walking token, one square at a time; then the move counts.
  useEffect(() => {
    if (!anim) return;
    if (anim.i < anim.path.length - 1) {
      const id = setTimeout(() => {
        setAnim(a => ({ ...a, i: a.i + 1 }));
        feedback.pour();
      }, 140);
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
      } else if (res.captured.length || res.home) {
        feedback.bottleDone();
      }
    }, 160);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim]);

  // The computer rolls and moves by itself; a player with only one choice
  // moves by itself too.
  useEffect(() => {
    if (busy || showSettings) return;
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
  }, [game, busy, showSettings]);

  const size = Math.min(
    width - 30,
    440,
    height - insets.top - insets.bottom - 300,
  );
  const sq = size / 15;
  const movable =
    game.rolled && !anim && !isCpu ? legalMoves(game, game.dice) : [];

  // Where every token is drawn; tokens sharing a square get smaller and spread out.
  const placed = [];
  game.tokens.forEach((row, p) => {
    if (!game.seats[p]) return;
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

  // A player's corner panel: name, tokens home and their dice. The dice of
  // the player whose turn it is can be tapped to roll.
  // A player's card at their corner: name, face, dice and tokens home.
  const panel = p => {
    const right = p === 1 || p === 2;
    if (!game.seats[p]) return <View style={styles.cardEmpty} />;
    const now = p === pl && game.winner === null;
    const canRoll = now && !busy && !game.rolled && !isCpu;
    const value = now && rolling !== null ? rolling : lastRolls[p];
    const cpu = game.seats[p] === 'cpu';
    const face = (
      <View
        key="face"
        style={[styles.avatar, { backgroundColor: COLORS[p].light }]}
      >
        <Text style={styles.avatarText}>{cpu ? '🤖' : '😀'}</Text>
      </View>
    );
    const dice = (
      <Animated.View
        key="dice"
        style={[
          styles.diceBox,
          now && { borderColor: '#ffffff' },
          now &&
            rolling !== null && {
              transform: [
                { rotate: `${(rolling * 67) % 360}deg` },
                { scale: 1.12 },
              ],
            },
          canRoll && {
            transform: [
              {
                scale: nudge.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.08],
                }),
              },
            ],
          },
        ]}
      >
        <Dice value={value} size={36} />
      </Animated.View>
    );
    return (
      <View style={[styles.cardSlot, right && styles.cardSlotRight]}>
        <Pressable
          onPress={canRoll ? doRoll : null}
          disabled={!canRoll}
          accessibilityRole="button"
          accessibilityLabel={now ? 'Roll the dice' : `${COLORS[p].name} dice`}
          style={[
            styles.card,
            {
              backgroundColor: COLORS[p].color,
              borderColor: now ? '#ffffff' : COLORS[p].light,
              opacity: now || game.winner !== null ? 1 : 0.72,
            },
          ]}
        >
          <View style={styles.cardBody}>
            {right ? [dice, face] : [face, dice]}
          </View>
        </Pressable>
        {now && (
          <AnimatedText
            style={[
              styles.turnArrow,
              {
                transform: [
                  {
                    translateX: nudge.interpolate({
                      inputRange: [0, 1],
                      outputRange: right ? [0, -6] : [0, 6],
                    }),
                  },
                ],
              },
            ]}
          >
            {right ? '▶' : '◀'}
          </AnimatedText>
        )}
      </View>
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
        <View style={shared.headerLeft}>
          <Pressable
            onPress={onMenu}
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={8}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[shared.title, { color: theme.text }]}
            >
              ‹ Board Race
            </Text>
          </Pressable>
          <Text style={[shared.sub, { color: theme.muted }]}>
            First to get 4 tokens home wins
          </Text>
        </View>
        <View style={shared.headerButtons}>
          <Button
            icon="settings"
            accessibilityLabel="Settings"
            theme={theme}
            onPress={() => setShowSettings(true)}
            small
          />
        </View>
      </View>

      {/* Each player's dice sits at their corner: red and green above the
          board, blue and yellow below. The play area is centered in the
          space under the header. */}
      <View style={styles.playArea}>
        <View style={[styles.panelRow, { width: size + 12 }]}>
          {panel(0)}
          {panel(1)}
        </View>

        <View style={styles.frame}>
          <View style={[styles.board, { width: size, height: size }]}>
            <BoardArt size={size} active={game.winner === null ? pl : null} />
            {placed.map(tk => {
              const group = groups[`${tk.x},${tk.y}`];
              const many = group && group.length > 1;
              const k = many ? group.indexOf(tk) : 0;
              const shift = many
                ? [
                    [-0.18, -0.18],
                    [0.18, -0.18],
                    [-0.18, 0.18],
                    [0.18, 0.18],
                  ][k % 4]
                : [0, 0];
              const home = tk.pos >= HOME;
              const d = sq * (home ? 0.5 : many ? 0.62 : 0.9);
              const can = tk.p === pl && movable.includes(tk.t);
              return (
                <Token
                  key={`${tk.p}-${tk.t}`}
                  x={(tk.x + shift[0]) * sq}
                  y={(tk.y + shift[1]) * sq}
                  d={d}
                  color={COLORS[tk.p].color}
                  glow={can}
                  onPress={can ? () => doMove(tk.t) : null}
                  label={`${COLORS[tk.p].name} token ${tk.t + 1}`}
                />
              );
            })}
          </View>
        </View>

        <View style={[styles.panelRow, { width: size + 12 }]}>
          {panel(3)}
          {panel(2)}
        </View>
      </View>

      {showEnd && game.winner !== null && (
        <View style={shared.overlay}>
          <Confetti
            width={width}
            height={height}
            colors={[COLORS[game.winner].color, '#ffd84d', '#ffffff']}
          />
          <View style={[shared.card, { backgroundColor: theme.button }]}>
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
                style={[shared.button, { backgroundColor: theme.bgTop }]}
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
                style={[shared.button, { backgroundColor: theme.colors[0] }]}
              >
                <Text style={[shared.buttonText, styles.darkText]}>
                  Play again
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}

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

const SEAT_KINDS = [
  ['human', 'Player'],
  ['cpu', 'Computer'],
  [null, 'Off'],
];

// The menu: who plays each color, and Start.
function Menu({ progress, setProgress, onHome, onPlay }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [showSettings, setShowSettings] = useState(false);
  const { seats, game, played, won } = progress.ludo;
  const active = seats.filter(Boolean).length;

  const setSeat = (p, kind) => {
    const next = seats.slice();
    next[p] = kind;
    setProgress(pr => ({ ...pr, ludo: { ...pr.ludo, seats: next } }));
  };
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
        <View style={shared.headerLeft}>
          <Pressable
            onPress={onHome}
            accessibilityRole="button"
            accessibilityLabel="Home"
            hitSlop={8}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[shared.title, { color: theme.text }]}
            >
              ‹ Board Race
            </Text>
          </Pressable>
          <Text style={[shared.sub, { color: theme.muted }]}>
            Roll the dice, race your tokens home
          </Text>
        </View>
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
      <ScrollView style={styles.menuScroll}>
        <HowToPlay
          gameKey="ludo"
          title="Board Race"
          rules={rules}
          progress={progress}
          setProgress={setProgress}
        />

        {game && (
          <Pressable
            onPress={onPlay}
            accessibilityRole="button"
            accessibilityLabel="Continue game"
            style={[styles.bigButton, { backgroundColor: theme.colors[0] }]}
          >
            <Text style={[styles.bigText, styles.darkText]}>Continue game</Text>
          </Pressable>
        )}

        <Text style={[styles.section, { color: theme.text }]}>Who plays?</Text>
        {COLORS.map((c, p) => (
          <View
            key={c.key}
            style={[styles.seatRow, { backgroundColor: theme.button }]}
          >
            <View
              style={[
                styles.playerDot,
                styles.seatDot,
                { backgroundColor: c.color },
              ]}
            />
            <Text style={[styles.seatName, { color: theme.text }]}>
              {c.name}
            </Text>
            <View style={styles.seatKinds}>
              {SEAT_KINDS.map(([kind, label]) => {
                const on = seats[p] === kind;
                return (
                  <Pressable
                    key={label}
                    onPress={() => setSeat(p, kind)}
                    accessibilityRole="button"
                    accessibilityLabel={`${c.name}: ${label}`}
                    accessibilityState={{ selected: on }}
                    style={[
                      styles.kind,
                      { backgroundColor: on ? c.color : 'rgba(0,0,0,0.25)' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.kindText,
                        { color: on ? '#1a1030' : theme.text },
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
        <Text
          style={[styles.note, { color: active < 2 ? '#ff8a8a' : theme.muted }]}
        >
          {active < 2
            ? 'Choose at least 2 players'
            : `${active} players · beat the computer for +${WIN_COINS} 🪙`}
        </Text>
        <View style={styles.startRow}>
          <Button
            label="Start new game"
            theme={theme}
            onPress={start}
            disabled={active < 2}
          />
        </View>
        <Text style={[styles.note, { color: theme.muted }]}>
          Games played: {played} · Won against the computer: {won}
        </Text>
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
  const [playing, setPlaying] = usePlaying();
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

const styles = StyleSheet.create({
  playerDot: { width: 12, height: 12, borderRadius: 6 },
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
  glow: { position: 'absolute', backgroundColor: '#ffffff' },
  playArea: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 12,
  },
  panelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 0,
  },
  cardSlot: { width: '48%', flexDirection: 'row', alignItems: 'center' },
  cardSlotRight: { flexDirection: 'row-reverse' },
  cardEmpty: { width: '47%' },
  card: {
    borderRadius: 14,
    borderWidth: 3,
    overflow: 'hidden',
    elevation: 4,
  },
  cardBody: {
    flexDirection: 'row',
    gap: 6,
    padding: 6,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 28 },
  diceBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#f5c542',
    backgroundColor: '#0f1838',
    alignItems: 'center',
    justifyContent: 'center',
  },
  turnArrow: {
    marginHorizontal: 6,
    fontSize: 24,
    color: '#ffb020',
    textShadowColor: '#000000',
    textShadowRadius: 3,
  },
  pinSvg: { position: 'absolute', left: 0, top: 0 },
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
  darkText: { color: '#1a1030' },
  menuScroll: { width: '100%', maxWidth: 420, marginTop: 20 },
  bigButton: {
    marginHorizontal: 20,
    marginBottom: 8,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  bigText: { fontSize: 18, fontWeight: '800' },
  section: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 12,
    marginBottom: 10,
    marginHorizontal: 20,
  },
  seatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 8,
    padding: 10,
    borderRadius: 14,
    gap: 8,
  },
  seatDot: { width: 18, height: 18, borderRadius: 9 },
  seatName: { fontSize: 16, fontWeight: '800', width: 60 },
  seatKinds: { flexDirection: 'row', gap: 6, marginLeft: 'auto' },
  kind: { paddingVertical: 7, paddingHorizontal: 10, borderRadius: 10 },
  kindText: { fontSize: 13, fontWeight: '800' },
  note: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginHorizontal: 20,
  },
  startRow: { alignItems: 'center', marginTop: 12, marginBottom: 8 },
});
