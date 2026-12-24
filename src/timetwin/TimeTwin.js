// Time Twin: walk to the exit with the help of ghosts of your own past walks.
// Plates open doors of the same color while everyone's standing on them.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StatusBar, StyleSheet, View } from 'react-native';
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
import { SettingsPanel } from '../SettingsPage';
import {
  Action,
  CoinsPlus,
  GameSign,
  MoreCoins,
  RoundButton,
} from '../GameTop';
import Ghost from '../ghostmaze/Ghost';
import {
  ghostAt,
  isWon,
  makeGhost,
  makeLevel,
  move,
  newRound,
  occupied,
  openDoors,
  starsFor,
  undo,
} from './logic';
import { skinned } from '../skin';

const INK = '#130a3a';
const ART = {
  logo: require('../art/timetwin/logo.png'),
  hero: require('../art/timetwin/hero.png'),
  exit: require('../art/timetwin/exit.png'),
};
const COLORS = { a: '#ff5d8f', b: '#2fc4f0', c: '#f2b400' };
// The maze walls stay purple in every theme (styles in `skinned` are recolored).
const STONE = {
  backgroundColor: '#8a6fe0',
  borderColor: '#b9a5ff',
  borderBottomColor: '#5a3fb0',
};
const GHOSTS = ['#4f8dff', '#ff7ac0', '#47c96b', '#ff9a3c'];

function timeTwinRules() {
  return [
    ['🏁', 'Walk to the ★ exit. Take one step at a time.'],
    [
      '🔘',
      'Stand on a colored plate to open the door of the same color. The door is open only while someone stands on every plate of that color.',
    ],
    [
      '👻',
      'Tap Make ghost to save your walk. A ghost repeats every step you made, then stands still on its last square.',
    ],
    [
      '🔁',
      'You start again from the beginning, together with your ghosts. Let a ghost hold a plate while you go through the door!',
    ],
    ['⏸', 'Tap Wait to stand still for a step, so a ghost can get into place.'],
    ['↩️', 'Undo takes back your last step. Restart begins the level again.'],
    [
      '⭐',
      'Use as few ghosts as you can. The goal is shown at the top: reach it for 3 ★.',
    ],
  ];
}

