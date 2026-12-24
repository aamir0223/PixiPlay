// Word Search: slide a finger over the letters of a hidden word.
// You can also tap the first letter, then tap the last one.
// Wrong tries cost stars but never end the level.
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { useScreenSize } from '../screen';
import { Text } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { HINT_COST, winReward } from '../coins';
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
import { HintsContext } from '../hints';
import {
  hint,
  isDone,
  lineTo,
  makeLevel,
  newRound,
  select,
  starsFor,
} from './logic';
import { skinned } from '../skin';

const PANEL = '#e6f5ff';
const INK = '#0b2a66';
// A picture for each word list.
const ICONS = {
  Animals: '🐾',
  Fruits: '🍎',
  Colors: '🎨',
  Nature: '🌳',
  Food: '🍔',
  'At school': '✏️',
  'Toys and fun': '🧸',
  'Around town': '🏠',
};
const SELECTING = '#ffe066';
// One color for each found word.
const WORD_COLORS = [
  '#ff9fbf',
  '#86d4ff',
  '#a6e88a',
  '#ffcf6b',
  '#c9b0ff',
  '#ffab7a',
  '#74e9cf',
  '#f79be4',
  '#aab8ff',
  '#ffb3b3',
];

// A rounded bar behind the letters of a line of squares.
function Pill({ cells, size, cell, color }) {
  const a = cells[0];
  const b = cells[cells.length - 1];
  const ax = ((a % size) + 0.5) * cell;
  const ay = (Math.floor(a / size) + 0.5) * cell;
  const bx = ((b % size) + 0.5) * cell;
  const by = (Math.floor(b / size) + 0.5) * cell;
  const length = Math.hypot(bx - ax, by - ay) + cell * 0.86;
  const h = cell * 0.8;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: (ax + bx) / 2 - length / 2,
        top: (ay + by) / 2 - h / 2,
        width: length,
        height: h,
        borderRadius: h / 2,
        backgroundColor: color,
        borderWidth: 2,
        borderColor: '#ffffff',
        transform: [{ rotate: `${Math.atan2(by - ay, bx - ax)}rad` }],
      }}
    />
  );
}

// A tiny word search for the How to play popup: FOX is hidden across.
function ExampleGrid() {
  const rows = ['SUN', 'FOX', 'PIG'];
  const cell = 30;
  return (
    <View style={[styles.exGrid, { width: cell * 3, height: cell * 3 }]}>
      <Pill cells={[3, 4, 5]} size={3} cell={cell} color={WORD_COLORS[0]} />
      {rows
        .join('')
        .split('')
        .map((ch, i) => (
          <View
            key={i}
            style={[
              styles.exCell,
              {
                left: (i % 3) * cell,
                top: Math.floor(i / 3) * cell,
                width: cell,
                height: cell,
              },
            ]}
          >
            <Text style={styles.exLetter}>{ch}</Text>
          </View>
        ))}
    </View>
  );
}

