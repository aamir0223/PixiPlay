// Ghost Maze: run through the maze, collect dots, keep away from the ghosts
// and reach the star exit.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Image,
  PanResponder,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from '../screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../text';
import { feedback } from '../feedback';
import { winReward } from '../coins';
import { GameMenu, usePlaying, useQuitAsk } from '../GameMenu';
import {
  Background,
  Confetti,
  PopStars,
  Popup,
  QuitPopup,
  THEMES,
  shared,
} from '../ui';
import {
  Action,
  CoinsPlus,
  GameSign,
  Heart,
  MoreCoins,
  RoundButton,
} from '../GameTop';
import { SettingsPanel } from '../SettingsPage';
import { skinned } from '../skin';
import Ghost from './Ghost';
import { LIVES, makeLevel, newWorld, starsFor, step, turn } from './logic';

const ART = {
  logo: require('../art/timetwin/logo.png'),
  hero: require('../art/timetwin/hero.png'),
  exit: require('../art/timetwin/exit.png'),
};
// The maze walls stay purple in every theme (styles in `skinned` are recolored).
const STONE = {
  backgroundColor: '#8a6fe0',
  borderColor: '#b9a5ff',
  borderBottomColor: '#5a3fb0',
};
const GHOSTS = ['#c9b0ff', '#ff9fcf', '#7fe0ff'];
const SWIPE = 16; // how far a finger moves to turn
const FRAME = 50; // milliseconds between steps of the game clock

const rules = [
  ['🏁', 'Run to the ★ exit at the far side of the maze.'],
  [
    '🎮',
    'Tap an arrow, or swipe on the maze. You keep running that way until a wall stops you.',
  ],
  ['👻', 'Keep away from the ghosts! A ghost takes one heart.'],
  ['❤️', 'You have 3 hearts. Lose them all and you start the level again.'],
  ['🔵', 'Collect the dots on the way.'],
  ['⭐', 'Half of the dots gives 2 ★. Nearly all of them gives 3 ★.'],
];

// The maze itself only changes with the level, so it is drawn once.
const Maze = React.memo(function Maze({ puzzle, cell }) {
  return [...puzzle.cells].map((ch, i) => (
    <View
      key={i}
      style={[
        styles.square,
        {
          left: (i % puzzle.w) * cell,
          top: Math.floor(i / puzzle.w) * cell,
          width: cell,
          height: cell,
        },
      ]}
    >
      {ch === '#' && <View style={[styles.stone, STONE]} />}
      {ch === 'E' && (
        <Image
          source={ART.exit}
          style={{ width: cell, height: cell }}
          resizeMode="contain"
        />
      )}
    </View>
  ));
});

