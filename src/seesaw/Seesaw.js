// Seesaw Balance: put the weights on the seesaw so both sides pull the same.
// A weight pulls its side down by weight × distance from the middle.
// Tap a weight in the tray, then tap a spot. Tap a placed weight to take it back.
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
import { HINT_COST, winReward } from '../coins';
import { GameMenu, usePlaying, useQuitAsk } from '../GameMenu';
import {
  HintButton,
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
  hint,
  inTray,
  isBalanced,
  makeLevel,
  newRound,
  pickUp,
  place,
  pulls,
  starsFor,
} from './logic';
import { skinned } from '../skin';

const INK = '#130a3a';
const BEAM = '#ffcf6b';
const FIXED = '#5a5878';
// A color for each weight, 1 to 9.
const WEIGHT_COLORS = [
  '#ff6b8b',
  '#ff9a3c',
  '#f2c200',
  '#5fd068',
  '#2fc4f0',
  '#5b8dff',
  '#a97bff',
  '#ff7ac0',
  '#2fd6b4',
];
const colorOf = w => WEIGHT_COLORS[(w - 1) % WEIGHT_COLORS.length];

function seesawRules() {
  return [
    ['⚖️', 'Make the seesaw balance! Both sides must pull the same.'],
    [
      '📏',
      'A weight pulls harder the further it is from the middle: weight × distance. A 3 at distance 2 pulls 6.',
    ],
    [
      '👆',
      'Tap a weight at the bottom, then tap an empty spot on the seesaw. Tap a weight on the seesaw to take it back.',
    ],
    ['🔒', 'Grey weights are fixed. Use all the weights from the bottom.'],
    [
      '📊',
      'The numbers at the top show how hard each side pulls. Make them equal!',
    ],
    [
      '❌',
      'All weights down but not balanced? That is a try. One try or none = 3 ★.',
    ],
  ];
}

