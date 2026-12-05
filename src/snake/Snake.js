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

const rules = [
  ['👆', 'Swipe anywhere on the screen to steer: up, down, left or right.'],
  ['🍎', 'Eat apples to grow longer. Eat enough apples to finish the level.'],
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

const SNAKE = '#5fd36b';
const SNAKE_DARK = '#3fae4c';
const SWIPE = 18; // pixels a finger moves before it counts as a swipe

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const settings = useMemo(() => levelSettings(level), [level]);
  const [world, setWorld] = useState(null);
  const [state, setState] = useState('ready'); // 'ready', 'running', 'paused' or 'over'
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { won, stars, coins }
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
    const sub = AppState.addEventListener('change', s => {
      if (s !== 'active') setState(now => (now === 'running' ? 'paused' : now));
    });
    return () => sub.remove();
  }, []);
  const openSettings = () => {
    setState(now => (now === 'running' ? 'paused' : now));
    setShowSettings(true);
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
  swipeOn.current = !result && !showSettings;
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
      (height - insets.top - insets.bottom - 200) / ROWS,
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
            {LAYOUT_NAMES[settings.layout]}
            {settings.bugs ? `  ·  🐞 ×${settings.bugs}` : ''}
          </Text>
        </View>
        <View style={shared.headerButtons}>
          <CoinPill coins={progress.coins} theme={theme} />
          <Button
            icon="settings"
            accessibilityLabel="Settings"
            theme={theme}
            onPress={openSettings}
            small
          />
        </View>
      </View>

      <View style={styles.hud}>
        <Text
          style={styles.hudText}
          accessibilityLabel={`Lives ${world?.lives ?? LIVES}`}
        >
          {'❤️'.repeat(world?.lives ?? LIVES)}
          {'🖤'.repeat(LIVES - (world?.lives ?? LIVES))}
        </Text>
        <Text style={[styles.hudText, { color: theme.text }]}>
          🍎 {world?.eaten ?? 0} / {settings.goal}
        </Text>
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
          { width: cell * COLS + 4, height: cell * ROWS + 4 },
        ]}
      >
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
              <Text
                style={[
                  styles.apple,
                  {
                    left: world.food.x * cell,
                    top: world.food.y * cell,
                    width: cell,
                    height: cell,
                    fontSize: cell * 0.8,
                    lineHeight: cell,
                  },
                ]}
              >
                🍎
              </Text>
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
                    borderRadius: i === 0 ? cell / 2.4 : cell / 4,
                    backgroundColor:
                      i === 0 ? SNAKE_DARK : i % 2 ? SNAKE : '#52c45e',
                    opacity: blink ? 0.3 : 1,
                  },
                ]}
              >
                {i === 0 && (
                  <View
                    style={[
                      styles.eyes,
                      (world.dir === 'up' || world.dir === 'down') &&
                        styles.eyesRow,
                    ]}
                  >
                    <View
                      style={[
                        styles.eye,
                        { width: cell * 0.22, height: cell * 0.22 },
                      ]}
                    />
                    <View
                      style={[
                        styles.eye,
                        { width: cell * 0.22, height: cell * 0.22 },
                      ]}
                    />
                  </View>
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

        {(state === 'ready' || state === 'paused') && !showSettings && (
          <Pressable
            onPress={start}
            accessibilityRole="button"
            accessibilityLabel="Start"
            style={styles.startCover}
          >
            <View style={[styles.startCard, { backgroundColor: theme.button }]}>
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
              <Text style={[styles.startGo, { color: theme.colors[0] }]}>
                Tap to {state === 'paused' ? 'go on' : 'start'}
              </Text>
            </View>
          </Pressable>
        )}
      </View>

      <Text style={[styles.hint, { color: theme.muted }]}>
        👆 Swipe anywhere to steer
      </Text>

      {result && (
        <View style={shared.overlay}>
          {result.won && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[shared.card, { backgroundColor: theme.button }]}>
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
                  onPress={reset}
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

const styles = StyleSheet.create({
  hud: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 420,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  hudText: { fontSize: 18, fontWeight: '800' },
  board: {
    marginTop: 10,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
    borderStyle: 'dashed', // the edges are open
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.35)',
    overflow: 'hidden',
  },
  wall: {
    position: 'absolute',
    backgroundColor: '#8b6b4a',
    borderWidth: 1,
    borderColor: '#5e4630',
  },
  apple: { position: 'absolute', textAlign: 'center' },
  seg: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  eyes: { gap: 3 },
  eyesRow: { flexDirection: 'row' },
  eye: {
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#1a1030',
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
    padding: 22,
    borderRadius: 20,
    alignItems: 'center',
    gap: 6,
    minWidth: 240,
  },
  startTitle: { fontSize: 26, fontWeight: '800' },
  startText: { fontSize: 16 },
  startGo: { fontSize: 20, fontWeight: '900', marginTop: 8 },
  hint: {
    marginTop: 'auto',
    marginBottom: 14,
    fontSize: 14,
    fontWeight: '700',
  },
  gold: { color: '#ffd84d' },
  darkText: { color: '#1a1030' },
});
