// Space Dodge: drag to move the ship, dodge the falling rocks until the timer
// ends, grab crystals for coins. Three shields; stars = shields left.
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
  CRYSTAL_R,
  SHIELDS,
  SHIP_R,
  levelSettings,
  makeRand,
  moveShip,
  newWorld,
  starsFor,
  step,
} from './logic';

const rules = [
  ['🚀', 'Drag your finger left and right to move the spaceship.'],
  ['🪨', 'Dodge the rocks falling from space!'],
  [
    '❤️',
    'You have 3 shields. A rock hit breaks one. Lose all 3 and you crash.',
  ],
  ['⏱️', 'Survive until the timer runs out to finish the level.'],
  ['💎', 'Grab crystals: each one is +1 coin.'],
  ['⭐', 'Stars = shields left at the end. No hits = 3 ★.'],
  [
    '📈',
    'Later levels are longer, with more and faster rocks. Some rocks move sideways!',
  ],
];

// A rock: a round grey stone with two craters.
function Rock({ rock, w }) {
  const d = rock.r * 2 * w;
  return (
    <View
      style={[
        styles.rock,
        {
          left: (rock.x - rock.r) * w,
          top: (rock.y - rock.r) * w,
          width: d,
          height: d,
          borderRadius: d / 2,
        },
      ]}
    >
      <View
        style={[
          styles.crater,
          {
            width: d * 0.28,
            height: d * 0.28,
            borderRadius: d,
            left: d * 0.18,
            top: d * 0.22,
          },
        ]}
      />
      <View
        style={[
          styles.crater,
          {
            width: d * 0.18,
            height: d * 0.18,
            borderRadius: d,
            left: d * 0.55,
            top: d * 0.55,
          },
        ]}
      />
    </View>
  );
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const settings = useMemo(() => levelSettings(level), [level]);
  const [area, setArea] = useState(null); // { w, h } of the play area
  const [world, setWorld] = useState(null);
  const [state, setState] = useState('ready'); // 'ready', 'running', 'paused' or 'over'
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { won, stars, coins }
  const worldRef = useRef(null);
  const randRef = useRef(null);

  // A fresh world once the play area's size is known.
  const reset = a => {
    const w = newWorld(level, a.h / a.w);
    worldRef.current = w;
    randRef.current = makeRand(level);
    setWorld(w);
    setResult(null);
    setState('ready');
  };
  useEffect(() => {
    if (area) reset(area);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area?.w, area?.h]);

  // The end of a level: stars and coins for a win, crystal coins either way.
  const finish = w => {
    setState('over');
    const won = w.over === 'won';
    const stars = won ? starsFor(w.shields) : 0;
    const coins =
      (won
        ? winReward(false, progress.space.levels.stars[level] || 0, stars)
        : 0) + w.crystalsTaken;
    setResult({ won, stars, coins });
    setProgress(p => {
      const lv = p.space.levels;
      const levels = won
        ? {
            stars: {
              ...lv.stars,
              [level]: Math.max(lv.stars[level] || 0, stars),
            },
            unlocked: Math.max(lv.unlocked, level + 1),
          }
        : lv;
      return { ...p, coins: p.coins + coins, space: { ...p.space, levels } };
    });
    if (won) feedback.win();
    else feedback.wrong();
  };

  // The game loop: about 60 steps a second while running.
  useEffect(() => {
    if (state !== 'running') return;
    let frame;
    let last = null;
    const tick = now => {
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const res = step(worldRef.current, dt, randRef.current);
      worldRef.current = res.world;
      setWorld(res.world);
      for (const e of res.events) {
        if (e === 'hit') feedback.wrong();
        if (e === 'crystal') feedback.pour();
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

  const move = x => {
    if (!worldRef.current || state === 'over') return;
    worldRef.current = moveShip(worldRef.current, x);
    if (state !== 'running') setWorld(worldRef.current);
  };
  const start = () =>
    setState(now => (now === 'ready' || now === 'paused' ? 'running' : now));

  // Dragging anywhere moves the ship by as much as the finger moves.
  const latest = useRef({});
  latest.current = { move, start, area };
  const dragFrom = useRef(0.5);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          dragFrom.current = worldRef.current?.shipX ?? 0.5;
          latest.current.start();
        },
        onPanResponderMove: (_, g) => {
          const a = latest.current.area;
          if (a) latest.current.move(dragFrom.current + g.dx / a.w);
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  const w = area?.w ?? width;
  const timeLeft = world
    ? Math.max(0, Math.ceil(settings.seconds - world.t))
    : settings.seconds;
  const blink =
    world && world.t < world.safeUntil && Math.floor(world.t * 10) % 2 === 0;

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
            Survive {settings.seconds} seconds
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

      {/* Shields, time left, crystals, and a bar showing how far through the level. */}
      <View style={styles.hud}>
        <Text
          style={styles.hudText}
          accessibilityLabel={`Shields ${world?.shields ?? SHIELDS}`}
        >
          {'❤️'.repeat(world?.shields ?? SHIELDS)}
          {'🖤'.repeat(SHIELDS - (world?.shields ?? SHIELDS))}
        </Text>
        <Text
          style={[
            styles.time,
            {
              color:
                timeLeft <= 5 && state === 'running' ? '#ff8a8a' : theme.text,
            },
          ]}
        >
          {timeLeft}s
        </Text>
        <Text style={[styles.hudText, { color: theme.text }]}>
          💎 {world?.crystalsTaken ?? 0}
        </Text>
      </View>
      <View style={styles.bar}>
        <View
          style={[
            styles.barFill,
            {
              width: `${Math.min(
                100,
                ((world?.t ?? 0) / settings.seconds) * 100,
              )}%`,
              backgroundColor: theme.colors[0],
            },
          ]}
        />
      </View>

      <View
        style={styles.area}
        onLayout={e =>
          setArea({
            w: e.nativeEvent.layout.width,
            h: e.nativeEvent.layout.height,
          })
        }
        {...pan.panHandlers}
        accessible
        accessibilityLabel="Space"
        accessibilityActions={[{ name: 'left' }, { name: 'right' }]}
        onAccessibilityAction={e =>
          move(
            (worldRef.current?.shipX ?? 0.5) +
              (e.nativeEvent.actionName === 'left' ? -0.1 : 0.1),
          )
        }
      >
        {world && area && (
          <>
            {world.crystals.map(c => (
              <Text
                key={c.id}
                style={[
                  styles.item,
                  {
                    left: (c.x - CRYSTAL_R * 1.4) * w,
                    top: (c.y - CRYSTAL_R * 1.4) * w,
                    fontSize: CRYSTAL_R * 2.2 * w,
                  },
                ]}
              >
                💎
              </Text>
            ))}
            {world.rocks.map(r => (
              <Rock key={r.id} rock={r} w={w} />
            ))}
            <Text
              style={[
                styles.item,
                styles.ship,
                {
                  left: (world.shipX - SHIP_R * 1.8) * w,
                  top: (world.shipY - SHIP_R * 1.8) * w,
                  fontSize: SHIP_R * 2.6 * w,
                  opacity: blink ? 0.25 : 1,
                },
              ]}
            >
              🚀
            </Text>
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
                Survive {settings.seconds} seconds
              </Text>
              <Text style={[styles.startText, { color: theme.muted }]}>
                Drag left and right to dodge 🪨
              </Text>
              <Text style={[styles.startGo, { color: theme.colors[0] }]}>
                Tap to {state === 'paused' ? 'go on' : 'start'}
              </Text>
            </View>
          </Pressable>
        )}
      </View>

      {result && (
        <View style={shared.overlay}>
          {result.won && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[shared.card, { backgroundColor: theme.button }]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              {result.won ? 'You made it!' : 'Crashed!'}
            </Text>
            {result.won ? (
              <PopStars count={result.stars} size={44} />
            ) : (
              <Text style={[shared.winText, { color: theme.muted }]}>
                You lasted {Math.floor(world.t)} of {settings.seconds} seconds
              </Text>
            )}
            <Text style={[shared.winText, { color: theme.text }]}>
              💎 {world.crystalsTaken} crystals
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
                  onPress={() => reset(area)}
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

// Space Dodge: the levels screen, or a level being played.
export default function Space({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="space"
        title="Space Dodge"
        subtitle="Dodge the rocks until the timer ends"
        rules={rules}
        levels={progress.space.levels}
        current={progress.space.levels.unlocked}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 420,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  hudText: { fontSize: 18, fontWeight: '800' },
  time: { fontSize: 26, fontWeight: '900', fontVariant: ['tabular-nums'] },
  bar: {
    width: '100%',
    maxWidth: 420,
    height: 6,
    marginTop: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: { height: 6 },
  area: {
    flex: 1,
    alignSelf: 'stretch',
    marginTop: 8,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,10,0.35)',
  },
  rock: {
    position: 'absolute',
    backgroundColor: '#8b7d6b',
    borderWidth: 2,
    borderColor: '#5e5346',
  },
  crater: { position: 'absolute', backgroundColor: '#6f6354' },
  item: { position: 'absolute', textAlign: 'center' },
  ship: { transform: [{ rotate: '-45deg' }] },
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
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    gap: 6,
    minWidth: 240,
  },
  startTitle: { fontSize: 26, fontWeight: '800' },
  startText: { fontSize: 16 },
  startGo: { fontSize: 20, fontWeight: '900', marginTop: 8 },
  gold: { color: '#ffd84d' },
  darkText: { color: '#1a1030' },
});
