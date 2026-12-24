// Crossword: read the clue, type the answer. Words cross on shared letters.
// Tap a square to pick a word; tap it again to switch Across / Down.
// Mistakes cost stars but never end the level.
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
  enter,
  isDone,
  makeLevel,
  newRound,
  starsFor,
  wordDone,
  wordsAt,
} from './logic';
import { skinned } from '../skin';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const SQUARE = '#f3f0ff';
const INK = '#0b2a66';
const GOLD = '#ffc61a';

// A tiny solved crossword for the How to play popup: CAT across, COW down.
function ExampleCrossword({ theme }) {
  const rows = ['CAT', 'O..', 'W..'];
  const cell = 30;
  return (
    <View style={styles.exRow}>
      <View style={{ width: cell * 3, height: cell * 3 }}>
        {rows
          .join('')
          .split('')
          .map((ch, i) =>
            ch === '.' ? null : (
              <View
                key={i}
                style={[
                  styles.exCell,
                  {
                    left: (i % 3) * cell,
                    top: Math.floor(i / 3) * cell,
                    width: cell - 2,
                    height: cell - 2,
                  },
                ]}
              >
                {i === 0 && <Text style={styles.exNum}>1</Text>}
                <Text style={styles.exLetter}>{ch}</Text>
              </View>
            ),
          )}
      </View>
      <Text style={[styles.exClue, { color: theme.text }]}>
        1 Across: A pet that says meow{'\n'}1 Down: Farm animal that gives milk
      </Text>
    </View>
  );
}

