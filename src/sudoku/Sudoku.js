// Sudoku: fill every row, column and box with each number once.
// Tap a square, then a number. Notes mode writes small pencil marks.
// Mistakes cost stars but never end the level.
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
import { HINT_COST, winReward } from '../coins';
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
  BOX,
  isDone,
  levelSettings,
  makeLevel,
  newRound,
  peers,
  place,
  remaining,
  starsFor,
  toggleNote,
} from './logic';

// A tip for the trick each difficulty needs, shown above the board.
const TIPS = {
  Starter: 'Tap a square, then a number',
  Easy: 'Find a square where only one number fits',
  Medium:
    "Tip: if a number can only go in one row of a box, it can't go anywhere else in that row",
  Hard: 'Tip: use ✏️ Notes. Two squares in a line that can only be the same two numbers keep them for themselves',
  Expert: 'Very few numbers given! Use ✏️ Notes and every trick you know',
};

// Where the small notes sit inside a square: columns × rows of the mini grid.
const NOTE_GRID = { 4: [2, 2], 6: [3, 2], 9: [3, 3] };

// Thick lines around the boxes, drawn over the squares.
function BoxLines({ size, cell }) {
  const [br, bc] = BOX[size];
  const lines = [];
  for (let r = 0; r < size; r += br) {
    for (let c = 0; c < size; c += bc) {
      lines.push(
        <View
          key={`${r}-${c}`}
          pointerEvents="none"
          style={[
            styles.boxLine,
            {
              left: c * cell,
              top: r * cell,
              width: bc * cell,
              height: br * cell,
            },
          ]}
        />,
      );
    }
  }
  return lines;
}

// A solved 4×4 example for the How to play popup.
function ExampleBoard({ theme }) {
  const rows = ['1234', '3412', '2143', '4321'];
  const cell = 30;
  return (
    <View
      style={[styles.exBoard, { width: cell * 4 + 4, height: cell * 4 + 4 }]}
    >
      {rows
        .join('')
        .split('')
        .map((v, i) => (
          <View
            key={i}
            style={[
              styles.exCell,
              {
                left: (i % 4) * cell,
                top: Math.floor(i / 4) * cell,
                width: cell,
                height: cell,
              },
            ]}
          >
            <Text style={[styles.exNum, { color: theme.text }]}>{v}</Text>
          </View>
        ))}
      <BoxLines size={4} cell={cell} />
    </View>
  );
}

