// Number Pop: a sum at the top, balloons with answers floating up.
// Pop the right balloon before it flies away.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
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
import { GameMenu, usePlaying, useQuitAsk } from '../GameMenu';
import {
  Background,
  Button,
  CoinPill,
  Confetti,
  PopStars,
  THEMES,
  shared,
  Popup,
  QuitPopup,
} from '../ui';
import { SettingsPanel } from '../SettingsPage';
import {
  levelSettings,
  makeRand,
  newWorld,
  starsFor,
  passed,
  step,
  swayX,
  tap,
} from './logic';
import { NAVY } from '../premium';
import { skinned } from '../skin';

const rules = [
  ['➕', 'A sum is shown at the top, like 3 + 4 = ?'],
  ['🎈', 'Balloons with numbers float up from the bottom.'],
  ['👆', 'Pop the balloon with the right answer!'],
  ['💨', 'Be quick: if the right balloon flies away, it counts as a miss.'],
  ['⭐', 'No mistakes = 3 ★. 1 or 2 mistakes = 2 ★. More = 1 ★.'],
  ['✅', 'Get at least half of the answers right to open the next level.'],
  [
    '📈',
    'First adding, then taking away, then bigger numbers, times tables and sharing.',
  ],
];

function Balloon({ b, t, w }) {
  const d = b.r * 2 * w;
  const x = swayX(b, t);
  return (
    <View
      pointerEvents="none"
      style={[
        styles.balloonBox,
        { left: (x - b.r) * w, top: (b.y - b.r) * w, width: d },
      ]}
    >
      <View
        style={[
          styles.balloon,
          {
            width: d,
            height: d * 1.12,
            borderRadius: d / 2,
            backgroundColor: b.color,
          },
        ]}
      >
        <View
          style={[
            styles.shine,
            {
              width: d * 0.18,
              height: d * 0.28,
              borderRadius: d,
              left: d * 0.2,
              top: d * 0.16,
            },
          ]}
        />
        <Text
          style={[
            styles.balloonText,
            { fontSize: d * (String(b.value).length > 2 ? 0.32 : 0.4) },
          ]}
        >
          {b.value}
        </Text>
      </View>
      <View style={[styles.knot, { borderBottomColor: b.color }]} />
      <View style={[styles.string, { height: d * 0.5 }]} />
    </View>
  );
}

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const settings = useMemo(() => levelSettings(level), [level]);
  const [area, setArea] = useState(null); // { w, h } of the sky
  const [world, setWorld] = useState(null);
  const [state, setState] = useState('ready'); // 'ready', 'running', 'paused' or 'over'
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const worldRef = useRef(null);
  const randRef = useRef(null);

  const reset = a => {
    randRef.current = makeRand(level);
    const w = newWorld(level, a.h / a.w, randRef.current);
    worldRef.current = w;
    setWorld(w);
    setResult(null);
    setState('ready');
  };
  // A fresh level once the sky's size is first known. If the size changes
  // later, the level goes on with the new height.
  useEffect(() => {
    if (!area) return;
    if (!worldRef.current) reset(area);
    else {
      worldRef.current = { ...worldRef.current, H: area.h / area.w };
      setWorld(worldRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area?.w, area?.h]);

  const finish = w => {
    setState('over');
    // Not passed: no stars or coins, and the next level stays locked.
    if (!passed(w)) {
      setResult({ failed: true });
      feedback.wrong();
      return;
    }
    const stars = starsFor(w.mistakes);
    const coins = winReward(
      false,
      progress.pop.levels.stars[level] || 0,
      stars,
    );
    setResult({ stars, coins });
    setProgress(p => {
      const lv = p.pop.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return { ...p, coins: p.coins + coins, pop: { ...p.pop, levels } };
    });
    feedback.win();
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
      if (res.events.includes('missed')) feedback.wrong();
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
  const start = () =>
    setState(now => (now === 'ready' || now === 'paused' ? 'running' : now));

  // A tap in the sky, in pixels from its top left corner.
  const touch = (px, py) => {
    if (state !== 'running' || !area || !worldRef.current) return;
    const res = tap(worldRef.current, px / area.w, py / area.w);
    if (!res.event) return;
    worldRef.current = res.world;
    setWorld(res.world);
    if (res.event === 'right') feedback.bottleDone();
    else feedback.wrong();
  };

  const w = area?.w ?? width;
  const q = world?.question;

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
            onPress={ask}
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
            {settings.label}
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
        <Text style={[styles.hudText, { color: theme.text }]}>
          {Math.min(world?.asked ?? 1, settings.questions)} /{' '}
          {settings.questions}
        </Text>
        <Text
          style={[
            styles.hudText,
            { color: world?.mistakes ? '#ff8a8a' : theme.text },
          ]}
        >
          Mistakes: {world?.mistakes ?? 0}
        </Text>
      </View>

      <View style={[styles.question, { backgroundColor: theme.button }]}>
        <Text
          style={[
            styles.questionText,
            {
              color: world?.flash
                ? world.flash.ok
                  ? '#8be38b'
                  : '#ff8a8a'
                : theme.text,
            },
          ]}
          accessibilityLabel="Question"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {world?.flash
            ? `${world.flash.ok ? '✓' : '✗'} ${world.flash.text}`
            : q
            ? `${q.text} = ?`
            : ' '}
        </Text>
      </View>

      <View
        style={styles.area}
        onLayout={e =>
          setArea({
            w: e.nativeEvent.layout.width,
            h: e.nativeEvent.layout.height,
          })
        }
        onStartShouldSetResponder={() => state === 'running'}
        onResponderGrant={e =>
          touch(e.nativeEvent.locationX, e.nativeEvent.locationY)
        }
        accessibilityLabel="Sky"
      >
        {world && area && (
          <>
            {world.balloons.map(b => (
              <Balloon key={b.id} b={b} t={world.t} w={w} />
            ))}
            {world.pops.map((p, i) => (
              <Text
                key={`${p.t}-${i}`}
                pointerEvents="none"
                style={[
                  styles.pop,
                  {
                    left: p.x * w - 30,
                    top: p.y * w - 30,
                    opacity: Math.max(0, 1 - (world.t - p.t) / 0.4),
                  },
                ]}
              >
                💥
              </Text>
            ))}
          </>
        )}

        {(state === 'ready' || state === 'paused') &&
          !showSettings &&
          !asking && (
            <Pressable
              onPress={start}
              accessibilityRole="button"
              accessibilityLabel="Start"
              style={styles.startCover}
            >
              <View style={[styles.startCard, shared.panel]}>
                <Text style={[styles.startTitle, { color: theme.text }]}>
                  {state === 'paused' ? 'Paused' : `Level ${level}`}
                </Text>
                <Text style={[styles.startText, { color: theme.text }]}>
                  {settings.label}
                </Text>
                <Text style={[styles.startText, { color: theme.muted }]}>
                  Pop the balloon with the right answer 🎈
                </Text>
                <Text style={[styles.startGo, { color: NAVY.gold }]}>
                  Tap to {state === 'paused' ? 'go on' : 'start'}
                </Text>
              </View>
            </Pressable>
          )}
      </View>

      {result && (
        <Popup>
          {!result.failed && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              {result.failed
                ? 'Not yet!'
                : result.stars === 3
                ? 'Super!'
                : 'Well done!'}
            </Text>
            {!result.failed && <PopStars count={result.stars} size={44} />}
            <Text style={[shared.winText, { color: theme.text }]}>
              {world.right} of {settings.questions} right
              {world.mistakes
                ? `  ·  ${world.mistakes} mistake${
                    world.mistakes > 1 ? 's' : ''
                  }`
                : ''}
            </Text>
            {result.failed && (
              <Text style={[shared.winText, { color: theme.muted }]}>
                Get {Math.ceil(settings.questions / 2)} right to pass
              </Text>
            )}
            {result.coins > 0 && (
              <Text style={[shared.coinsWon, styles.gold]}>
                +{result.coins} 🪙
              </Text>
            )}
            <View style={shared.winButtons}>
              <Pressable
                onPress={result.failed ? onMenu : () => reset(area)}
                accessibilityRole="button"
                accessibilityLabel={result.failed ? 'Levels' : 'Replay'}
                style={[shared.button, shared.popSecondary]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  {result.failed ? 'Levels' : 'Replay'}
                </Text>
              </Pressable>
              <Pressable
                onPress={
                  result.failed
                    ? () => reset(area)
                    : () => onPlayLevel(level + 1)
                }
                accessibilityRole="button"
                accessibilityLabel={result.failed ? 'Try again' : 'Next level'}
                style={[shared.button, shared.popPrimary]}
              >
                <Text style={[shared.buttonText, styles.darkText]}>
                  {result.failed ? 'Try again' : 'Next level'}
                </Text>
              </Pressable>
            </View>
          </View>
        </Popup>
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

// Number Pop: the levels screen, or a level being played.
export default function Pop({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="pop"
        title="Number Pop"
        subtitle="Pop the balloon with the right answer"
        rules={rules}
        levels={progress.pop.levels}
        current={progress.pop.levels.unlocked}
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
    hud: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
      maxWidth: 420,
      paddingHorizontal: 20,
      marginTop: 10,
    },
    hudText: { fontSize: 17, fontWeight: '800' },
    question: {
      marginTop: 10,
      paddingVertical: 10,
      paddingHorizontal: 28,
      borderRadius: 18,
      minWidth: 220,
      maxWidth: '90%',
      alignItems: 'center',
    },
    questionText: {
      fontSize: 38,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    area: { flex: 1, alignSelf: 'stretch', marginTop: 10, overflow: 'hidden' },
    balloonBox: { position: 'absolute', alignItems: 'center' },
    balloon: { alignItems: 'center', justifyContent: 'center' },
    shine: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.45)' },
    balloonText: {
      color: '#fff',
      fontWeight: '900',
      textShadowColor: 'rgba(0,0,0,0.35)',
      textShadowRadius: 3,
    },
    knot: {
      width: 0,
      height: 0,
      marginTop: -2,
      borderLeftWidth: 6,
      borderRightWidth: 6,
      borderBottomWidth: 8,
      borderLeftColor: 'transparent',
      borderRightColor: 'transparent',
    },
    string: { width: 1.5, backgroundColor: 'rgba(255,255,255,0.6)' },
    pop: {
      position: 'absolute',
      fontSize: 44,
      width: 60,
      height: 60,
      textAlign: 'center',
    },
    startCover: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    startCard: {
      padding: 24,
      borderRadius: 22,
      alignItems: 'center',
      gap: 6,
      maxWidth: 320,
    },
    startTitle: { fontSize: 28, fontWeight: '800' },
    startText: { fontSize: 16, textAlign: 'center' },
    startGo: { fontSize: 18, fontWeight: '800', marginTop: 8 },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);
