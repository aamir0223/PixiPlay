// Bubble Shooter: drag to aim, let go to shoot. Match 3 or more of a color
// to pop them; clear the board to win.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { winReward } from '../coins';
import { GameMenu, usePlaying } from '../GameMenu';
import {
  Background,
  Button,
  CoinPill,
  Confetti,
  PopStars,
  SettingsPanel,
  THEMES,
  shared,
} from '../ui';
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
const HEIGHT = SHOOTER.y + 1.3; // board height in bubble widths

function Ball({ x, y, color, u, scale = 1, style }) {
  const d = u * 0.94 * scale;
  return (
    <View
      pointerEvents="none"
      style={[
        styles.ball,
        {
          left: x * u - d / 2,
          top: y * u - d / 2,
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: color,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.shine,
          {
            width: d * 0.28,
            height: d * 0.28,
            borderRadius: d,
            left: d * 0.2,
            top: d * 0.16,
          },
        ]}
      />
    </View>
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
      <Ball x={it.x} y={it.y} color={BUBBLE_COLORS[it.color]} u={u} />
    </Animated.View>
  ));
}

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useWindowDimensions();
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
  const [result, setResult] = useState(null); // { won, stars, coins }

  const u = Math.min(
    Math.min(width - 16, 440) / COLS,
    (height - insets.top - insets.bottom - 190) / HEIGHT,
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
    if (aim === null || busy) return [];
    const path = flight(board, aim);
    const dots = [];
    let carry = 0.6;
    for (let i = 1; i < path.length && dots.length < 40; i++) {
      const a = path[i - 1];
      const b = path[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = carry; d < len; d += 0.55)
        dots.push({
          x: a.x + ((b.x - a.x) * d) / len,
          y: a.y + ((b.y - a.y) * d) / len,
        });
      carry = (carry - len) % 0.55;
      if (carry < 0) carry += 0.55;
    }
    return dots;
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
              ‹ Level {level}
            </Text>
          </Pressable>
          <Text style={[shared.sub, { color: theme.muted }]}>
            {settings.colors} colors · clear every bubble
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

      <Text style={[shared.message, { color: theme.muted }]}>
        {message || 'Drag to aim, let go to shoot'}
      </Text>

      <View
        style={[styles.board, { width: W, height: H }]}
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
        {/* The line bubbles must not reach. */}
        <View
          pointerEvents="none"
          style={[styles.loseLine, { top: (0.5 + LOSE_ROW * ROW_H - 0.5) * u }]}
        />

        {board.cells.map((row, r) =>
          row.map((v, c) =>
            v >= 0 && c < rowLen(board, r) ? (
              <Ball
                key={`${r}-${c}`}
                {...center(board, r, c)}
                color={BUBBLE_COLORS[v]}
                u={u}
              />
            ) : null,
          ),
        )}
        <Effects items={effects} u={u} />

        {aimDots.map((d, i) => (
          <View
            key={`a${i}`}
            pointerEvents="none"
            style={[
              styles.aimDot,
              {
                left: d.x * u - 3,
                top: d.y * u - 3,
                backgroundColor: BUBBLE_COLORS[board.current],
              },
            ]}
          />
        ))}

        {ballPos && (
          <Ball
            x={ballPos.x}
            y={ballPos.y}
            color={BUBBLE_COLORS[shot.color]}
            u={u}
          />
        )}
        {!shot && (
          <Ball
            x={SHOOTER.x}
            y={SHOOTER.y}
            color={BUBBLE_COLORS[board.current]}
            u={u}
            style={styles.shooter}
          />
        )}
      </View>

      <View style={[styles.bottom, { width: W }]}>
        <Pressable
          onPress={() => !busy && setBoard(b => swap(b))}
          accessibilityRole="button"
          accessibilityLabel="Swap bubbles"
          style={styles.swap}
        >
          <View
            style={[
              styles.nextBall,
              { backgroundColor: BUBBLE_COLORS[board.next] },
            ]}
          />
          <Text style={[styles.small, { color: theme.muted }]}>
            tap to swap
          </Text>
        </Pressable>
        <View
          style={styles.misses}
          accessibilityLabel={`New row in ${missesLeft} shots`}
        >
          <Text style={[styles.small, { color: theme.muted }]}>New row in</Text>
          <View style={styles.missDots}>
            {Array.from({ length: settings.missLimit }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.missDot,
                  {
                    backgroundColor:
                      i < missesLeft
                        ? theme.colors[0]
                        : 'rgba(255,255,255,0.2)',
                  },
                ]}
              />
            ))}
          </View>
        </View>
      </View>

      {result && (
        <View style={shared.overlay}>
          {result.won && (
            <Confetti width={width} height={height} colors={BUBBLE_COLORS} />
          )}
          <View style={[shared.card, { backgroundColor: theme.button }]}>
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
                style={[shared.button, { backgroundColor: theme.bgTop }]}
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
                  style={[shared.button, { backgroundColor: theme.colors[0] }]}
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
                  style={[shared.button, { backgroundColor: theme.colors[0] }]}
                >
                  <Text style={[shared.buttonText, styles.darkText]}>
                    Retry
                  </Text>
                </Pressable>
              )}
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

const styles = StyleSheet.create({
  board: {
    marginTop: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.3)',
    overflow: 'hidden',
  },
  ball: { position: 'absolute' },
  shine: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.55)' },
  fx: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  aimDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.85,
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
  shooter: { borderWidth: 3, borderColor: '#ffffff' },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 8,
  },
  swap: { alignItems: 'center', gap: 3 },
  nextBall: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  small: { fontSize: 12, fontWeight: '700' },
  misses: { alignItems: 'flex-end', gap: 4 },
  missDots: { flexDirection: 'row', gap: 4 },
  missDot: { width: 10, height: 10, borderRadius: 5 },
  gold: { color: '#ffd84d' },
  darkText: { color: '#1a1030' },
});