function sudokuRules(theme) {
  return [
    ['🎯', 'Fill every empty square with a number.'],
    ['🔢', 'Small boards use 1 to 4, then 1 to 6, then big boards use 1 to 9.'],
    ['➡️', 'Each ROW has every number once.'],
    ['⬇️', 'Each COLUMN has every number once.'],
    ['🟦', 'Each BOX (inside the thick lines) has every number once.'],
    ['✅', 'Like this finished 4×4 board:'],
    <ExampleBoard key="example" theme={theme} />,
    ['👆', 'Tap a square, then tap a number at the bottom.'],
    [
      '✏️',
      'Notes: turn on ✏️ to write small numbers that might go in a square.',
    ],
    ['❌', 'A wrong number is a mistake and is not placed. No mistakes = 3 ★.'],
    ['💡', 'Look for a row, column or box with only one empty square!'],
    [
      '📈',
      'Levels get harder: Starter (small boards), Easy from level 9, Medium from 15, Hard from 25, Expert from 40. Harder levels need smarter tricks: the game gives you a tip.',
    ],
  ];
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const puzzle = useMemo(() => makeLevel(level), [level]);
  const { size, solution, givens } = puzzle;
  const { label } = levelSettings(level);
  const saved =
    progress.sudoku.round?.level === level ? progress.sudoku.round : null;
  const [round, setRound] = useState(() => saved ?? newRound(level));
  const [selected, setSelected] = useState(() =>
    (saved ?? newRound(level)).cells.indexOf('0'),
  );
  const [notesMode, setNotesMode] = useState(false);
  const [wrongAt, setWrongAt] = useState(-1);
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const done = isDone(round.cells, solution);

  const boardSize = Math.min(
    width - 24,
    400,
    height - insets.top - insets.bottom - 360,
  );
  const cell = boardSize / size;
  const left = remaining(round.cells, size);

  // Save after every change; a finished level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      sudoku: { ...p.sudoku, round: done ? null : round },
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
      progress.sudoku.levels.stars[level] || 0,
      stars,
    );
    setResult({ stars, coins });
    setProgress(p => {
      const lv = p.sudoku.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return { ...p, coins: p.coins + coins, sudoku: { ...p.sudoku, levels } };
    });
    feedback.win();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // A wrong number flashes its square red for a moment.
  useEffect(() => {
    if (wrongAt < 0) return;
    const t = setTimeout(() => setWrongAt(-1), 600);
    return () => clearTimeout(t);
  }, [wrongAt]);

  const pressNumber = v => {
    if (done) return;
    if (selected < 0 || round.cells[selected] !== '0') {
      setMessage('Tap an empty square first');
      return;
    }
    if (notesMode) {
      setRound(toggleNote(round, selected, v));
      setMessage('');
      return;
    }
    const res = place(round, solution, size, selected, v);
    setRound(res.round);
    if (res.mistake) {
      setWrongAt(selected);
      setMessage(`${v} can't go there! Mistakes: ${res.round.mistakes}`);
      feedback.wrong();
    } else {
      setMessage('');
      if (left[v] === 1) feedback.bottleDone(); // the last one of this number
      else feedback.pour();
    }
  };

  const erase = () => {
    if (selected < 0 || !round.notes[selected]) return;
    const notes = { ...round.notes };
    delete notes[selected];
    setRound({ ...round, notes });
  };

  // A hint fills the chosen square, or the first empty one.
  const hint = () => {
    if (done) return;
    if (progress.coins < HINT_COST) {
      setMessage(`A hint costs ${HINT_COST} coins`);
      feedback.wrong();
      return;
    }
    const i =
      selected >= 0 && round.cells[selected] === '0'
        ? selected
        : round.cells.indexOf('0');
    setProgress(p => ({ ...p, coins: p.coins - HINT_COST }));
    setRound(place(round, solution, size, i, Number(solution[i])).round);
    setSelected(i);
    setMessage('Hint: one number filled');
    feedback.bottleDone();
  };

  const restart = () => {
    ended.current = false;
    setResult(null);
    setMessage('');
    const fresh = newRound(level);
    setRound(fresh);
    setSelected(fresh.cells.indexOf('0'));
  };

  // What to light up: the chosen square's row, column and box, and its number.
  const peerSet = useMemo(
    () => new Set(selected >= 0 ? peers(size)[selected] : []),
    [selected, size],
  );
  const selectedNum = selected >= 0 ? round.cells[selected] : '0';
  const [noteCols, noteRows] = NOTE_GRID[size];
  const numFont = Math.round(cell * 0.55);
  const noteFont = Math.max(8, Math.round((cell / noteRows) * 0.7));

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
            {label}
            {'  ·  '}
            {size}×{size}
            {'  ·  '}numbers 1 to {size}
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

      <Text
        style={[
          styles.mistakes,
          round.mistakes ? styles.red : { color: theme.text },
        ]}
      >
        Mistakes: {round.mistakes}
      </Text>
      <Text style={[shared.message, { color: theme.muted }]}>
        {message ||
          (notesMode ? 'Notes on: numbers are written small' : TIPS[label])}
      </Text>

      <View
        style={[styles.board, { width: boardSize + 4, height: boardSize + 4 }]}
      >
        {round.cells.split('').map((ch, i) => {
          const r = Math.floor(i / size);
          const c = i % size;
          const given = givens[i] !== '0';
          const note = round.notes[i];
          const isSel = i === selected;
          const same = ch !== '0' && ch === selectedNum;
          return (
            <Pressable
              key={i}
              onPress={() => setSelected(i)}
              accessibilityRole="button"
              accessibilityLabel={`Row ${r + 1}, column ${c + 1}`}
              accessibilityValue={{ text: ch === '0' ? 'empty' : ch }}
              style={[
                styles.cell,
                { left: c * cell, top: r * cell, width: cell, height: cell },
              ]}
            >
              {(isSel || same || peerSet.has(i)) && (
                <View
                  style={[
                    styles.tint,
                    {
                      backgroundColor:
                        isSel || same ? theme.colors[0] : '#ffffff',
                      opacity: isSel ? 0.45 : same ? 0.3 : 0.08,
                    },
                  ]}
                />
              )}
              {i === wrongAt && <View style={[styles.tint, styles.wrong]} />}
              {ch !== '0' ? (
                <Text
                  style={[
                    styles.num,
                    {
                      fontSize: numFont,
                      color: given ? theme.text : theme.colors[1] ?? theme.text,
                    },
                  ]}
                >
                  {ch}
                </Text>
              ) : note ? (
                <View style={styles.notes}>
                  {Array.from({ length: size }, (_, k) => (
                    <Text
                      key={k}
                      style={[
                        styles.note,
                        {
                          width: cell / noteCols,
                          height: cell / noteRows,
                          fontSize: noteFont,
                          lineHeight: cell / noteRows,
                          color: theme.muted,
                        },
                      ]}
                    >
                      {note.includes(String(k + 1)) ? k + 1 : ''}
                    </Text>
                  ))}
                </View>
              ) : null}
            </Pressable>
          );
        })}
        <BoxLines size={size} cell={cell} />
      </View>

      {/* Number buttons, with how many of each are still to place. */}
      <View style={[styles.pad, { width: boardSize + 4 }]}>
        {Array.from({ length: size }, (_, k) => k + 1).map(v => (
          <Pressable
            key={v}
            onPress={() => pressNumber(v)}
            disabled={left[v] === 0}
            accessibilityRole="button"
            accessibilityLabel={`Number ${v}`}
            style={({ pressed }) => [
              styles.padKey,
              {
                backgroundColor: theme.button,
                opacity: left[v] === 0 ? 0.25 : pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.padNum,
                { color: notesMode ? theme.muted : theme.text },
              ]}
            >
              {v}
            </Text>
            <Text style={[styles.padLeft, { color: theme.muted }]}>
              {left[v]}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.tools}>
        <Pressable
          onPress={() => setNotesMode(m => !m)}
          accessibilityRole="button"
          accessibilityLabel="Notes"
          accessibilityState={{ selected: notesMode }}
          style={[
            shared.button,
            shared.buttonSmall,
            { backgroundColor: notesMode ? theme.colors[0] : theme.button },
          ]}
        >
          <Text
            style={[
              shared.buttonText,
              shared.buttonTextSmall,
              notesMode ? styles.darkText : { color: theme.text },
            ]}
          >
            ✏️ Notes {notesMode ? 'on' : 'off'}
          </Text>
        </Pressable>
        <Button
          label="Erase"
          theme={theme}
          onPress={erase}
          disabled={selected < 0 || !round.notes[selected]}
          small
        />
        <Button
          label={`Hint 🪙${HINT_COST}`}
          accessibilityLabel="Hint"
          theme={theme}
          onPress={hint}
          disabled={done}
          small
        />
        <Button
          label="Restart"
          theme={theme}
          onPress={restart}
          disabled={
            round.cells === givens &&
            !round.mistakes &&
            !Object.keys(round.notes).length
          }
          small
        />
      </View>

      {result && (
        <View style={shared.overlay}>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card, { backgroundColor: theme.button }]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              Sudoku solved!
            </Text>
            <Text style={[shared.winText, { color: theme.muted }]}>
              {label} puzzle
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
                style={[shared.button, { backgroundColor: theme.bgTop }]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  Replay
                </Text>
              </Pressable>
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

// Sudoku: the levels screen, or a level being played.
export default function Sudoku({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="sudoku"
        title="Sudoku"
        subtitle="Every row, column and box: each number once"
        rules={sudokuRules(THEMES[progress.themeKey])}
        levels={progress.sudoku.levels}
        current={
          progress.sudoku.round?.level ?? progress.sudoku.levels.unlocked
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

const styles = StyleSheet.create({
  mistakes: { fontSize: 18, fontWeight: '700', marginTop: 14 },
  red: { color: '#ff8a8a' },
  board: {
    marginTop: 8,
    padding: 2,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 6,
  },
  cell: {
    position: 'absolute',
    marginLeft: 2,
    marginTop: 2,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tint: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  wrong: { backgroundColor: '#e5484d', opacity: 0.7 },
  num: { fontWeight: '800' },
  notes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    height: '100%',
  },
  note: { textAlign: 'center', fontWeight: '700' },
  boxLine: {
    position: 'absolute',
    marginLeft: 2,
    marginTop: 2,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  pad: { flexDirection: 'row', gap: 4, marginTop: 14 },
  padKey: {
    flex: 1,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 6,
  },
  padNum: { fontSize: 24, fontWeight: '800' },
  padLeft: { fontSize: 11, fontWeight: '700' },
  tools: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 'auto',
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  exBoard: { padding: 2, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 4 },
  exCell: {
    position: 'absolute',
    marginLeft: 2,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  exNum: { fontSize: 16, fontWeight: '800' },
  gold: { color: '#ffd84d' },
  darkText: { color: '#1a1030' },
});