function Arrow({ label, glyph, onPress }) {
  return (
    <Pressable
      // Turns as soon as the finger touches, which matters in a chase.
      onPressIn={onPress}
      onAccessibilityTap={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.arrow, pressed && styles.arrowDown]}
    >
      <Text style={styles.arrowText}>{glyph}</Text>
    </Pressable>
  );
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const puzzle = useMemo(() => makeLevel(level), [level]);
  const [world, setWorld] = useState(() => newWorld(level));
  const [state, setState] = useState('ready'); // 'ready', 'running' or 'paused'
  const [showSettings, setShowSettings] = useState(false);
  const [showCoins, setShowCoins] = useState(false);
  const [result, setResult] = useState(null); // { won, stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const worldRef = useRef(world);

  const cell = Math.floor(
    Math.min(
      (width - 30) / puzzle.w,
      (height - insets.top - insets.bottom - 420) / puzzle.h,
      40,
    ),
  );

  const finish = w => {
    const won = w.over === 'won';
    const stars = won ? starsFor(w.taken, w.total) : 0;
    const coins = won
      ? winReward(false, progress.ghostmaze.levels.stars[level] || 0, stars)
      : 0;
    setResult({ won, stars, coins });
    if (!won) return;
    setProgress(p => {
      const lv = p.ghostmaze.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return {
        ...p,
        coins: p.coins + coins,
        ghostmaze: { ...p.ghostmaze, levels },
      };
    });
    feedback.win();
  };

  // The game clock.
  const latest = useRef({});
  latest.current.finish = finish;
  useEffect(() => {
    if (state !== 'running') return;
    const timer = setInterval(() => {
      const res = step(worldRef.current, FRAME / 1000);
      worldRef.current = res.world;
      setWorld(res.world);
      if (res.events.includes('hit') || res.events.includes('lost'))
        feedback.wrong();
      else if (res.events.includes('dot')) feedback.pour();
      if (res.world.over) {
        setState('paused');
        latest.current.finish(res.world);
      }
    }, FRAME);
    return () => clearInterval(timer);
  }, [state]);

  const pause = () => setState(s => (s === 'running' ? 'paused' : s));
  useEffect(() => {
    if (asking) pause();
  }, [asking]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s !== 'active') pause();
    });
    return () => sub.remove();
  }, []);

  // Pointing a way also starts the game, or goes on after a pause.
  const go = dir => {
    if (worldRef.current.over) return;
    worldRef.current = turn(worldRef.current, dir);
    setState('running');
  };
  latest.current.go = go;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_, g) => {
          if (Math.max(Math.abs(g.dx), Math.abs(g.dy)) < SWIPE) return;
          latest.current.go(
            Math.abs(g.dx) > Math.abs(g.dy)
              ? g.dx > 0
                ? 'R'
                : 'L'
              : g.dy > 0
              ? 'D'
              : 'U',
          );
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  const restart = () => {
    worldRef.current = newWorld(level);
    setWorld(worldRef.current);
    setResult(null);
    setState('ready');
  };

  const at = i => ({
    left: (i % puzzle.w) * cell,
    top: Math.floor(i / puzzle.w) * cell,
    width: cell,
    height: cell,
  });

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
        <Image source={ART.logo} style={styles.logo} resizeMode="contain" />
        <CoinsPlus
          coins={progress.coins}
          onPlus={() => {
            pause();
            setShowCoins(true);
          }}
        />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => {
            pause();
            setShowSettings(true);
          }}
        />
      </View>
      <GameSign title={`Level ${level}`} />
      <View style={[styles.pill, styles.namePill]}>
        <Ghost size={28} color="#c9b0ff" />
        <Text style={styles.name}>Ghost Maze</Text>
      </View>
      <View style={[styles.pill, styles.status]}>
        <View
          style={styles.hearts}
          accessibilityLabel={`${world.lives} of ${LIVES} hearts`}
        >
          {Array.from({ length: LIVES }, (_, i) => (
            <Heart key={i} full={i < world.lives} />
          ))}
        </View>
        <Text style={styles.statusText}>
          Dots{' '}
          <Text style={styles.gold}>
            {world.taken}/{world.total}
          </Text>
        </Text>
      </View>
      <View style={[styles.pill, styles.tip]}>
        <Text style={styles.tipText}>
          {state === 'running' ? (
            <>
              Keep away from ghosts and reach the{' '}
              <Text style={styles.gold}>★</Text> Exit!
            </>
          ) : state === 'paused' ? (
            'Paused. Tap an arrow to go on'
          ) : (
            'Tap an arrow to start'
          )}
        </Text>
      </View>

      <View style={styles.boardArea}>
        <View style={styles.frame} {...pan.panHandlers}>
          <View
            pointerEvents="none"
            style={{ width: cell * puzzle.w, height: cell * puzzle.h }}
          >
            <Maze puzzle={puzzle} cell={cell} />
            {[...world.dots].map((d, i) =>
              d === '1' ? (
                <View key={`d${i}`} style={[styles.square, at(i)]}>
                  <View style={styles.dot} />
                </View>
              ) : null,
            )}
            <View style={[styles.square, at(world.hero)]}>
              <Image
                source={ART.hero}
                style={{ width: cell * 0.8, height: cell * 1.05 }}
                resizeMode="contain"
              />
            </View>
            {world.ghosts.map((g, i) => (
              <View key={`g${i}`} style={[styles.square, at(g.at)]}>
                <Ghost size={cell * 0.95} color={GHOSTS[i % GHOSTS.length]} />
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.controls}>
        <View style={styles.pad}>
          <Arrow label="Up" glyph="▲" onPress={() => go('U')} />
          <View style={styles.padRow}>
            <Arrow label="Left" glyph="◀" onPress={() => go('L')} />
            <View style={styles.padGap} />
            <Arrow label="Right" glyph="▶" onPress={() => go('R')} />
          </View>
          <Arrow label="Down" glyph="▼" onPress={() => go('D')} />
        </View>
        <View style={styles.actions}>
          <View style={styles.actionRow}>
            <Action
              row
              icon="pause"
              label="Pause"
              name="Pause"
              color="#f23d85"
              edge="#ffa8cb"
              onPress={pause}
              disabled={state !== 'running'}
            />
          </View>
          <View style={styles.actionRow}>
            <Action
              row
              icon="restart"
              label="Restart"
              name="Restart"
              color="#0a4597"
              edge="#8fd0ff"
              onPress={restart}
            />
          </View>
        </View>
      </View>

      {result && (
        <Popup>
          {result.won && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={shared.card}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              {result.won ? 'You escaped!' : 'The ghosts got you!'}
            </Text>
            {result.won && <PopStars count={result.stars} size={44} />}
            <Text style={[shared.winText, { color: theme.text }]}>
              {world.taken} of {world.total} dots
            </Text>
            {result.coins > 0 && (
              <Text style={[shared.coinsWon, styles.gold]}>
                +{result.coins} 🪙
              </Text>
            )}
            <View style={shared.winButtons}>
              <Pressable
                onPress={restart}
                accessibilityRole="button"
                accessibilityLabel={result.won ? 'Replay' : 'Try again'}
                style={[
                  shared.button,
                  result.won ? shared.popSecondary : shared.popPrimary,
                ]}
              >
                <Text
                  style={[
                    shared.buttonText,
                    result.won ? { color: theme.text } : styles.darkText,
                  ]}
                >
                  {result.won ? 'Replay' : 'Try again'}
                </Text>
              </Pressable>
              {result.won && (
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

// Ghost Maze: the levels screen, or a level being played.
export default function GhostMaze({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="ghostmaze"
        title="Ghost Maze"
        subtitle="Dodge the ghosts and reach the star"
        rules={rules}
        levels={progress.ghostmaze.levels}
        current={progress.ghostmaze.levels.unlocked}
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
      borderRadius: 22,
      backgroundColor: 'rgba(8,45,110,0.92)',
      borderWidth: 2,
      borderColor: '#6fb8f0',
    },
    namePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 4,
      paddingHorizontal: 20,
    },
    name: { color: '#ffffff', fontSize: 21, fontWeight: '900' },
    status: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      marginTop: 5,
      paddingHorizontal: 18,
      paddingVertical: 2,
    },
    hearts: { flexDirection: 'row', gap: 2 },
    statusText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
    gold: { color: '#ffd23f' },
    tip: {
      marginTop: 5,
      maxWidth: '94%',
      paddingHorizontal: 14,
      paddingVertical: 3,
    },
    tipText: {
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '800',
      textAlign: 'center',
    },
    boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    frame: {
      padding: 6,
      borderRadius: 18,
      borderWidth: 3,
      borderColor: '#7fd8ff',
      backgroundColor: '#123a78',
      elevation: 6,
    },
    square: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    stone: {
      position: 'absolute',
      top: 0.5,
      left: 0.5,
      right: 0.5,
      bottom: 0.5,
      borderRadius: 8,
      borderWidth: 1,
      borderBottomWidth: 3,
    },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: '#8fe0ff',
    },
    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 18,
      marginTop: 6,
      marginBottom: 10,
    },
    pad: { alignItems: 'center', gap: 2 },
    padRow: { flexDirection: 'row', gap: 2 },
    padGap: { width: 56 },
    arrow: {
      width: 58,
      height: 50,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0a4597',
      borderWidth: 2,
      borderColor: '#8fd0ff',
      borderBottomWidth: 4,
    },
    arrowDown: { backgroundColor: '#1c6fd6' },
    arrowText: { color: '#ffffff', fontSize: 22, fontWeight: '900' },
    actions: { gap: 8, width: 160 },
    actionRow: { flexDirection: 'row' },
    darkText: { color: '#130a3a' },
  }),
);
