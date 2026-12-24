// Snake: swipe (or tap the arrows) to steer, eat apples to grow, and don't
// hit the walls or yourself. Eat enough apples to finish the level.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  PanResponder,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from '../screen';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { winReward } from '../coins';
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
import { CoinsPlus, GameSign, Heart, MoreCoins, RoundButton } from '../GameTop';
import {
  COLS,
  LAYOUT_NAMES,
  LIVES,
  ROWS,
  levelSettings,
  makeRand,
  newWorld,
  starsFor,
  step,
  turn,
} from './logic';
import { NAVY } from '../premium';
import { skinned } from '../skin';

const rules = [
  ['👆', 'Swipe anywhere on the screen to steer: up, down, left or right.'],
  ['🍎', 'Eat apples to grow longer. Eat enough apples to finish the level.'],
  ['⚡', 'The snake gets a little faster after every apple.'],
  ['↔️', 'The edges are open: go out one side and come back in on the other!'],
  ['🧱', "Don't hit the walls or your own tail!"],
  [
    '🐞',
    "From level 8, ladybugs walk back and forth. Don't touch them with the snake's head!",
  ],
  ['❤️', 'You have 3 lives. A crash costs one, and the snake starts again.'],
  ['⭐', 'Stars = lives left at the end. No crashes = 3 ★.'],
  ['📈', 'Later levels are faster, need more apples and have walls.'],
];

const SNAKE = '#5fd33f';
const SNAKE_LIGHT = '#6fe04a';
const SWIPE = 18; // pixels a finger moves before it counts as a swipe

function Apple({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 7.5 C9 4.5 2.5 6 3.2 13 C3.8 18.5 7.5 23 10 22 C11.3 21.4 12.7 21.4 14 22 C16.5 23 20.2 18.5 20.8 13 C21.5 6 15 4.5 12 7.5 Z"
        fill="#ee2f3b"
        stroke="#ffd0d0"
        strokeWidth={0.8}
      />
      <Path
        d="M12 7.5 C12 5 12.8 3.2 14.5 2"
        stroke="#6b3f1d"
        strokeWidth={1.8}
        fill="none"
      />
      <Path
        d="M12.6 4.6 C14 1.6 17.5 1.6 18.6 3 C17 5.6 14.4 5.8 12.6 4.6 Z"
        fill="#4cc23f"
      />
      <Circle cx={7.6} cy={11.6} r={2} fill="#ffffff" opacity={0.55} />
    </Svg>
  );
}

