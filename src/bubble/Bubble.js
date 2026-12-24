// Bubble Shooter: drag to aim, let go to shoot. Match 3 or more of a color
// to pop them; clear the board to win.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from '../screen';
import { Text } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { winReward } from '../coins';
import { FreeCoinsButton } from '../ads';
import { GameMenu, usePlaying, useQuitAsk } from '../GameMenu';
import {
  Background,
  Confetti,
  PopStars,
  THEMES,
  shared,
  Popup,
  QuitPopup,
} from '../ui';
import { SettingsPanel } from '../SettingsPage';
import { Icon } from '../icons';
import {
  BUBBLE_COLORS,
  COLS,
  LOSE_ROW,
  ROW_H,
  SHOOTER,
  center,
  clampAngle,
  flight,
  levelSettings,
  makeRand,
  newBoard,
  rowLen,
  shoot,
  starsFor,
  swap,
} from './logic';
import { skinned } from '../skin';

const rules = [
  ['👆', 'Put your finger on the board and drag to aim. Let go to shoot!'],
  ['🎯', 'Hit bubbles of the same color: 3 or more together pop.'],
  ['💧', 'Bubbles that are no longer hanging from the top fall down too.'],
  ['🧱', 'Bounce shots off the side walls to reach hard places.'],
  [
    '🔁',
    'Tap the small bubble at the bottom to swap it with the one you shoot.',
  ],
  [
    '⬇️',
    'Too many shots that pop nothing and a new row comes down. Bubbles reaching the line = game over.',
  ],
  ['⭐', 'Clear all bubbles to win. No new rows = 3 ★.'],
];

const SPEED = 24; // bubble widths per second
const HEIGHT = SHOOTER.y + 2.7; // board height in bubble widths, with the cannon

// Art cut from the design picture, and one glossy bubble for each color.
const BALLS = [
  require('../art/bubble/ball0.png'),
  require('../art/bubble/ball1.png'),
  require('../art/bubble/ball2.png'),
  require('../art/bubble/ball3.png'),
  require('../art/bubble/ball4.png'),
  require('../art/bubble/ball5.png'),
];
const SIGN = require('../art/bubble/sign.png');
const BOY = require('../art/bubble/boy.png');
const CANNON = require('../art/bubble/cannon.png');

function Ball({ x, y, color, u, scale = 1 }) {
  const d = u * 0.98 * scale;
  return (
    <Image
      source={BALLS[color]}
      fadeDuration={0}
      style={[
        styles.ball,
        { left: x * u - d / 2, top: y * u - d / 2, width: d, height: d },
      ]}
    />
  );
}