// A weight block.
function Block({ weight, size, fixed, selected, style }) {
  return (
    <View
      style={[
        styles.block,
        {
          width: size,
          height: size,
          borderRadius: size * 0.22,
          backgroundColor: fixed ? FIXED : colorOf(weight),
        },
        selected && styles.blockSelected,
        style,
      ]}
    >
      <Text style={[styles.blockText, { fontSize: size * 0.5 }]}>{weight}</Text>
    </View>
  );
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const puzzle = useMemo(() => makeLevel(level), [level]);
  const { half, fixed, tray } = puzzle;
  const saved =
    progress.seesaw.round?.level === level ? progress.seesaw.round : null;
  const [round, setRound] = useState(() => saved ?? newRound(level));
  const [selected, setSelected] = useState(null); // tray number
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const balanced = isBalanced(puzzle, round);
  const { left, right } = pulls(puzzle, round.placed);
  const waiting = inTray(puzzle, round);

  const cell = Math.floor(Math.min((width - 20) / (2 * half + 1), 54));
  const box = Math.floor(cell * 0.86);
  const beamW = cell * (2 * half + 1);
  const BEAM_H = 16;
  const stageH = box + BEAM_H + cell * 0.9 + 40;
  const beamTop = box + 14;
  // Squares run left to right; the middle one is the pivot.
  const spotLeft = spot => (spot + half) * cell;

  // The seesaw tips towards the heavier side.
  const tilt = useRef(new Animated.Value(0)).current;
  const target = Math.max(-1, Math.min(1, Math.tanh((right - left) / 10)));
  useEffect(() => {
    Animated.spring(tilt, {
      toValue: target,
      useNativeDriver: true,
      friction: 6,
      tension: 60,
    }).start();
  }, [target, tilt]);
  const rotate = tilt.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-13deg', '13deg'],
  });

  // Save after every change; a finished level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      seesaw: { ...p.seesaw, round: balanced ? null : round },
    }));
  }, [round, balanced, setProgress]);

  // Balanced: stars by tries, coins and the next level, once.
  const ended = useRef(false);
  useEffect(() => {
    if (!balanced || ended.current) return;
    ended.current = true;
    const stars = starsFor(round.tries);
    const coins = winReward(
      false,
      progress.seesaw.levels.stars[level] || 0,
      stars,
    );
    setResult({ stars, coins });
    setProgress(p => {
      const lv = p.seesaw.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return {
        ...p,
        coins: p.coins + coins,
        seesaw: { ...p.seesaw, levels },
      };
    });
    feedback.win();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [balanced]);

  const tapTray = i => {
    if (balanced) return;
    setSelected(selected === i ? null : i);
    setMessage(selected === i ? '' : 'Now tap a spot on the seesaw');
  };

  const tapSpot = spot => {
    if (balanced) return;
    const here = round.placed[spot];
    if (here !== undefined) {
      // Take it back, ready to go somewhere else.
      const res = pickUp(round, spot);
      setRound(res.round);
      setSelected(res.weight);
      setMessage('Now tap another spot');
      feedback.pour();
      return;
    }
    if (selected === null) {
      setMessage('Tap a weight at the bottom first');
      return;
    }
    const res = place(puzzle, round, selected, spot);
    if (!res) return;
    setRound(res.round);
    setSelected(null);
    if (res.wrong) {
      const p = pulls(puzzle, res.round.placed);
      setMessage(
        `Not balanced yet: left ${p.left}, right ${p.right}. Move a weight!`,
      );
      feedback.wrong();
    } else {
      setMessage('');
      feedback.pour();
    }
  };

  const tapFixed = () => {
    setMessage('That weight is fixed');
  };

  const useHint = () => {
    if (balanced) return;
    if (progress.coins < HINT_COST) {
      setMessage(`A hint costs ${HINT_COST} coins`);
      feedback.wrong();
      return;
    }
    const next = hint(puzzle, round);
    if (!next) return;
    setProgress(p => ({ ...p, coins: p.coins - HINT_COST }));
    setRound(next);
    setSelected(null);
    setMessage('Hint: one weight moved to a good spot');
    feedback.bottleDone();
  };

  const restart = () => {
    ended.current = false;
    setResult(null);
    setRound(newRound(level));
    setSelected(null);
    setMessage('');
  };

  const spots = [];
  for (let s = -half; s <= half; s++) if (s !== 0) spots.push(s);
  const fixedAt = spot => fixed.find(f => f.spot === spot);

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
            Make both sides pull the same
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

      <View style={styles.pulls}>
        <View style={[styles.pullBox, { backgroundColor: theme.button }]}>
          <Text style={[styles.pullLabel, { color: theme.muted }]}>Left</Text>
          <Text style={[styles.pullNumber, { color: theme.text }]}>{left}</Text>
        </View>
        <Text style={[styles.equals, { color: theme.text }]}>
          {left === right ? '=' : left > right ? '>' : '<'}
        </Text>
        <View style={[styles.pullBox, { backgroundColor: theme.button }]}>
          <Text style={[styles.pullLabel, { color: theme.muted }]}>Right</Text>
          <Text style={[styles.pullNumber, { color: theme.text }]}>
            {right}
          </Text>
        </View>
      </View>
      <Text style={[shared.message, { color: theme.muted }]}>
        {message ||
          (round.tries ? `Tries: ${round.tries}` : 'Place all the weights')}
      </Text>

      <View style={styles.stageArea}>
        <View style={{ width: beamW, height: stageH }}>
          {/* The middle post. */}
          <View
            style={[
              styles.post,
              {
                left: beamW / 2 - cell * 0.45,
                top: beamTop + BEAM_H - 2,
                borderLeftWidth: cell * 0.45,
                borderRightWidth: cell * 0.45,
                borderBottomWidth: cell * 0.9,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.beam,
              {
                width: beamW,
                top: beamTop,
                height: BEAM_H,
                transform: [{ rotate }],
              },
            ]}
          >
            {spots.map(s => {
              const w = round.placed[s];
              const f = fixedAt(s);
              const label = f
                ? `Fixed weight ${f.weight} at ${s}`
                : w !== undefined
                ? `Weight ${tray[w]} at ${s}`
                : `Spot ${s}`;
              return (
                <Pressable
                  key={s}
                  onPress={() => (f ? tapFixed() : tapSpot(s))}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  style={[
                    styles.spot,
                    {
                      left: spotLeft(s),
                      width: cell,
                      top: -box - 12,
                      height: box + 12 + BEAM_H + 22,
                    },
                  ]}
                >
                  {f ? (
                    <Block
                      weight={f.weight}
                      size={box}
                      fixed
                      style={styles.onBeam}
                    />
                  ) : w !== undefined ? (
                    <Block weight={tray[w]} size={box} style={styles.onBeam} />
                  ) : (
                    <View
                      style={[
                        styles.slot,
                        {
                          width: box,
                          height: box,
                          borderRadius: box * 0.22,
                          opacity: selected !== null ? 0.9 : 0.25,
                        },
                      ]}
                    />
                  )}
                  <Text style={[styles.distance, { color: theme.text }]}>
                    {Math.abs(s)}
                  </Text>
                </Pressable>
              );
            })}
            <View
              pointerEvents="none"
              style={[
                styles.pivot,
                { left: half * cell, width: cell, height: BEAM_H },
              ]}
            />
          </Animated.View>
        </View>
      </View>

      <View style={styles.tray}>
        {waiting.length === 0 ? (
          <Text style={[styles.trayEmpty, { color: theme.muted }]}>
            All weights are on the seesaw
          </Text>
        ) : (
          waiting.map(i => (
            <Pressable
              key={i}
              onPress={() => tapTray(i)}
              accessibilityRole="button"
              accessibilityLabel={`Weight ${tray[i]}`}
              accessibilityState={{ selected: selected === i }}
            >
              <Block
                weight={tray[i]}
                size={Math.min(56, box + 6)}
                selected={selected === i}
              />
            </Pressable>
          ))
        )}
      </View>

      <View style={styles.tools}>
        <HintButton
          label={`Hint 🪙${HINT_COST}`}
          accessibilityLabel="Hint"
          theme={theme}
          onPress={useHint}
          disabled={balanced}
          small
        />
        <Button
          label="Restart"
          theme={theme}
          onPress={restart}
          disabled={!Object.keys(round.placed).length && !round.tries}
          small
        />
      </View>

      {result && (
        <Popup>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              Balanced!
            </Text>
            <PopStars count={result.stars} size={44} />
            <Text style={[shared.winText, { color: theme.text }]}>
              {left} = {right}
              {'  ·  '}
              {round.tries === 0
                ? 'First go!'
                : `${round.tries} ${round.tries === 1 ? 'try' : 'tries'}`}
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
                accessibilityLabel="Replay"
                style={[shared.button, shared.popSecondary]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  Replay
                </Text>
              </Pressable>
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
            </View>
          </View>
        </Popup>
      )}

      {asking && (
        <QuitPopup theme={theme} onQuit={onMenu} onResume={resume} saved />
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

// Seesaw Balance: the levels screen, or a level being played.
export default function Seesaw({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="seesaw"
        title="Seesaw Balance"
        subtitle="Place the weights to balance it"
        rules={seesawRules()}
        levels={progress.seesaw.levels}
        current={
          progress.seesaw.round?.level ?? progress.seesaw.levels.unlocked
        }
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
    pulls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
      marginTop: 10,
    },
    pullBox: {
      minWidth: 96,
      borderRadius: 14,
      paddingVertical: 6,
      paddingHorizontal: 14,
      alignItems: 'center',
    },
    pullLabel: { fontSize: 12, fontWeight: '700' },
    pullNumber: { fontSize: 26, fontWeight: '900', lineHeight: 32 },
    equals: { fontSize: 28, fontWeight: '900' },
    stageArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    beam: {
      position: 'absolute',
      left: 0,
      borderRadius: 8,
      backgroundColor: BEAM,
    },
    pivot: {
      position: 'absolute',
      top: 0,
      backgroundColor: '#e0a21f',
      borderRadius: 8,
    },
    post: {
      position: 'absolute',
      width: 0,
      height: 0,
      borderLeftColor: 'transparent',
      borderRightColor: 'transparent',
      borderBottomColor: '#8d86b0',
    },
    spot: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingBottom: 38,
    },
    onBeam: { marginBottom: 0 },
    slot: {
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: '#ffffff',
    },
    distance: {
      position: 'absolute',
      bottom: 0,
      fontSize: 13,
      fontWeight: '800',
    },
    block: { alignItems: 'center', justifyContent: 'center' },
    blockSelected: { borderWidth: 3, borderColor: '#ffffff', elevation: 6 },
    blockText: { color: '#fff', fontWeight: '900' },
    tray: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 12,
      marginHorizontal: 16,
      minHeight: 64,
      alignItems: 'center',
    },
    trayEmpty: { fontSize: 14, fontWeight: '700' },
    tools: { flexDirection: 'row', gap: 10, marginTop: 12, marginBottom: 12 },
    gold: { color: '#ffd84d' },
    darkText: { color: INK },
  }),
);