// The thin squares drawn behind the snake.
function gridPath(cell) {
  let d = '';
  for (let x = 1; x < COLS; x++) d += `M${x * cell} 0V${ROWS * cell}`;
  for (let y = 1; y < ROWS; y++) d += `M0 ${y * cell}H${COLS * cell}`;
  return d;
}

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const settings = useMemo(() => levelSettings(level), [level]);
  const [world, setWorld] = useState(null);
  const [state, setState] = useState('ready'); // 'ready', 'running', 'paused' or 'over'
  const [showSettings, setShowSettings] = useState(false);
  const [showCoins, setShowCoins] = useState(false);
  const [result, setResult] = useState(null); // { won, stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const worldRef = useRef(null);
  const randRef = useRef(null);

  const reset = () => {
    randRef.current = makeRand(level);
    const w = newWorld(level, randRef.current);
    worldRef.current = w;
    setWorld(w);
    setResult(null);
    setState('ready');
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(reset, []);

  const finish = w => {
    setState('over');
    const won = w.over === 'won';
    const stars = won ? starsFor(w.lives) : 0;
    const coins = won
      ? winReward(false, progress.snake.levels.stars[level] || 0, stars)
      : 0;
    setResult({ won, stars, coins });
    if (won) {
      setProgress(p => {
        const lv = p.snake.levels;
        const levels = {
          stars: {
            ...lv.stars,
            [level]: Math.max(lv.stars[level] || 0, stars),
          },
          unlocked: Math.max(lv.unlocked, level + 1),
        };
        return { ...p, coins: p.coins + coins, snake: { ...p.snake, levels } };
      });
      feedback.win();
    } else feedback.wrong();
  };

  // The game loop while running.
  useEffect(() => {
    if (state !== 'running') return;
    let frame;
    let last = null;
    const tick = now => {
      const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      const res = step(worldRef.current, dt, randRef.current);
      if (res.world !== worldRef.current) {
        worldRef.current = res.world;
        setWorld(res.world);
      }
      for (const e of res.events) {
        if (e === 'eat') feedback.pour();
        if (e === 'crash') feedback.wrong();
      }
      if (res.world.over) finish(res.world);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Pause when the app goes to the background or Settings open.
  useEffect(() => {
    if (asking) setState(now => (now === 'running' ? 'paused' : now));
  }, [asking]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s !== 'active') setState(now => (now === 'running' ? 'paused' : now));
    });
    return () => sub.remove();
  }, []);
  const openSettings = () => {
    setState(now => (now === 'running' ? 'paused' : now));
    setShowSettings(true);
  };
  const openCoins = () => {
    setState(now => (now === 'running' ? 'paused' : now));
    setShowCoins(true);
  };
  const start = () =>
    setState(now => (now === 'ready' || now === 'paused' ? 'running' : now));

  const steer = dir => {
    if (!worldRef.current || worldRef.current.over) return;
    worldRef.current = turn(worldRef.current, dir);
    setState(now => (now === 'ready' || now === 'paused' ? 'running' : now));
  };

  // Swipes on the board: every SWIPE pixels in one direction is a turn.
  // Swipes count anywhere on the screen, but not while a card is open.
  const latest = useRef(steer);
  latest.current = steer;
  const swipeOn = useRef(true);
  swipeOn.current = !result && !showSettings && !showCoins && !asking;
  const from = useRef({ x: 0, y: 0 });
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => swipeOn.current,
        onMoveShouldSetPanResponder: () => swipeOn.current,
        onPanResponderGrant: () => {
          from.current = { x: 0, y: 0 };
        },
        onPanResponderMove: (_, g) => {
          const dx = g.dx - from.current.x;
          const dy = g.dy - from.current.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
          latest.current(
            Math.abs(dx) > Math.abs(dy)
              ? dx > 0
                ? 'right'
                : 'left'
              : dy > 0
              ? 'down'
              : 'up',
          );
          from.current = { x: g.dx, y: g.dy };
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  const cell = Math.floor(
    Math.min(
      (width - 24) / COLS,
      (height - insets.top - insets.bottom - 236) / ROWS,
    ),
  );
  const blink = world?.crash && Math.floor((world.wait ?? 0) * 6) % 2 === 0;

  return (
    <View
      {...pan.panHandlers}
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

      <View style={styles.top}>
        <RoundButton back icon="back" label="Back" onPress={ask} />
        <GameSign
          title={`Level ${level}`}
          sub={`${LAYOUT_NAMES[settings.layout]}${
            settings.bugs ? `  ·  🐞 ×${settings.bugs}` : ''
          }`}
        />
        <CoinsPlus coins={progress.coins} onPlus={openCoins} />
        <RoundButton icon="settings" label="Settings" onPress={openSettings} />
      </View>

      <View style={styles.hud}>
        <View
          style={[styles.pill, styles.hearts]}
          accessibilityLabel={`Lives ${world?.lives ?? LIVES}`}
        >
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart key={i} full={i < (world?.lives ?? LIVES)} />
          ))}
        </View>
        <View style={[styles.pill, styles.hearts]}>
          <Apple size={26} />
          <Text style={styles.hudText}>
            {world?.eaten ?? 0} / {settings.goal}
          </Text>
        </View>
      </View>

      <View
        accessible
        accessibilityLabel="Board"
        accessibilityActions={[
          { name: 'up' },
          { name: 'down' },
          { name: 'left' },
          { name: 'right' },
        ]}
        onAccessibilityAction={e => steer(e.nativeEvent.actionName)}
        style={[
          styles.board,
          { width: cell * COLS + 6, height: cell * ROWS + 6 },
        ]}
      >
        <Svg width={cell * COLS} height={cell * ROWS} style={styles.grid}>
          <Path
            d={gridPath(cell)}
            stroke="rgba(140,200,255,0.18)"
            strokeWidth={1}
          />
        </Svg>
        {world && (
          <>
            {[...world.walls].map(k => (
              <View
                key={`w${k}`}
                style={[
                  styles.wall,
                  {
                    left: (k % COLS) * cell,
                    top: Math.floor(k / COLS) * cell,
                    width: cell,
                    height: cell,
                  },
                ]}
              />
            ))}
            {world.food && (
              <View
                style={[
                  styles.food,
                  {
                    left: world.food.x * cell,
                    top: world.food.y * cell,
                    width: cell,
                    height: cell,
                    borderRadius: cell / 2,
                  },
                ]}
              >
                <Apple size={cell * 1.15} />
              </View>
            )}
            {world.bugs.map((b, i) => (
              <Text
                key={`b${i}`}
                accessibilityLabel="Ladybug"
                style={[
                  styles.apple,
                  {
                    left: b.x * cell,
                    top: b.y * cell,
                    width: cell,
                    height: cell,
                    fontSize: cell * 0.8,
                    lineHeight: cell,
                  },
                ]}
              >
                🐞
              </Text>
            ))}
            {world.snake.map((s, i) => (
              <View
                key={`s${i}`}
                style={[
                  styles.seg,
                  {
                    left: s.x * cell + 1,
                    top: s.y * cell + 1,
                    width: cell - 2,
                    height: cell - 2,
                    borderRadius: cell / 4,
                    backgroundColor: i % 2 ? SNAKE : SNAKE_LIGHT,
                    opacity: blink ? 0.3 : 1,
                  },
                ]}
              >
                {i === 0 && (
                  <Svg width={cell - 4} height={cell - 4} viewBox="0 0 24 24">
                    <Circle cx={7} cy={9} r={4.6} fill="#ffffff" />
                    <Circle cx={17} cy={9} r={4.6} fill="#ffffff" />
                    <Circle cx={7.6} cy={9.6} r={2.8} fill="#10240f" />
                    <Circle cx={16.4} cy={9.6} r={2.8} fill="#10240f" />
                    <Path d="M7.5 16 Q12 22.5 16.5 16 Z" fill="#8a1f2b" />
                  </Svg>
                )}
              </View>
            ))}
            {world.crash && (
              <Text
                style={[
                  styles.boom,
                  {
                    left: world.crash.x * cell - cell,
                    top: world.crash.y * cell - cell,
                    fontSize: cell * 1.8,
                  },
                ]}
              >
                💥
              </Text>
            )}
          </>
        )}

        {(state === 'ready' || state === 'paused') &&
          !showSettings &&
          !showCoins &&
          !asking && (
            <Pressable
              onPress={start}
              accessibilityRole="button"
              accessibilityLabel="Start"
              style={styles.startCover}
            >
              <View style={[styles.pill, styles.startCard]}>
                <Text style={[styles.startTitle, { color: theme.text }]}>
                  {state === 'paused' ? 'Paused' : `Level ${level}`}
                </Text>
                <Text style={[styles.startText, { color: theme.text }]}>
                  Eat {settings.goal} apples 🍎
                </Text>
                {settings.bugs > 0 && (
                  <Text style={[styles.startText, { color: theme.text }]}>
                    Watch out for the ladybugs 🐞
                  </Text>
                )}
                <Text style={[styles.startText, { color: theme.muted }]}>
                  {LAYOUT_NAMES[settings.layout]}
                </Text>
                <Text style={[styles.startText, { color: theme.muted }]}>
                  Swipe anywhere to steer 👆
                </Text>
                <Text style={[styles.startGo, { color: NAVY.gold }]}>
                  Tap to {state === 'paused' ? 'go on' : 'start'}
                </Text>
              </View>
            </Pressable>
          )}
      </View>

      <View style={[styles.pill, styles.hint]}>
        <Text style={styles.hintHand}>👆</Text>
        <Text style={styles.hudText}>
          Swipe anywhere to <Text style={styles.gold}>steer!</Text>
        </Text>
      </View>

      {result && (
        <Popup>
          {result.won && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              {result.won ? 'Level done!' : 'Out of lives!'}
            </Text>
            {result.won ? (
              <PopStars count={result.stars} size={44} />
            ) : (
              <Text style={[shared.winText, { color: theme.muted }]}>
                You ate {world.eaten} of {settings.goal} apples
              </Text>
            )}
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
                  onPress={reset}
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

      {showCoins && (
        <MoreCoins
          theme={theme}
          setProgress={setProgress}
          onClose={() => setShowCoins(false)}
        />
      )}

      {asking && <QuitPopup theme={theme} onQuit={onMenu} onResume={resume} />}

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

// Snake: the levels screen, or a level being played.
export default function Snake({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="snake"
        title="Snake"
        subtitle="Eat apples, grow long, don't crash"
        rules={rules}
        levels={progress.snake.levels}
        current={progress.snake.levels.unlocked}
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
      alignSelf: 'stretch',
      paddingHorizontal: 12,
      marginTop: 6,
    },
    pill: {
      borderRadius: 22,
      backgroundColor: 'rgba(8,45,110,0.92)',
      borderWidth: 2,
      borderColor: '#4f9fe8',
    },
    hud: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
      maxWidth: 420,
      paddingHorizontal: 14,
      marginTop: 10,
    },
    hearts: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 14,
      paddingVertical: 5,
    },
    hudText: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
    board: {
      marginTop: 10,
      borderWidth: 3,
      borderColor: '#7fd8ff',
      borderRadius: 14,
      backgroundColor: 'rgba(6,45,105,0.82)',
      overflow: 'hidden',
      elevation: 6,
    },
    grid: { position: 'absolute', left: 0, top: 0 },
    food: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,230,120,0.35)',
    },
    wall: {
      position: 'absolute',
      backgroundColor: '#8b6b4a',
      borderWidth: 1,
      borderColor: '#5e4630',
    },
    apple: { position: 'absolute', textAlign: 'center' },
    seg: {
      position: 'absolute',
      borderWidth: 1.5,
      borderColor: '#b9ff9a',
      borderBottomColor: '#2f9a26',
      alignItems: 'center',
      justifyContent: 'center',
    },
    boom: { position: 'absolute' },
    startCover: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    startCard: {
      padding: 20,
      alignItems: 'center',
      gap: 6,
      minWidth: 240,
    },
    startTitle: { fontSize: 26, fontWeight: '800' },
    startText: { fontSize: 16 },
    startGo: { fontSize: 20, fontWeight: '900', marginTop: 8 },
    hint: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 'auto',
      marginBottom: 14,
      paddingHorizontal: 20,
      paddingVertical: 8,
    },
    hintHand: { fontSize: 22 },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);