// Popped bubbles grow and fade; falling ones drop and fade.
function Effects({ items, u }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    t.setValue(0);
    Animated.timing(t, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();
  }, [items, t]);
  return items.map((it, i) => (
    <Animated.View
      key={i}
      pointerEvents="none"
      style={[
        styles.fx,
        {
          opacity: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: it.drop
            ? [
                {
                  translateY: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, u * 4],
                  }),
                },
              ]
            : [
                {
                  scale: t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.6],
                  }),
                },
              ],
        },
      ]}
    >
      <Ball x={it.x} y={it.y} color={it.color} u={u} />
    </Animated.View>
  ));
}

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const settings = useMemo(() => levelSettings(level), [level]);
  const randRef = useRef(null);
  const [board, setBoard] = useState(() => {
    randRef.current = makeRand(level);
    return newBoard(level, randRef.current);
  });
  const [aim, setAim] = useState(null); // angle while the finger is down
  const [shot, setShot] = useState(null); // { path, color, res, start } while a bubble flies
  const [ballPos, setBallPos] = useState(null);
  const [effects, setEffects] = useState([]);
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showCoins, setShowCoins] = useState(false);
  const [result, setResult] = useState(null); // { won, stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!board.over, onMenu);

  const u = Math.min(
    Math.min(width - 16, 440) / COLS,
    (height - insets.top - insets.bottom - 130) / HEIGHT,
  );

  const finish = b => {
    const won = b.over === 'won';
    const stars = won ? starsFor(b.rowsAdded) : 0;
    const coins = won
      ? winReward(false, progress.bubble.levels.stars[level] || 0, stars)
      : 0;
    setResult({ won, stars, coins });
    if (won) {
      setProgress(p => {
        const lv = p.bubble.levels;
        const levels = {
          stars: {
            ...lv.stars,
            [level]: Math.max(lv.stars[level] || 0, stars),
          },
          unlocked: Math.max(lv.unlocked, level + 1),
        };
        return {
          ...p,
          coins: p.coins + coins,
          bubble: { ...p.bubble, levels },
        };
      });
      feedback.win();
    } else feedback.wrong();
  };

  // When the bubble lands: pops, falls, maybe a new row, maybe the end.
  const land = res => {
    const fx = [
      ...res.popped.map(([r, c, color]) => ({ ...center(board, r, c), color })),
      ...res.dropped.map(([r, c, color]) => ({
        ...center(board, r, c),
        color,
        drop: true,
      })),
    ];
    setEffects(fx);
    setBoard(res.board);
    setShot(null);
    setBallPos(null);
    if (res.popped.length) {
      feedback.bottleDone();
      setMessage(
        res.dropped.length ? `Pop! +${res.dropped.length} fell 💧` : 'Pop!',
      );
    } else if (res.newRow) {
      feedback.wrong();
      setMessage('A new row came down!');
    } else {
      feedback.pour();
      setMessage('');
    }
    if (res.board.over) setTimeout(() => finish(res.board), 500);
  };

  // The flying bubble, moved along its path each frame.
  useEffect(() => {
    if (!shot) return;
    const lengths = [0];
    for (let i = 1; i < shot.path.length; i++) {
      const a = shot.path[i - 1];
      const b = shot.path[i];
      lengths.push(lengths[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
    }
    const total = lengths[lengths.length - 1];
    let frame;
    const start = Date.now();
    const tick = () => {
      const dist = ((Date.now() - start) / 1000) * SPEED;
      if (dist >= total) {
        land(shot.res);
        return;
      }
      let i = 1;
      while (lengths[i] < dist) i++;
      const a = shot.path[i - 1];
      const b = shot.path[i];
      const f = (dist - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
      setBallPos({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shot]);

  const busy = !!shot || !!board.over;
  const angleAt = (px, py) =>
    clampAngle(Math.atan2(SHOOTER.y * u - py, px - SHOOTER.x * u));
  const fire = angle => {
    if (busy) return;
    const res = shoot(board, angle, randRef.current);
    if (!res) return;
    setShot({ path: res.path, color: board.current, res });
  };

  // The aiming line: dots along the path the bubble would take.
  const aimDots = useMemo(() => {
    if (aim === null || busy) return { dots: [], end: null };
    const path = flight(board, aim);
    const dots = [];
    let carry = 0.6;
    for (let i = 1; i < path.length && dots.length < 40; i++) {
      const a = path[i - 1];
      const b = path[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = carry; d < len; d += 0.7)
        dots.push({
          x: a.x + ((b.x - a.x) * d) / len,
          y: a.y + ((b.y - a.y) * d) / len,
        });
      carry = (carry - len) % 0.7;
      if (carry < 0) carry += 0.7;
    }
    return { dots, end: path[path.length - 1] };
  }, [aim, board, busy]);

  const restart = () => {
    randRef.current = makeRand(level);
    setBoard(newBoard(level, randRef.current));
    setResult(null);
    setEffects([]);
    setMessage('');
  };

  const W = COLS * u;
  const H = HEIGHT * u;
  const missesLeft = settings.missLimit - board.misses;
  // The lowest row that has a bubble, to know when to show the danger line.
  const lowest = board.cells.reduce(
    (low, row, r) => (row.some(v => v >= 0) ? r : low),
    0,
  );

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

      <View style={[styles.top, { width: W }]}>
        <Pressable
          onPress={ask}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={styles.round}
        >
          <Icon name="back" size={22} color="#ffffff" />
        </Pressable>
        <View style={styles.sign}>
          <Image source={SIGN} style={styles.signArt} />
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.signText}>
            Level {level}
          </Text>
        </View>
        <View style={styles.coins}>
          <View
            style={styles.coinCount}
            accessibilityLabel={`${progress.coins} coins`}
          >
            <Icon name="coin" size={22} />
            <Text style={styles.coinText}>{progress.coins}</Text>
          </View>
          <Pressable
            onPress={() => setShowCoins(true)}
            accessibilityRole="button"
            accessibilityLabel="Get more coins"
            hitSlop={8}
            style={styles.plus}
          >
            <Text style={styles.plusText}>+</Text>
          </Pressable>
        </View>
        <Pressable
          onPress={() => setShowSettings(true)}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          hitSlop={8}
          style={styles.round}
        >
          <Icon name="settings" size={22} color="#ffd23f" />
        </Pressable>
      </View>

      <View style={styles.goal}>
        <Text numberOfLines={1} style={styles.goalText}>
          {message || '🎯 Clear all bubbles with '}
          {!message && (
            <Text style={styles.goalGold}>{settings.colors} colors!</Text>
          )}
        </Text>
      </View>

      <View style={{ width: W, height: H }}>
        {/* one size for the whole game, down to the danger line */}
        <View
          pointerEvents="none"
          style={[styles.panel, { height: (0.25 + LOSE_ROW * ROW_H) * u }]}
        />
        <Image
          source={BOY}
          style={[
            styles.boy,
            { width: W * 0.3, height: (W * 0.3 * 354) / 318 },
          ]}
        />

        <View
          style={styles.field}
          onStartShouldSetResponder={() => !busy}
          onMoveShouldSetResponder={() => !busy}
          onResponderGrant={e =>
            setAim(angleAt(e.nativeEvent.locationX, e.nativeEvent.locationY))
          }
          onResponderMove={e =>
            setAim(angleAt(e.nativeEvent.locationX, e.nativeEvent.locationY))
          }
          onResponderRelease={() => {
            if (aim !== null) fire(aim);
            setAim(null);
          }}
          onResponderTerminationRequest={() => false}
          accessible
          accessibilityLabel="Bubbles"
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={() => fire(Math.PI / 2)}
        >
          {/* nothing inside takes the touch, so it is measured from the field */}
          <View pointerEvents="none" style={styles.field}>
            {/* The line bubbles must not reach, shown once they get close. */}
            {lowest >= LOSE_ROW - 4 && (
              <View
                style={[
                  styles.loseLine,
                  { top: (0.5 + LOSE_ROW * ROW_H - 0.5) * u },
                ]}
              />
            )}

            {board.cells.map((row, r) =>
              row.map((v, c) =>
                v >= 0 && c < rowLen(board, r) ? (
                  <Ball
                    key={`${r}-${c}`}
                    {...center(board, r, c)}
                    color={v}
                    u={u}
                  />
                ) : null,
              ),
            )}
            <Effects items={effects} u={u} />

            {aimDots.dots.map((d, i) => (
              <View
                key={`a${i}`}
                style={[
                  styles.aimDot,
                  {
                    left: d.x * u - 6,
                    top: d.y * u - 6,
                    backgroundColor: BUBBLE_COLORS[board.current],
                  },
                ]}
              />
            ))}
            {aimDots.end && (
              <View
                style={[
                  styles.target,
                  {
                    left: (aimDots.end.x - 0.45) * u,
                    top: (aimDots.end.y - 0.45) * u,
                    width: u * 0.9,
                    height: u * 0.9,
                    borderRadius: u,
                  },
                ]}
              />
            )}

            <Image
              source={CANNON}
              style={[
                styles.cannon,
                {
                  left: (SHOOTER.x - 1.45) * u,
                  top: (SHOOTER.y + 0.34) * u,
                  width: 2.9 * u,
                  height: (2.9 * u * 254) / 282,
                },
              ]}
            />
            {ballPos && (
              <Ball x={ballPos.x} y={ballPos.y} color={shot.color} u={u} />
            )}
            {!shot && (
              <Ball
                x={SHOOTER.x}
                y={SHOOTER.y}
                color={board.current}
                u={u}
                scale={1.2}
              />
            )}
          </View>
        </View>

        <Pressable
          onPress={() => !busy && setBoard(b => swap(b))}
          accessibilityRole="button"
          accessibilityLabel="Swap bubbles"
          style={[styles.pill, styles.swap]}
        >
          <View style={styles.swapRow}>
            <Image source={BALLS[board.current]} style={styles.swapBall} />
            <Text style={styles.swapArrows}>⇄</Text>
            <Image source={BALLS[board.next]} style={styles.swapBall} />
          </View>
          <Text style={styles.pillText}>Tap to Swap</Text>
        </Pressable>
        <View
          style={[styles.pill, styles.misses]}
          accessibilityLabel={`New row in ${missesLeft} shots`}
        >
          <Text style={styles.pillText}>Next Row In</Text>
          <View style={styles.missDots}>
            {Array.from({ length: settings.missLimit }, (_, i) => (
              <View
                key={i}
                style={[styles.missDot, i < missesLeft && styles.missLeft]}
              />
            ))}
          </View>
        </View>
      </View>

      {asking && <QuitPopup theme={theme} onQuit={onMenu} onResume={resume} />}

      {showCoins && (
        <Popup>
          <View style={shared.card}>
            <Text style={[shared.winTitle, styles.gold]}>More coins</Text>
            <Text style={[shared.winText, { color: theme.text }]}>
              Win levels to earn coins, or watch a short video.
            </Text>
            <FreeCoinsButton setProgress={setProgress} theme={theme} />
            <View style={shared.winButtons}>
              <Pressable
                onPress={() => setShowCoins(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={[shared.button, shared.popSecondary]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  Close
                </Text>
              </Pressable>
            </View>
          </View>
        </Popup>
      )}

      {result && (
        <Popup>
          {result.won && (
            <Confetti width={width} height={height} colors={BUBBLE_COLORS} />
          )}
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              {result.won ? 'All clear!' : 'Too low!'}
            </Text>
            {result.won ? (
              <PopStars count={result.stars} size={44} />
            ) : (
              <Text style={[shared.winText, { color: theme.muted }]}>
                The bubbles reached the line
              </Text>
            )}
            <Text style={[shared.winText, { color: theme.text }]}>
              {board.shots} shots
              {board.rowsAdded
                ? `  ·  ${board.rowsAdded} new row${
                    board.rowsAdded > 1 ? 's' : ''
                  }`
                : ''}
            </Text>
            {result.coins > 0 && (
              <Text style={[shared.coinsWon, styles.gold]}>
                +{result.coins} 🪙
              </Text>
            )}
            <View style={shared.winButtons}>
              <Pressable
                onPress={onMenu}
                accessibilityRole="button"
                accessibilityLabel="Levels"
                style={[shared.button, shared.popSecondary]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  Levels
                </Text>
              </Pressable>
              {result.won ? (
                <Pressable
                  onPress={() => onPlayLevel(level + 1)}
                  accessibilityRole="button"
                  accessibilityLabel="Next level"
                  style={[shared.button, shared.popPrimary]}
                >
                  <Text style={[shared.buttonText, styles.darkText]}>
                    Next level
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={restart}
                  accessibilityRole="button"
                  accessibilityLabel="Retry"
                  style={[shared.button, shared.popPrimary]}
                >
                  <Text style={[shared.buttonText, styles.darkText]}>
                    Retry
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </Popup>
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

// Bubble Shooter: the levels screen, or a level being played.
export default function Bubble({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="bubble"
        title="Bubble Shooter"
        subtitle="Aim, shoot and pop 3 of a color"
        rules={rules}
        levels={progress.bubble.levels}
        current={progress.bubble.levels.unlocked}
        progress={progress}
        setProgress={setProgress}
        onHome={onHome}
        onPlay={setPlaying}
      />
    );
  }
  return (
    <Round
      key={playing}
      level={playing}
      progress={progress}
      setProgress={setProgress}
      onMenu={() => setPlaying(null)}
      onPlayLevel={setPlaying}
    />
  );
}

const styles = skinned(
  StyleSheet.create({
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 6,
    },
    round: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#1257c4',
      borderWidth: 3,
      borderColor: '#bfe3ff',
      elevation: 4,
    },
    sign: {
      width: 134,
      height: 44,
      justifyContent: 'center',
      alignItems: 'center',
    },
    signArt: { position: 'absolute', width: 134, height: 44 },
    signText: {
      width: 92,
      textAlign: 'center',
      color: '#ffffff',
      fontSize: 22,
      fontWeight: '900',
      textShadowColor: '#0b2a6b',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 4,
    },
    coins: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 4,
      paddingLeft: 8,
      paddingRight: 4,
      borderRadius: 22,
      backgroundColor: '#0b3170',
      borderWidth: 2,
      borderColor: '#e8b83a',
    },
    coinCount: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    coinText: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
    plus: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#2fbf3f',
      borderWidth: 2,
      borderColor: '#d8ffd0',
    },
    plusText: {
      color: '#ffffff',
      fontSize: 20,
      lineHeight: 22,
      fontWeight: '900',
    },
    goal: {
      marginVertical: 8,
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: 'rgba(8,45,110,0.85)',
      borderWidth: 2,
      borderColor: '#4f9fe8',
    },
    goalText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
    goalGold: { color: '#ffd23f' },
    panel: {
      position: 'absolute',
      left: -4,
      right: -4,
      top: -4,
      borderRadius: 18,
      backgroundColor: 'rgba(6,50,120,0.55)',
      borderWidth: 2,
      borderColor: 'rgba(150,210,255,0.7)',
    },
    field: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    boy: { position: 'absolute', left: -4, bottom: 68 },
    cannon: { position: 'absolute' },
    ball: { position: 'absolute' },
    fx: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    aimDot: {
      position: 'absolute',
      width: 12,
      height: 12,
      borderRadius: 6,
      borderWidth: 2.5,
      borderColor: '#ffffff',
    },
    target: {
      position: 'absolute',
      borderWidth: 3,
      borderStyle: 'dotted',
      borderColor: '#ffffff',
    },
    loseLine: {
      position: 'absolute',
      left: 0,
      right: 0,
      height: 0,
      borderTopWidth: 2,
      borderStyle: 'dashed',
      borderColor: 'rgba(255,120,120,0.7)',
    },
    pill: {
      position: 'absolute',
      bottom: 4,
      alignItems: 'center',
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 22,
      backgroundColor: 'rgba(8,45,110,0.9)',
      borderWidth: 2,
      borderColor: '#bfe3ff',
      elevation: 4,
    },
    swap: { left: 0, gap: 2 },
    swapRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    swapBall: { width: 32, height: 32 },
    swapArrows: { color: '#ffffff', fontSize: 20, fontWeight: '900' },
    pillText: { color: '#ffffff', fontSize: 12.5, fontWeight: '900' },
    misses: { right: 0, gap: 8, paddingVertical: 10 },
    missDots: { flexDirection: 'row', gap: 4 },
    missDot: {
      width: 11,
      height: 11,
      borderRadius: 6,
      backgroundColor: 'rgba(255,255,255,0.25)',
    },
    missLeft: { backgroundColor: '#ffd23f' },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);