// A walker: you, or a ghost.
function Walker({ cell, square, w, color, label, you }) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.walker,
        {
          left: (square % w) * cell,
          top: Math.floor(square / w) * cell,
          width: cell,
          height: cell,
        },
      ]}
    >
      {you ? (
        <Image
          source={ART.hero}
          style={{ width: cell * 0.76, height: cell }}
          resizeMode="contain"
        />
      ) : (
        <>
          <Ghost size={cell * 0.9} color={color} />
          <View style={[styles.ghostTag, { backgroundColor: color }]}>
            <Text style={styles.ghostNum}>{label}</Text>
          </View>
        </>
      )}
    </View>
  );
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const puzzle = useMemo(() => makeLevel(level), [level]);
  const { w, h, cells, par, maxGhosts } = puzzle;
  const saved =
    progress.timetwin.round?.level === level ? progress.timetwin.round : null;
  const [round, setRound] = useState(() => saved ?? newRound(level));
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const [showCoins, setShowCoins] = useState(false);
  const won = isWon(puzzle, round);
  const tick = round.path.length - 1;
  const here = round.path[tick];

  const cell = Math.floor(
    Math.min(
      (width - 40) / w,
      (height - insets.top - insets.bottom - 490) / h,
      60,
    ),
  );

  // Save after every change; a finished level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      timetwin: { ...p.timetwin, round: won ? null : round },
    }));
  }, [round, won, setProgress]);

  // Reached the exit: stars by ghosts used, coins and the next level, once.
  const ended = useRef(false);
  useEffect(() => {
    if (!won || ended.current) return;
    ended.current = true;
    const stars = starsFor(round.ghosts.length, par);
    const coins = winReward(
      false,
      progress.timetwin.levels.stars[level] || 0,
      stars,
    );
    setResult({ stars, coins });
    setProgress(p => {
      const lv = p.timetwin.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return {
        ...p,
        coins: p.coins + coins,
        timetwin: { ...p.timetwin, levels },
      };
    });
    feedback.win();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won]);

  const step = dir => {
    if (won) return;
    const res = move(puzzle, round, dir);
    if (res.result === 'wall') {
      feedback.wrong();
      return;
    }
    if (res.result === 'door') {
      setMessage('The door is shut. Someone must stand on its plate!');
      feedback.wrong();
      return;
    }
    setRound(res.round);
    setMessage('');
    if (res.result === 'moved') feedback.pour();
  };

  const saveGhost = () => {
    const next = makeGhost(puzzle, round);
    if (!next) {
      setMessage(
        round.path.length < 2
          ? 'Take a step first, then make a ghost'
          : `You can only have ${maxGhosts} ghosts`,
      );
      feedback.wrong();
      return;
    }
    setRound(next);
    setMessage(
      `Ghost ${next.ghosts.length} saved! Walk again, with your ghost${
        next.ghosts.length > 1 ? 's' : ''
      }.`,
    );
    feedback.bottleDone();
  };

  const back = () => {
    const next = undo(round);
    if (next !== round) {
      setRound(next);
      setMessage('');
    }
  };

  const restart = () => {
    ended.current = false;
    setResult(null);
    setRound(newRound(level));
    setMessage('');
  };

  const open = openDoors(puzzle, round);
  const occ = occupied(round, tick, here);
  const canUndo = round.path.length > 1 || round.ghosts.length > 0;
  const gw = cell * w;
  const gh = cell * h;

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
        <CoinsPlus coins={progress.coins} onPlus={() => setShowCoins(true)} />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => setShowSettings(true)}
        />
      </View>
      <GameSign title={`Level ${level}`} />
      <View style={[styles.pill, styles.namePill]}>
        <Ghost size={28} color="#c9b0ff" />
        <Text style={styles.name}>Time Twin</Text>
      </View>
      <View style={[styles.pill, styles.runPill]}>
        <Text style={styles.runText}>
          Run {round.ghosts.length + 1} · Ghosts{' '}
          <Text style={styles.gold}>
            {round.ghosts.length}/{maxGhosts}
          </Text>
        </Text>
      </View>
      <View style={[styles.pill, styles.tip]}>
        <Text style={styles.tipText}>
          {message || (
            <>
              Walk to the <Text style={styles.gold}>★</Text> Exit!
            </>
          )}
        </Text>
        <Text style={styles.goal}>
          Goal: {par} ghost{par > 1 ? 's' : ''} or fewer
        </Text>
      </View>

      <View style={styles.gridArea}>
        <View style={styles.frame}>
          <View style={[styles.grid, { width: gw, height: gh }]}>
            {cells.map((ch, i) => {
              const left = (i % w) * cell;
              const top = Math.floor(i / w) * cell;
              const base = { left, top, width: cell, height: cell };
              if (ch === '#')
                return (
                  <View key={i} style={[styles.square, base]}>
                    <View style={[styles.stone, STONE]}>
                      <View style={styles.stoneShine} />
                    </View>
                  </View>
                );
              const lower = ch >= 'a' && ch <= 'z';
              const door = ch >= 'A' && ch <= 'Z' && ch !== 'S' && ch !== 'E';
              const color = COLORS[ch.toLowerCase()];
              const pressed = lower && occ.has(i);
              const doorIsOpen = door && open.has(ch);
              return (
                <View key={i} style={[styles.square, base, styles.floor]}>
                  <View style={styles.floorDot} />
                  {ch === 'E' && (
                    <Image
                      source={ART.exit}
                      style={{ width: cell * 0.94, height: cell }}
                      resizeMode="contain"
                    />
                  )}
                  {ch === 'S' && (
                    <View
                      style={[
                        styles.startMark,
                        {
                          width: cell * 0.6,
                          height: cell * 0.6,
                          borderRadius: cell * 0.3,
                        },
                      ]}
                    />
                  )}
                  {lower && (
                    <View
                      accessibilityLabel={`${ch.toUpperCase()} plate${
                        pressed ? ', pressed' : ''
                      }`}
                      style={[
                        styles.plate,
                        {
                          width: cell * 0.62,
                          height: cell * 0.62,
                          borderRadius: cell * 0.31,
                          borderColor: color,
                          backgroundColor: pressed ? color : color + '55',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.plateText,
                          {
                            fontSize: cell * 0.3,
                            color: pressed ? '#fff' : color,
                          },
                        ]}
                      >
                        {ch.toUpperCase()}
                      </Text>
                    </View>
                  )}
                  {door && (
                    <View
                      accessibilityLabel={`${ch} door, ${
                        doorIsOpen ? 'open' : 'shut'
                      }`}
                      style={[
                        styles.door,
                        doorIsOpen
                          ? {
                              borderColor: color,
                              backgroundColor: color + '33',
                            }
                          : { borderColor: color, backgroundColor: color },
                      ]}
                    >
                      <Text
                        style={[
                          styles.doorText,
                          {
                            fontSize: cell * 0.34,
                            color: doorIsOpen ? color : '#fff',
                          },
                        ]}
                      >
                        {ch}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
            {/* The dotted path each ghost will walk. */}
            {round.ghosts.map((g, gi) =>
              g.map((sq, k) =>
                k === 0 || k === g.length - 1 ? null : (
                  <View
                    key={`t-${gi}-${k}`}
                    pointerEvents="none"
                    style={[
                      styles.dot,
                      {
                        left: (sq % w) * cell + cell / 2 - 3,
                        top: Math.floor(sq / w) * cell + cell / 2 - 3,
                        backgroundColor: GHOSTS[gi % GHOSTS.length],
                      },
                    ]}
                  />
                ),
              ),
            )}
            {round.ghosts.map((g, gi) => (
              <Walker
                key={`g-${gi}`}
                cell={cell}
                w={w}
                square={ghostAt(g, tick)}
                color={GHOSTS[gi % GHOSTS.length]}
                label={gi + 1}
              />
            ))}
            <Walker cell={cell} w={w} square={here} you />
          </View>
        </View>
      </View>

      <View style={styles.controls}>
        <View style={styles.pad}>
          <View style={styles.padRow}>
            <View style={styles.padGap} />
            <PadButton label="Up" glyph="▲" onPress={() => step('U')} />
            <View style={styles.padGap} />
          </View>
          <View style={styles.padRow}>
            <PadButton label="Left" glyph="◀" onPress={() => step('L')} />
            <PadButton
              label="Wait"
              glyph="Wait"
              small
              onPress={() => step('W')}
            />
            <PadButton label="Right" glyph="▶" onPress={() => step('R')} />
          </View>
          <View style={styles.padRow}>
            <View style={styles.padGap} />
            <PadButton label="Down" glyph="▼" onPress={() => step('D')} />
            <View style={styles.padGap} />
          </View>
        </View>
        <View style={styles.actions}>
          <Pressable
            onPress={saveGhost}
            accessibilityRole="button"
            accessibilityLabel="Make ghost"
            style={({ pressed }) => [
              styles.ghostButton,
              pressed && styles.pressed,
            ]}
          >
            <Ghost size={26} color="#ffd1e3" />
            <Text style={styles.ghostButtonText}>Make Ghost</Text>
          </Pressable>
          <View style={styles.actionRow}>
            <Action
              row
              icon="undo"
              label="Undo"
              name="Undo"
              color="#0a4597"
              edge="#8fd0ff"
              onPress={back}
              disabled={!canUndo}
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
              disabled={!canUndo}
            />
          </View>
        </View>
      </View>

      {result && (
        <Popup>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              You made it!
            </Text>
            <PopStars count={result.stars} size={44} />
            <Text style={[shared.winText, { color: theme.text }]}>
              {round.ghosts.length === 0
                ? 'No ghosts needed'
                : `${round.ghosts.length} ghost${
                    round.ghosts.length > 1 ? 's' : ''
                  } used`}
              {'  ·  '}goal {par}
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

      {showCoins && (
        <MoreCoins
          theme={theme}
          setProgress={setProgress}
          onClose={() => setShowCoins(false)}
        />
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

function PadButton({ label, glyph, small, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.padButton, pressed && styles.padDown]}
    >
      <Text style={[styles.padText, small && styles.padTextSmall]}>
        {glyph}
      </Text>
    </Pressable>
  );
}

// Time Twin: the levels screen, or a level being played.
export default function TimeTwin({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="timetwin"
        title="Time Twin"
        subtitle="Team up with your past self"
        rules={timeTwinRules()}
        levels={progress.timetwin.levels}
        current={
          progress.timetwin.round?.level ?? progress.timetwin.levels.unlocked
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
    runPill: { marginTop: 5, paddingHorizontal: 20, paddingVertical: 2 },
    runText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
    tip: {
      alignItems: 'center',
      marginTop: 5,
      maxWidth: '94%',
      paddingHorizontal: 16,
      paddingVertical: 3,
    },
    tipText: {
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '800',
      textAlign: 'center',
    },
    goal: { color: '#cfe8ff', fontSize: 11, fontWeight: '700' },
    gridArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    frame: {
      padding: 7,
      borderRadius: 20,
      borderWidth: 3,
      borderColor: '#7fd8ff',
      backgroundColor: '#0d2f6b',
      elevation: 6,
    },
    grid: {},
    square: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    floor: { backgroundColor: '#123a78' },
    floorDot: {
      position: 'absolute',
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: 'rgba(110,200,255,0.5)',
    },
    stone: {
      position: 'absolute',
      top: 0.5,
      left: 0.5,
      right: 0.5,
      bottom: 0.5,
      borderRadius: 9,
      borderWidth: 1,
      borderBottomWidth: 4,
    },
    stoneShine: {
      marginTop: 4,
      marginLeft: 6,
      width: '40%',
      height: 4,
      borderRadius: 2,
      backgroundColor: 'rgba(255,255,255,0.4)',
    },
    plate: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 3,
    },
    plateText: { fontWeight: '900' },
    door: {
      position: 'absolute',
      left: 3,
      right: 3,
      top: 3,
      bottom: 3,
      borderRadius: 6,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    doorText: { fontWeight: '900' },
    walker: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    ghostTag: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      minWidth: 15,
      borderRadius: 8,
      alignItems: 'center',
    },
    ghostNum: { color: '#fff', fontSize: 10, fontWeight: '900' },
    dot: {
      position: 'absolute',
      width: 6,
      height: 6,
      borderRadius: 3,
      opacity: 0.55,
    },
    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 18,
      marginTop: 8,
      marginBottom: 12,
    },
    pad: { gap: 3 },
    padRow: { flexDirection: 'row', gap: 3 },
    padGap: { width: 56, height: 50 },
    padButton: {
      width: 56,
      height: 50,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0a4597',
      borderWidth: 2,
      borderColor: '#8fd0ff',
      borderBottomWidth: 4,
    },
    padDown: { backgroundColor: '#1c6fd6' },
    padText: { color: '#ffffff', fontSize: 22, fontWeight: '900' },
    padTextSmall: { fontSize: 13 },
    actions: { gap: 7, width: 160 },
    actionRow: { flexDirection: 'row' },
    ghostButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: '#f23d85',
      borderRadius: 18,
      borderWidth: 2,
      borderColor: '#ffa8cb',
      paddingVertical: 9,
    },
    pressed: { opacity: 0.8 },
    ghostButtonText: { fontSize: 16, fontWeight: '900', color: '#ffffff' },
    gold: { color: '#ffd84d' },
    darkText: { color: INK },
  }),
);
