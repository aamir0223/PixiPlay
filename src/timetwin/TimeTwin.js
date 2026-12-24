// Time Twin: walk to the exit with the help of ghosts of your own past walks.
// Plates open doors of the same color while everyone's standing on them.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { NAVY } from '../premium';
import { skinned } from '../skin';

const FLOOR = '#f3f0ff';
const WALL = '#2b1d5c';
const INK = '#130a3a';
const PLAYER = '#6a3df0';
const COLORS = { a: '#ff5d8f', b: '#2fc4f0', c: '#f2b400' };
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
function Walker({ cell, square, w, color, ghost, label, you }) {
  const size = cell * (you ? 0.74 : 0.66);
  return (
    <View
      pointerEvents="none"
      style={[
        styles.walker,
        {
          left: (square % w) * cell + (cell - size) / 2,
          top: Math.floor(square / w) * cell + (cell - size) / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: ghost ? 0.7 : 1,
          borderColor: ghost ? '#ffffff' : '#ffffff',
        },
      ]}
    >
      {you ? (
        <View style={styles.eyes}>
          <View style={styles.eye} />
          <View style={styles.eye} />
        </View>
      ) : (
        <Text style={[styles.ghostNum, { fontSize: cell * 0.3 }]}>{label}</Text>
      )}
    </View>
  );
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useWindowDimensions();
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
  const won = isWon(puzzle, round);
  const tick = round.path.length - 1;
  const here = round.path[tick];

  const cell = Math.floor(
    Math.min(
      (width - 24) / w,
      (height - insets.top - insets.bottom - 430) / h,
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
            Goal: {par} ghost{par > 1 ? 's' : ''} or fewer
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

      <Text style={[styles.runText, { color: theme.text }]}>
        Run {round.ghosts.length + 1} · Ghosts {round.ghosts.length}/{maxGhosts}
      </Text>
      <Text style={[shared.message, { color: theme.muted }]}>
        {message || 'Walk to the ★ exit'}
      </Text>

      <View style={styles.gridArea}>
        <View style={[styles.grid, { width: gw, height: gh }]}>
          {cells.map((ch, i) => {
            const left = (i % w) * cell;
            const top = Math.floor(i / w) * cell;
            const base = { left, top, width: cell, height: cell };
            if (ch === '#')
              return (
                <View
                  key={i}
                  style={[styles.square, base, { backgroundColor: WALL }]}
                />
              );
            const lower = ch >= 'a' && ch <= 'z';
            const door = ch >= 'A' && ch <= 'Z' && ch !== 'S' && ch !== 'E';
            const color = COLORS[ch.toLowerCase()];
            const pressed = lower && occ.has(i);
            const doorIsOpen = door && open.has(ch);
            return (
              <View
                key={i}
                style={[styles.square, base, { backgroundColor: FLOOR }]}
              >
                {ch === 'E' && (
                  <Text style={[styles.exit, { fontSize: cell * 0.7 }]}>★</Text>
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
                        backgroundColor: pressed ? color : color + '33',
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
                        ? { borderColor: color, backgroundColor: color + '22' }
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
              ghost
            />
          ))}
          <Walker cell={cell} w={w} square={here} color={PLAYER} you />
        </View>
      </View>

      <View style={styles.controls}>
        <View style={styles.pad}>
          <View style={styles.padRow}>
            <View style={styles.padGap} />
            <PadButton
              label="Up"
              glyph="▲"
              theme={theme}
              onPress={() => step('U')}
            />
            <View style={styles.padGap} />
          </View>
          <View style={styles.padRow}>
            <PadButton
              label="Left"
              glyph="◀"
              theme={theme}
              onPress={() => step('L')}
            />
            <PadButton
              label="Wait"
              glyph="Wait"
              small
              theme={theme}
              onPress={() => step('W')}
            />
            <PadButton
              label="Right"
              glyph="▶"
              theme={theme}
              onPress={() => step('R')}
            />
          </View>
          <View style={styles.padRow}>
            <View style={styles.padGap} />
            <PadButton
              label="Down"
              glyph="▼"
              theme={theme}
              onPress={() => step('D')}
            />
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
              { opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Text style={styles.ghostButtonText}>Make ghost</Text>
          </Pressable>
          <Button
            label="Undo"
            theme={theme}
            onPress={back}
            disabled={!canUndo}
            small
          />
          <Button
            label="Restart"
            theme={theme}
            onPress={restart}
            disabled={!canUndo}
            small
          />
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

function PadButton({ label, glyph, small, theme, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.padButton,
        { backgroundColor: pressed ? NAVY.gold : theme.button },
      ]}
    >
      <Text
        style={[
          styles.padText,
          small && styles.padTextSmall,
          { color: theme.text },
        ]}
      >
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
    runText: { fontSize: 17, fontWeight: '700', marginTop: 8 },
    gridArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    grid: {},
    square: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 0.5,
      borderColor: '#d8d0f0',
    },
    exit: { color: '#f2b400', fontWeight: '900' },
    startMark: { borderWidth: 2, borderColor: '#cfc6ee' },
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
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    eyes: { flexDirection: 'row', gap: 5 },
    eye: { width: 5, height: 7, borderRadius: 3, backgroundColor: '#fff' },
    ghostNum: { color: '#fff', fontWeight: '900' },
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
    pad: { gap: 4 },
    padRow: { flexDirection: 'row', gap: 4 },
    padGap: { width: 52, height: 52 },
    padButton: {
      width: 52,
      height: 52,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    padText: { fontSize: 22, fontWeight: '800' },
    padTextSmall: { fontSize: 13 },
    actions: { gap: 8, alignItems: 'stretch', width: 132 },
    ghostButton: {
      backgroundColor: '#ff5d8f',
      borderRadius: 14,
      paddingVertical: 14,
      alignItems: 'center',
    },
    ghostButtonText: { fontSize: 16, fontWeight: '800', color: INK },
    gold: { color: '#ffd84d' },
    darkText: { color: INK },
  }),
);
