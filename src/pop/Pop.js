// Math Balloons: a sum at the top, balloons with answers floating up.
// Pop the right balloon before it flies away.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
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
import { CoinsPlus, GameSign, MoreCoins, RoundButton } from '../GameTop';
import { SettingsPanel } from '../SettingsPage';
import { BalloonArt, SumIcon } from './art';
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

const LOGO = require('../art/timetwin/logo.png');
const clock = t => {
  const n = Math.floor(t);
  return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(
    n % 60,
  ).padStart(2, '0')}`;
};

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
      <BalloonArt id={b.id} d={d} color={b.color} />
      <View style={[styles.number, { width: d, height: d * 1.1 }]}>
        <Text
          style={[
            styles.balloonText,
            { fontSize: d * (String(b.value).length > 2 ? 0.34 : 0.46) },
          ]}
        >
          {b.value}
        </Text>
      </View>
    </View>
  );
}

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const settings = useMemo(() => levelSettings(level), [level]);
  const [area, setArea] = useState(null); // { w, h } of the sky
  const [world, setWorld] = useState(null);
  const [state, setState] = useState('ready'); // 'ready', 'running', 'paused' or 'over'
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const [showCoins, setShowCoins] = useState(false);
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const worldRef = useRef(null);
  const randRef = useRef(null);

  const reset = a => {
    randRef.current = makeRand(level);
    const w = newWorld(level, a.h / a.w, randRef.current);
    worldRef.current = w;
    setWorld(w);
    setResult(null);
    setState('running'); // no start card: the balloons come at once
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
  const openCoins = () => {
    setState(now => (now === 'running' ? 'paused' : now));
    setShowCoins(true);
  };
  const goOn = () => setState(now => (now === 'paused' ? 'running' : now));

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

      <View style={styles.top}>
        <RoundButton back icon="back" label="Back" onPress={ask} />
        <Image source={LOGO} style={styles.logo} resizeMode="contain" />
        <CoinsPlus coins={progress.coins} onPlus={openCoins} />
        <RoundButton icon="settings" label="Settings" onPress={openSettings} />
      </View>

      <View style={[styles.pill, styles.namePill]}>
        <SumIcon />
        <Text style={styles.name}>Math Balloons</Text>
      </View>

      <View style={styles.row}>
        <GameSign title={`Level ${level}`} />
        <View style={[styles.pill, styles.score]}>
          <Text style={styles.stars}>
            {[1, 2, 3].map(n => (
              <Text
                key={n}
                style={
                  n <= starsFor(world?.mistakes ?? 0)
                    ? styles.gold
                    : styles.greyStar
                }
              >
                ★
              </Text>
            ))}
          </Text>
          <View style={styles.divider} />
          <Text style={styles.scoreText}>
            {Math.min(world?.asked ?? 1, settings.questions)}/
            {settings.questions}
          </Text>
        </View>
      </View>

      <View style={styles.hud}>
        <View style={[styles.pill, styles.hudPill]}>
          <View style={styles.tick}>
            <Text style={styles.tickText}>✓</Text>
          </View>
          <Text style={styles.hudText}>
            Mistakes:{' '}
            <Text style={world?.mistakes ? styles.bad : styles.gold}>
              {world?.mistakes ?? 0}
            </Text>
          </Text>
        </View>
        <View style={[styles.pill, styles.hudPill]}>
          <Text style={styles.hudText}>⏱ {clock(world?.t ?? 0)}</Text>
        </View>
      </View>

      <View style={styles.question}>
        <Text
          style={[
            styles.questionText,
            world?.flash && (world.flash.ok ? styles.good : styles.bad),
          ]}
          accessibilityLabel="Question"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {world?.flash
            ? world.flash.text
            : q
            ? [
                `${q.text} = `,
                <Text key="mark" style={styles.gold}>
                  ?
                </Text>,
              ]
            : ' '}
        </Text>
      </View>
      <Text style={styles.kind}>{settings.label}</Text>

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

        {world?.flash && (
          <View pointerEvents="none" style={styles.bannerArea}>
            <View
              style={[styles.banner, !world.flash.ok && styles.bannerMissed]}
            >
              <Text style={styles.bannerStar}>★</Text>
              <Text style={styles.bannerText}>
                {world.flash.ok ? 'Correct!' : 'Missed!'}
              </Text>
              <Text style={styles.bannerStar}>★</Text>
            </View>
          </View>
        )}

        {state === 'paused' && !showSettings && !showCoins && !asking && (
          <Pressable
            onPress={goOn}
            accessibilityRole="button"
            accessibilityLabel="Resume"
            style={styles.startCover}
          >
            <View style={[styles.startCard, shared.panel]}>
              <Text style={[styles.startTitle, { color: theme.text }]}>
                Paused
              </Text>
              <Text style={[styles.startText, { color: theme.text }]}>
                {settings.label}
              </Text>
              <Text style={[styles.startText, { color: theme.muted }]}>
                Pop the balloon with the right answer 🎈
              </Text>
              <Text style={[styles.startGo, { color: NAVY.gold }]}>
                Tap to go on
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

// Math Balloons: the levels screen, or a level being played.
export default function Pop({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="pop"
        title="Math Balloons"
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
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      alignSelf: 'stretch',
      paddingHorizontal: 12,
      marginTop: 6,
    },
    logo: { width: 112, height: 46 },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 22,
      backgroundColor: 'rgba(8,45,110,0.92)',
      borderWidth: 2,
      borderColor: '#6fb8f0',
    },
    namePill: {
      gap: 10,
      marginTop: 8,
      paddingVertical: 3,
      paddingLeft: 8,
      paddingRight: 20,
    },
    name: { color: '#ffffff', fontSize: 21, fontWeight: '900' },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 6,
    },
    score: { gap: 10, paddingHorizontal: 14, height: 40 },
    stars: { fontSize: 22 },
    greyStar: { color: '#9db3d8' },
    divider: { width: 1.5, height: 20, backgroundColor: '#6fb8f0' },
    scoreText: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
    hud: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignSelf: 'stretch',
      paddingHorizontal: 22,
      marginTop: 8,
    },
    hudPill: { gap: 8, paddingHorizontal: 14, height: 36 },
    hudText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
    tick: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#3fae1c',
    },
    tickText: { color: '#ffffff', fontSize: 13, fontWeight: '900' },
    gold: { color: '#ffd23f' },
    good: { color: '#8ff06a' },
    bad: { color: '#ff9a9a' },
    question: {
      marginTop: 10,
      alignSelf: 'stretch',
      marginHorizontal: 34,
      paddingVertical: 6,
      paddingHorizontal: 16,
      borderRadius: 26,
      borderWidth: 3,
      borderColor: '#4fe0ff',
      backgroundColor: '#082d6e',
      alignItems: 'center',
      elevation: 8,
    },
    questionText: {
      color: '#ffffff',
      fontSize: 46,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    kind: {
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '800',
      marginTop: 4,
      textShadowColor: '#06245c',
      textShadowRadius: 5,
    },
    area: { flex: 1, alignSelf: 'stretch', marginTop: 10, overflow: 'hidden' },
    balloonBox: { position: 'absolute', alignItems: 'center' },
    number: {
      position: 'absolute',
      top: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    balloonText: {
      color: '#ffffff',
      fontWeight: '900',
      textShadowColor: 'rgba(30,10,70,0.75)',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 5,
    },
    bannerArea: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: '55%',
      alignItems: 'center',
    },
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingHorizontal: 24,
      paddingVertical: 6,
      borderRadius: 30,
      borderWidth: 4,
      borderColor: '#c8ff8a',
      backgroundColor: '#3fae1c',
      elevation: 8,
    },
    bannerMissed: { backgroundColor: '#d9456a', borderColor: '#ffc2d1' },
    bannerStar: { color: '#ffe14d', fontSize: 26 },
    bannerText: { color: '#ffffff', fontSize: 30, fontWeight: '900' },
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
    darkText: { color: '#130a3a' },
  }),
);