function wordSearchRules() {
  return [
    ['🔎', 'Find all the hidden words in the grid of letters.'],
    [
      '👆',
      'Put your finger on the first letter of a word and slide to its last letter.',
    ],
    <ExampleGrid key="example" />,
    [
      '↔️',
      'Words go left to right and top to bottom. Later levels also go diagonally and backwards!',
    ],
    [
      '📋',
      'The words to find are listed under the grid. Found words get a green tick.',
    ],
    ['👉', 'Or tap the first letter, then tap the last letter.'],
    ['❌', 'A wrong try is a mistake. Up to 2 mistakes = 3 ★.'],
    ['💡', 'Stuck? A hint puts a ring on the first letter of a hidden word.'],
  ];
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const puzzle = useMemo(() => makeLevel(level), [level]);
  const { size, grid, words } = puzzle;
  const saved =
    progress.wordsearch.round?.level === level
      ? progress.wordsearch.round
      : null;
  const [round, setRound] = useState(() => saved ?? newRound(level));
  // The squares being selected, and the first square of a tap-tap selection.
  const [sel, setSel] = useState([]);
  const [anchor, setAnchor] = useState(null);
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const [showCoins, setShowCoins] = useState(false);
  const hints = useContext(HintsContext);
  const done = isDone(round, puzzle);

  const cell = Math.floor(
    Math.min(
      (width - 36) / size,
      (height - insets.top - insets.bottom - 420) / size,
      62,
    ),
  );
  const gridPx = cell * size;

  // Save after every change; a finished level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      wordsearch: { ...p.wordsearch, round: done ? null : round },
    }));
  }, [round, done, setProgress]);

  // Solved: stars by mistakes, coins and the next level, once.
  const ended = useRef(false);
  useEffect(() => {
    if (!done || ended.current) return;
    ended.current = true;
    const stars = starsFor(round.mistakes);
    const coins = winReward(
      false,
      progress.wordsearch.levels.stars[level] || 0,
      stars,
    );
    setResult({ stars, coins });
    setProgress(p => {
      const lv = p.wordsearch.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return {
        ...p,
        coins: p.coins + coins,
        wordsearch: { ...p.wordsearch, levels },
      };
    });
    feedback.win();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // Touch: slide to select, or tap two squares.
  const drag = useRef({ start: null, cells: [] });
  const cellAt = e => {
    const { locationX, locationY } = e.nativeEvent;
    const c = Math.min(size - 1, Math.max(0, Math.floor(locationX / cell)));
    const r = Math.min(size - 1, Math.max(0, Math.floor(locationY / cell)));
    return r * size + c;
  };
  const onGrant = e => {
    if (done) return;
    const p = cellAt(e);
    const start = anchor ?? p;
    drag.current = { start, cells: lineTo(size, start, p) };
    setSel(drag.current.cells);
  };
  const onMove = e => {
    if (done || drag.current.start === null) return;
    const cells = lineTo(size, drag.current.start, cellAt(e));
    drag.current.cells = cells;
    setSel(cells);
  };
  const onRelease = () => {
    const { start, cells } = drag.current;
    drag.current = { start: null, cells: [] };
    if (done || start === null) return;
    if (cells.length < 2) {
      // Just a tap: pick the first square, or let go of it.
      if (anchor === null) {
        setAnchor(start);
        setSel([start]);
        setMessage('Now tap the last letter');
      } else {
        setAnchor(null);
        setSel([]);
        setMessage('');
      }
      return;
    }
    setAnchor(null);
    setSel([]);
    const res = select(round, puzzle, cells);
    setRound(res.round);
    if (res.result === 'found') {
      setMessage(`Found ${words[res.word].word}!`);
      feedback.bottleDone();
    } else if (res.result === 'again') {
      setMessage(`${words[res.word].word} is already found`);
    } else {
      setMessage(`Not a word here! Mistakes: ${res.round.mistakes}`);
      feedback.wrong();
    }
  };

  const useHint = () => {
    if (done) return;
    if (progress.coins < HINT_COST) {
      setMessage(`A hint costs ${HINT_COST} coins`);
      feedback.wrong();
      return;
    }
    const res = hint(round, puzzle);
    if (!res) {
      setMessage('Every hidden word already has a hint');
      return;
    }
    setProgress(p => ({ ...p, coins: p.coins - HINT_COST }));
    setRound(res.round);
    setMessage('Hint: look at the ringed letter');
    feedback.bottleDone();
  };

  const restart = () => {
    ended.current = false;
    setResult(null);
    setRound(newRound(level));
    setSel([]);
    setAnchor(null);
    setMessage('');
  };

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
        <GameSign title={`Level ${level}`} />
        <CoinsPlus coins={progress.coins} onPlus={() => setShowCoins(true)} />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => setShowSettings(true)}
        />
      </View>
      <View style={[styles.pill, styles.themePill]}>
        <Text style={styles.themeText}>
          {ICONS[puzzle.theme] ?? '🔤'} {puzzle.theme} · {words.length} words
        </Text>
      </View>

      <View style={[styles.pill, styles.mistakePill]}>
        <Text style={styles.mistakes}>
          {round.mistakes ? '❌' : '✅'} Mistakes:{' '}
          <Text style={round.mistakes ? styles.red : styles.gold}>
            {round.mistakes}
          </Text>
        </Text>
      </View>
      <View style={[styles.pill, styles.tip]}>
        <Text style={styles.tipText}>
          {message || 'ℹ️ Slide over the letters of a word'}
        </Text>
      </View>

      <View style={styles.frame}>
        <View
          accessibilityLabel="Letter grid"
          accessibilityHint="Slide over the letters of a word, or tap its first and last letter"
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={onGrant}
          onResponderMove={onMove}
          onResponderRelease={onRelease}
          style={[styles.grid, { width: gridPx, height: gridPx }]}
        >
          {round.found.map(i => (
            <Pill
              key={words[i].word}
              cells={words[i].cells}
              size={size}
              cell={cell}
              color={WORD_COLORS[i % WORD_COLORS.length]}
            />
          ))}
          {sel.length > 0 && (
            <Pill cells={sel} size={size} cell={cell} color={SELECTING} />
          )}
          {round.hints
            .filter(i => !round.found.includes(i))
            .map(i => {
              const first = words[i].cells[0];
              return (
                <View
                  key={`hint-${i}`}
                  pointerEvents="none"
                  style={[
                    styles.ring,
                    {
                      left: (first % size) * cell + 2,
                      top: Math.floor(first / size) * cell + 2,
                      width: cell - 4,
                      height: cell - 4,
                      borderRadius: (cell - 4) / 2,
                    },
                  ]}
                />
              );
            })}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {grid.split('').map((ch, i) => (
              <View
                key={i}
                style={[
                  styles.letterBox,
                  {
                    left: (i % size) * cell,
                    top: Math.floor(i / size) * cell,
                    width: cell,
                    height: cell,
                  },
                ]}
              >
                <Text style={[styles.letter, { fontSize: cell * 0.5 }]}>
                  {ch}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.wordList}>
        {words.map((w, i) => {
          const found = round.found.includes(i);
          return (
            <View
              key={w.word}
              accessibilityLabel={`${w.word}${found ? ', found' : ''}`}
              style={[styles.pill, styles.chip]}
            >
              <View style={[styles.tick, found && styles.tickOn]}>
                <Text style={styles.tickText}>{found ? '✓' : ''}</Text>
              </View>
              <Text style={styles.chipText}>{w.word}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.tools}>
        {hints && (
          <Action
            row
            icon="hint"
            label={`Hint 🪙${HINT_COST}`}
            name="Hint"
            color="#8b3fe0"
            edge="#d4a8ff"
            onPress={useHint}
            disabled={done}
          />
        )}
        <Action
          row
          icon="restart"
          label="Restart"
          name="Restart"
          color="#1677e0"
          edge="#8fd0ff"
          onPress={restart}
          disabled={
            !round.found.length && !round.mistakes && !round.hints.length
          }
        />
      </View>

      {result && (
        <Popup>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              All words found!
            </Text>
            <PopStars count={result.stars} size={44} />
            <Text style={[shared.winText, { color: theme.text }]}>
              {round.mistakes === 0
                ? 'No mistakes!'
                : `${round.mistakes} mistake${round.mistakes > 1 ? 's' : ''}`}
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

// Word Search: the levels screen, or a level being played.
export default function WordSearch({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="wordsearch"
        title="Word Search"
        subtitle="Find the hidden words"
        rules={wordSearchRules()}
        levels={progress.wordsearch.levels}
        current={
          progress.wordsearch.round?.level ??
          progress.wordsearch.levels.unlocked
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
    pill: {
      borderRadius: 22,
      backgroundColor: 'rgba(8,45,110,0.92)',
      borderWidth: 2,
      borderColor: '#6fb8f0',
    },
    themePill: { marginTop: 2, paddingHorizontal: 16, paddingVertical: 2 },
    themeText: { color: '#ffffff', fontSize: 14, fontWeight: '900' },
    mistakePill: { marginTop: 10, paddingHorizontal: 26, paddingVertical: 4 },
    mistakes: { color: '#ffffff', fontSize: 19, fontWeight: '900' },
    red: { color: '#ff8a8a' },
    tip: {
      marginTop: 10,
      maxWidth: '94%',
      paddingHorizontal: 16,
      paddingVertical: 4,
    },
    tipText: {
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '800',
      textAlign: 'center',
    },
    frame: {
      marginTop: 12,
      padding: 5,
      borderRadius: 20,
      borderWidth: 3,
      borderColor: '#7fd8ff',
      backgroundColor: PANEL,
      elevation: 6,
    },
    grid: {
      backgroundColor: PANEL,
      borderRadius: 12,
      overflow: 'hidden',
    },
    letterBox: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    letter: { fontWeight: '900', color: INK },
    ring: {
      position: 'absolute',
      borderWidth: 3,
      borderColor: '#ff3d7f',
    },
    wordList: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 8,
      marginTop: 14,
      marginHorizontal: 16,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      paddingVertical: 5,
      paddingLeft: 7,
      paddingRight: 14,
    },
    tick: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: '#8fd0ff',
      alignItems: 'center',
      justifyContent: 'center',
    },
    tickOn: { backgroundColor: '#3cbc25', borderColor: '#c8ffb0' },
    tickText: { color: '#ffffff', fontSize: 12, fontWeight: '900' },
    chipText: {
      color: '#ffffff',
      fontSize: 15,
      fontWeight: '900',
      letterSpacing: 0.5,
    },
    tools: {
      flexDirection: 'row',
      gap: 12,
      alignSelf: 'stretch',
      paddingHorizontal: 40,
      marginTop: 'auto',
      marginBottom: 16,
    },
    exGrid: { backgroundColor: PANEL, borderRadius: 6, overflow: 'hidden' },
    exCell: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    exLetter: { fontSize: 16, fontWeight: '900', color: INK },
    gold: { color: '#ffd84d' },
    darkText: { color: INK },
  }),
);