function crosswordRules(theme) {
  return [
    ['🎯', 'Fill the white squares with letters to make words.'],
    ['💬', 'Each word has a clue. Read the clue and guess the word.'],
    [
      '➡️',
      'ACROSS words go from left to right. DOWN words go from top to bottom.',
    ],
    ['✖️', 'Words cross: one letter can be part of two words.'],
    ['✅', 'Like this: CAT goes across, COW goes down. They share the C.'],
    <ExampleCrossword key="example" theme={theme} />,
    [
      '👆',
      'Tap a square to pick a word. Tap it again to switch Across and Down.',
    ],
    ['⌨️', 'Type the letters with the keyboard at the bottom.'],
    ['◀▶', 'Use the arrows next to the clue to go to the other words.'],
    ['❌', 'A wrong letter is a mistake and is not placed. No mistakes = 3 ★.'],
    ['💡', 'Stuck? Solve the crossing words first: they give you letters!'],
  ];
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const puzzle = useMemo(() => makeLevel(level), [level]);
  const { rows, cols, solution, words } = puzzle;
  const saved =
    progress.crossword.round?.level === level ? progress.crossword.round : null;
  const [round, setRound] = useState(() => saved ?? newRound(level));
  // The chosen square and the word it is in (index into words).
  const [sel, setSel] = useState(() => {
    const start = saved ?? newRound(level);
    const w = Math.max(
      0,
      words.findIndex(x => !wordDone(start.cells, x)),
    );
    return {
      cell:
        words[w].cells.find(i => start.cells[i] === '_') ?? words[w].cells[0],
      word: w,
    };
  });
  const [wrongAt, setWrongAt] = useState(-1);
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const [showCoins, setShowCoins] = useState(false);
  const hints = useContext(HintsContext);
  const done = isDone(round.cells);
  const word = words[sel.word];

  const keyW = Math.floor((Math.min(width, 440) - 24) / 10) - 4;
  const cell = Math.floor(
    Math.min(
      (width - 24) / cols,
      (height - insets.top - insets.bottom - 470) / rows,
      50,
    ),
  );

  // Save after every change; a finished level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      crossword: { ...p.crossword, round: done ? null : round },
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
      progress.crossword.levels.stars[level] || 0,
      stars,
    );
    setResult({ stars, coins });
    setProgress(p => {
      const lv = p.crossword.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return {
        ...p,
        coins: p.coins + coins,
        crossword: { ...p.crossword, levels },
      };
    });
    feedback.win();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  useEffect(() => {
    if (wrongAt < 0) return;
    const t = setTimeout(() => setWrongAt(-1), 600);
    return () => clearTimeout(t);
  }, [wrongAt]);

  // Picks a word, on its first empty square.
  const goToWord = (w, cells = round.cells) => {
    setSel({
      cell: words[w].cells.find(i => cells[i] === '_') ?? words[w].cells[0],
      word: w,
    });
    setMessage('');
  };

  const tapSquare = i => {
    const here = wordsAt(words, i).map(w => words.indexOf(w));
    if (i === sel.cell && here.length > 1) {
      // Same square again: switch between its Across and Down words.
      setSel({ cell: i, word: here.find(w => w !== sel.word) });
    } else {
      const sameDir = here.find(w => words[w].dir === word.dir);
      setSel({ cell: i, word: sameDir ?? here[0] });
    }
    setMessage('');
  };

  const typeLetter = L => {
    if (done) return;
    // A filled square is already right: type into the word's next empty square.
    const i =
      round.cells[sel.cell] === '_'
        ? sel.cell
        : word.cells.find(j => round.cells[j] === '_');
    if (i === undefined) return;
    const res = enter(round, solution, i, L);
    setRound(res.round);
    if (res.mistake) {
      setSel({ ...sel, cell: i });
      setWrongAt(i);
      setMessage(`${L} is not right here! Mistakes: ${res.round.mistakes}`);
      feedback.wrong();
      return;
    }
    setMessage('');
    const cells = res.round.cells;
    const nextInWord =
      word.cells.slice(word.cells.indexOf(i) + 1).find(j => cells[j] === '_') ??
      word.cells.find(j => cells[j] === '_');
    if (nextInWord !== undefined) {
      setSel({ ...sel, cell: nextInWord });
      feedback.pour();
      return;
    }
    // Word finished: on to the next unfinished word.
    feedback.bottleDone();
    for (let k = 1; k <= words.length; k++) {
      const w = (sel.word + k) % words.length;
      if (!wordDone(cells, words[w])) {
        goToWord(w, cells);
        return;
      }
    }
  };

  const hint = () => {
    if (done) return;
    if (progress.coins < HINT_COST) {
      setMessage(`A hint costs ${HINT_COST} coins`);
      feedback.wrong();
      return;
    }
    const i =
      round.cells[sel.cell] === '_'
        ? sel.cell
        : word.cells.find(j => round.cells[j] === '_') ??
          round.cells.indexOf('_');
    setProgress(p => ({ ...p, coins: p.coins - HINT_COST }));
    setRound(enter(round, solution, i, solution[i]).round);
    setSel({ ...sel, cell: i });
    setMessage('Hint: one letter shown');
    feedback.bottleDone();
  };

  const restart = () => {
    ended.current = false;
    setResult(null);
    const fresh = newRound(level);
    setRound(fresh);
    setSel({ cell: words[0].cells[0], word: 0 });
    setMessage('');
  };

  const inWord = new Set(word.cells);
  const numbers = new Map(words.map(w => [w.cells[0], w.num]));
  const gridW = cell * cols;
  const gridH = cell * rows;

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
      <View style={[styles.pill, styles.parPill]}>
        <Text style={styles.parText}>
          {words.length} words · <Text style={styles.gold}>★★★</Text> with no
          mistakes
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
          {message || 'Tap a square, then type the word'}
        </Text>
      </View>

      <View style={[styles.grid, { width: gridW, height: gridH }]}>
        {round.cells.split('').map((ch, i) => {
          if (ch === '.') return null;
          const r = Math.floor(i / cols);
          const c = i % cols;
          const isSel = i === sel.cell;
          return (
            <Pressable
              key={i}
              onPress={() => tapSquare(i)}
              accessibilityRole="button"
              accessibilityLabel={`Row ${r + 1}, column ${c + 1}`}
              accessibilityValue={{ text: ch === '_' ? 'empty' : ch }}
              style={[
                styles.square,
                isSel && styles.squareSel,
                {
                  left: c * cell + 1,
                  top: r * cell + 1,
                  width: cell - 2,
                  height: cell - 2,
                  backgroundColor:
                    i === wrongAt
                      ? '#ff8a8a'
                      : isSel
                      ? GOLD
                      : inWord.has(i)
                      ? '#ffe7a6'
                      : SQUARE,
                },
              ]}
            >
              {numbers.has(i) && (
                <Text
                  style={[styles.num, { fontSize: Math.max(8, cell * 0.24) }]}
                >
                  {numbers.get(i)}
                </Text>
              )}
              {ch !== '_' && (
                <Text style={[styles.letter, { fontSize: cell * 0.55 }]}>
                  {ch}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* The clue of the chosen word, with arrows to the other words. */}
      <View style={[styles.pill, styles.clueBar]}>
        <Pressable
          onPress={() => goToWord((sel.word + words.length - 1) % words.length)}
          accessibilityRole="button"
          accessibilityLabel="Previous clue"
          hitSlop={6}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>◀</Text>
        </Pressable>
        <Text style={styles.clueIcon}>💬</Text>
        <View style={styles.clueText}>
          <Text style={styles.clueLabel}>
            {word.num} {word.dir === 'across' ? 'Across' : 'Down'} ·{' '}
            {word.cells.length} letters
            {wordDone(round.cells, word) ? '  ✓' : ''}
          </Text>
          <Text style={styles.clue}>{word.clue}</Text>
        </View>
        <Pressable
          onPress={() => goToWord((sel.word + 1) % words.length)}
          accessibilityRole="button"
          accessibilityLabel="Next clue"
          hitSlop={6}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>▶</Text>
        </Pressable>
      </View>

      <View style={styles.keyboard}>
        {KEY_ROWS.map(row => (
          <View key={row} style={styles.keyRow}>
            {row.split('').map(L => (
              <Pressable
                key={L}
                onPress={() => typeLetter(L)}
                accessibilityRole="button"
                accessibilityLabel={`Letter ${L}`}
                style={({ pressed }) => [
                  styles.key,
                  { width: keyW },
                  pressed && styles.keyDown,
                ]}
              >
                <Text style={styles.keyText}>{L}</Text>
              </Pressable>
            ))}
          </View>
        ))}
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
            onPress={hint}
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
          disabled={round.cells === newRound(level).cells && !round.mistakes}
        />
      </View>

      {result && (
        <Popup>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              Crossword done!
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

// Crossword: the levels screen, or a level being played.
export default function Crossword({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="crossword"
        title="Crossword"
        subtitle="Read the clues and fill in the words"
        rules={crosswordRules(THEMES[progress.themeKey])}
        levels={progress.crossword.levels}
        current={
          progress.crossword.round?.level ?? progress.crossword.levels.unlocked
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
    parPill: { marginTop: 2, paddingHorizontal: 14, paddingVertical: 2 },
    parText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
    mistakePill: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 3 },
    mistakes: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
    red: { color: '#ff8a8a' },
    tip: {
      marginTop: 8,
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
    grid: { marginTop: 10 },
    square: {
      position: 'absolute',
      borderRadius: 8,
      borderWidth: 2,
      borderColor: '#1c6fd6',
      alignItems: 'center',
      justifyContent: 'center',
    },
    squareSel: { borderColor: '#fff0a8', borderWidth: 3 },
    num: {
      position: 'absolute',
      top: 1,
      left: 3,
      fontWeight: '700',
      color: INK,
    },
    letter: { fontWeight: '900', color: INK },
    clueBar: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'stretch',
      marginTop: 'auto',
      marginHorizontal: 12,
      paddingVertical: 6,
      paddingHorizontal: 10,
      gap: 8,
    },
    clueIcon: { fontSize: 28 },
    clueText: { flex: 1 },
    clueLabel: { color: '#cfe8ff', fontSize: 12, fontWeight: '800' },
    clue: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
    arrow: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: GOLD,
    },
    arrowText: { color: INK, fontSize: 15, fontWeight: '900' },
    keyboard: { marginTop: 8, gap: 5, alignItems: 'center' },
    keyRow: { flexDirection: 'row', gap: 4 },
    key: {
      height: 43,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0a4597',
      borderWidth: 2,
      borderColor: '#8fd0ff',
    },
    keyDown: { backgroundColor: '#1c6fd6' },
    keyText: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
    tools: {
      flexDirection: 'row',
      gap: 12,
      alignSelf: 'stretch',
      paddingHorizontal: 40,
      marginTop: 10,
      marginBottom: 12,
    },
    exCell: {
      position: 'absolute',
      backgroundColor: SQUARE,
      borderRadius: 3,
      alignItems: 'center',
      justifyContent: 'center',
    },
    exNum: {
      position: 'absolute',
      top: 0,
      left: 2,
      fontSize: 8,
      fontWeight: '700',
      color: INK,
    },
    exLetter: { fontSize: 16, fontWeight: '900', color: INK },
    exRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    exClue: { flexShrink: 1, fontSize: 13, lineHeight: 19 },
    gold: { color: '#ffd84d' },
    darkText: { color: INK },
  }),
);
