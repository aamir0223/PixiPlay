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
} from 'react-native';
import { useScreenSize } from '../screen';
import Svg, { Circle, Line, Path } from 'react-native-svg';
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
  CRYSTAL_R,
  LASER_WAIT,
  SHIELDS,
  SHIP_R,
  fireLaser,
  laserTarget,
  levelSettings,
  makeRand,
  moveShip,
  newWorld,
  starsFor,
  step,
} from './logic';
import { NAVY } from '../premium';
import { skinned } from '../skin';

const rules = [
  ['🚀', 'Drag your finger left and right to move the spaceship.'],
  ['🪨', 'Dodge the rocks falling from space!'],
  [
    '🔫',
    'Tap Laser to break the rock straight above you. It needs a moment to recharge.',
  ],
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

// A rock: a round brown stone with craters.
function Rock({ rock, w }) {
  const d = rock.r * 2 * w;
  return (
    <View
      style={{
        position: 'absolute',
        left: (rock.x - rock.r) * w,
        top: (rock.y - rock.r) * w,
      }}
    >
      <Svg width={d} height={d} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={48} fill="#8d6242" />
        <Circle cx={45} cy={43} r={40} fill="#b98a62" />
        <Circle cx={33} cy={32} r={11} fill="#7c5438" />
        <Circle cx={66} cy={34} r={8} fill="#7c5438" />
        <Circle cx={60} cy={68} r={12} fill="#7c5438" />
        <Circle cx={28} cy={63} r={6} fill="#7c5438" />
      </Svg>
    </View>
  );
}

function Gem({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M24 14 H76 L96 38 L50 92 L4 38 Z" fill="#8fe6ff" />
      <Path d="M4 38 H96 L50 92 Z" fill="#46b8f0" />
      <Path d="M32 38 L50 14 L68 38 L50 92 Z" fill="#d9f8ff" />
      <Path
        d="M24 14 H76 L96 38 L50 92 L4 38 Z"
        stroke="#ffffff"
        strokeWidth={4}
        fill="none"
      />
    </Svg>
  );
}

function Rocket({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle
        cx={50}
        cy={50}
        r={47}
        fill="rgba(255,255,255,0.12)"
        stroke="rgba(255,255,255,0.6)"
        strokeWidth={2}
      />
      <Path d="M42 74 Q50 104 58 74 Z" fill="#ffb31a" />
      <Path d="M46 74 Q50 92 54 74 Z" fill="#fff2a8" />
      <Path d="M36 50 L22 76 L38 70 Z M64 50 L78 76 L62 70 Z" fill="#e8343f" />
      <Path
        d="M50 6 C66 20 70 44 64 74 H36 C30 44 34 20 50 6 Z"
        fill="#f4f6fb"
      />
      <Path
        d="M50 6 C57 12 61 19 63 27 H37 C39 19 43 12 50 6 Z"
        fill="#e8343f"
      />
      <Circle
        cx={50}
        cy={45}
        r={10}
        fill="#3aa0ee"
        stroke="#e8343f"
        strokeWidth={4}
      />
    </Svg>
  );
}

// The dashed aiming line (when the laser is ready) and the shot itself.
function Aim({ world, w, h }) {
  const x = world.shipX * w;
  const from = (world.shipY - SHIP_R * 1.8) * w;
  const beam = world.beam && world.t < world.beam.until ? world.beam : null;
  const ready = world.t >= world.laserReady;
  const target = ready ? laserTarget(world) : null;
  const mark = target ? { x: target.x * w, y: target.y * w } : null;
  return (
    <Svg width={w} height={h} style={styles.aim} pointerEvents="none">
      {ready && (
        <Line
          x1={x}
          y1={from}
          x2={x}
          y2={target ? target.y * w : 0}
          stroke="rgba(220,250,255,0.75)"
          strokeWidth={2}
          strokeDasharray="10 8"
        />
      )}
      {mark && (
        <>
          <Circle
            cx={mark.x}
            cy={mark.y}
            r={target.r * w + 5}
            stroke="#5fe8ff"
            strokeWidth={3}
            strokeDasharray="14 8"
            fill="none"
          />
          <Circle cx={mark.x} cy={mark.y} r={5} fill="#5fe8ff" />
        </>
      )}
      {beam && (
        <>
          <Line
            x1={beam.x * w}
            y1={from}
            x2={beam.x * w}
            y2={beam.y * w}
            stroke="rgba(95,232,255,0.55)"
            strokeWidth={14}
            strokeLinecap="round"
          />
          <Line
            x1={beam.x * w}
            y1={from}
            x2={beam.x * w}
            y2={beam.y * w}
            stroke="#ffffff"
            strokeWidth={5}
            strokeLinecap="round"
          />
        </>
      )}
    </Svg>
  );
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const settings = useMemo(() => levelSettings(level), [level]);
  const [area, setArea] = useState(null); // { w, h } of the play area
  const [world, setWorld] = useState(null);
  const [state, setState] = useState('ready'); // 'ready', 'running', 'paused' or 'over'
  const [showSettings, setShowSettings] = useState(false);
  const [showCoins, setShowCoins] = useState(false);
  const [result, setResult] = useState(null); // { won, stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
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

  const move = x => {
    if (!worldRef.current || state === 'over') return;
    worldRef.current = moveShip(worldRef.current, x);
    if (state !== 'running') setWorld(worldRef.current);
  };
  const openCoins = () => {
    setState(now => (now === 'running' ? 'paused' : now));
    setShowCoins(true);
  };
  // Raw touches, not a press, so it works while another finger is steering.
  const shoot = () => {
    if (state !== 'running' || !worldRef.current) return;
    const res = fireLaser(worldRef.current);
    if (res.world === worldRef.current) return;
    worldRef.current = res.world;
    setWorld(res.world);
    feedback.laser();
    if (res.events.includes('zap')) feedback.bottleDone();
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
  const beam = world?.beam && world.t < world.beam.until ? world.beam : null;
  // 0 just after a shot, 1 when ready again.
  const charge = world
    ? 1 - Math.max(0, world.laserReady - world.t) / LASER_WAIT
    : 1;
  const shields = world?.shields ?? SHIELDS;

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

      <View style={styles.top}>
        <RoundButton back icon="back" label="Back" onPress={ask} />
        <GameSign
          title={`Level ${level}`}
          sub={`Survive ${settings.seconds} seconds`}
        />
        <CoinsPlus coins={progress.coins} onPlus={openCoins} />
        <RoundButton icon="settings" label="Settings" onPress={openSettings} />
      </View>

      {/* Shields, time left, crystals, and a bar showing how far through the level. */}
      <View style={styles.hud}>
        <View
          style={[styles.pill, styles.row]}
          accessibilityLabel={`Shields ${shields}`}
        >
          {Array.from({ length: SHIELDS }, (_, i) => (
            <Heart key={i} full={i < shields} />
          ))}
        </View>
        <View style={[styles.pill, styles.row]}>
          <Text style={styles.clock}>⏰</Text>
          <Text
            style={[
              styles.time,
              timeLeft <= 5 && state === 'running' && styles.late,
            ]}
          >
            {timeLeft}s
          </Text>
        </View>
        <View style={[styles.pill, styles.row]}>
          <Gem size={22} />
          <Text style={styles.hudText}>{world?.crystalsTaken ?? 0}</Text>
        </View>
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
            <Aim world={world} w={w} h={area.h} />
            {world.crystals.map(c => (
              <View
                key={c.id}
                style={[
                  styles.item,
                  {
                    left: (c.x - CRYSTAL_R * 1.3) * w,
                    top: (c.y - CRYSTAL_R * 1.3) * w,
                  },
                ]}
              >
                <Gem size={CRYSTAL_R * 2.6 * w} />
              </View>
            ))}
            {world.rocks.map(r => (
              <Rock key={r.id} rock={r} w={w} />
            ))}
            {beam && beam.r > 0 && (
              <Text
                style={[
                  styles.item,
                  {
                    left: (beam.x - beam.r) * w,
                    top: (beam.y - beam.r) * w,
                    fontSize: beam.r * 1.6 * w,
                  },
                ]}
              >
                💥
              </Text>
            )}
            <View
              style={[
                styles.item,
                {
                  left: (world.shipX - SHIP_R * 1.8) * w,
                  top: (world.shipY - SHIP_R * 1.8) * w,
                  opacity: blink ? 0.25 : 1,
                },
              ]}
            >
              <Rocket size={SHIP_R * 3.6 * w} />
            </View>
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
                  Survive {settings.seconds} seconds
                </Text>
                <Text style={[styles.startText, { color: theme.muted }]}>
                  Drag left and right to dodge 🪨
                </Text>
                <Text style={[styles.startText, { color: theme.muted }]}>
                  Tap Laser to break a rock
                </Text>
                <Text style={[styles.startGo, { color: NAVY.gold }]}>
                  Tap to {state === 'paused' ? 'go on' : 'start'}
                </Text>
              </View>
            </Pressable>
          )}
      </View>

      <View style={styles.footer}>
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel="Laser"
          accessibilityState={{ disabled: charge < 1 }}
          onAccessibilityTap={shoot}
          onTouchStart={shoot}
          style={[styles.laser, charge < 1 && styles.laserWait]}
        >
          <View style={[styles.charge, { width: `${charge * 100}%` }]} />
          <Text style={styles.laserText}>⚡ Laser</Text>
        </View>
      </View>

      {result && (
        <Popup>
          {result.won && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[shared.card]}>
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
                  onPress={() => reset(area)}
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
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 14,
      paddingVertical: 4,
    },
    hud: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      width: '100%',
      maxWidth: 420,
      paddingHorizontal: 14,
      marginTop: 10,
    },
    hudText: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
    clock: { fontSize: 22 },
    time: {
      color: '#ffffff',
      fontSize: 22,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    late: { color: '#ff8a8a' },
    bar: {
      alignSelf: 'stretch',
      height: 14,
      marginTop: 8,
      marginHorizontal: 16,
      borderRadius: 7,
      borderWidth: 2,
      borderColor: '#4f9fe8',
      backgroundColor: 'rgba(8,45,110,0.92)',
      overflow: 'hidden',
    },
    barFill: { height: 10, borderRadius: 5, backgroundColor: '#ffd23f' },
    area: {
      flex: 1,
      alignSelf: 'stretch',
      marginTop: 8,
      overflow: 'hidden',
    },
    aim: { position: 'absolute', left: 0, top: 0 },
    item: { position: 'absolute', textAlign: 'center' },
    footer: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 8 },
    laser: {
      width: 190,
      paddingVertical: 10,
      borderRadius: 26,
      borderWidth: 3,
      borderColor: '#9ff3ff',
      backgroundColor: '#0e7fc4',
      alignItems: 'center',
      overflow: 'hidden',
      elevation: 5,
    },
    laserWait: { borderColor: '#5c7ea8', backgroundColor: '#16406e' },
    charge: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      backgroundColor: 'rgba(95,232,255,0.35)',
    },
    laserText: { color: '#ffffff', fontSize: 20, fontWeight: '900' },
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
      alignItems: 'center',
      gap: 6,
      minWidth: 240,
    },
    startTitle: { fontSize: 26, fontWeight: '800' },
    startText: { fontSize: 16 },
    startGo: { fontSize: 20, fontWeight: '900', marginTop: 8 },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);
