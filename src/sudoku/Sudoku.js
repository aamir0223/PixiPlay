// Sudoku: fill every row, column and box with each number once.
// Tap a square, then a number. Notes mode writes small pencil marks.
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
import { skinned } from '../skin';

// A tip for the trick each difficulty needs, shown above the board.
const TIPS = {
  Starter: 'Tap a square, then a number',
  Easy: 'Find a square where only one number fits',
  Medium:
    "Tip: if a number can only go in one row of a box, it can't go anywhere else in that row",
  Hard: 'Tip: use ✏️ Notes. Two squares in a line that can only be the same two numbers keep them for themselves',
  Expert: 'Very few numbers given! Use ✏️ Notes and every trick you know',
};

// One colour per number (1 to 9), with a darker lower edge.
const TILES = [
  ['#f5406c', '#bb2049'],
  ['#ffbf0f', '#d18a00'],
  ['#2b95f5', '#1464b8'],
  ['#47c522', '#2b8a12'],
  ['#9b4fe8', '#6b2bb0'],
  ['#ff7a1a', '#c2540a'],
  ['#12b8b0', '#0a827c'],
  ['#e8343f', '#a81d27'],
  ['#4f5ee8', '#2f3aa8'],
];
const tileStyle = v => ({
  backgroundColor: TILES[v - 1][0],
  borderBottomColor: TILES[v - 1][1],
});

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
  const { width, height } = useScreenSize();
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
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const [showCoins, setShowCoins] = useState(false);
  const hints = useContext(HintsContext);
  const done = isDone(round.cells, solution);

  const boardSize = Math.min(
    width - 24,
    400,
    height - insets.top - insets.bottom - 420,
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
  const stars = starsFor(round.mistakes); // what solving now would give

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

      <View style={[styles.pill, styles.info]}>
        <Text style={styles.infoText}>
          {label} · <Text style={styles.gold}>{`${size}×${size}`}</Text> ·
          Numbers <Text style={styles.gold}>1</Text> to{' '}
          <Text style={styles.gold}>{size}</Text>
        </Text>
      </View>
      <View style={styles.statusRow}>
        <View
          style={[styles.pill, styles.starPill]}
          accessibilityLabel={`${stars} stars`}
        >
          {[1, 2, 3].map(n => (
            <Text key={n} style={n <= stars ? styles.star : styles.starOff}>
              ★
            </Text>
          ))}
        </View>
        <View style={[styles.pill, styles.mistakePill]}>
          <Text style={styles.mistakes}>
            Mistakes:{' '}
            <Text style={round.mistakes ? styles.red : styles.gold}>
              {round.mistakes}
            </Text>
          </Text>
        </View>
      </View>
      <View style={[styles.pill, styles.tip]}>
        <Text style={styles.tipText}>
          {message ||
            (notesMode
              ? 'Notes on: numbers are written small'
              : `👆 ${TIPS[label]}`)}
        </Text>
      </View>

      <View
        style={[
          styles.board,
          { width: boardSize + 10, height: boardSize + 10 },
        ]}
      >
        {round.cells.split('').map((ch, i) => {
          const r = Math.floor(i / size);
          const c = i % size;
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
              <View
                style={[
                  styles.square,
                  peerSet.has(i) && styles.squarePeer,
                  ch !== '0' && [styles.tile, tileStyle(Number(ch))],
                  same && styles.squareSame,
                  isSel && styles.squareSelected,
                ]}
              />
              {i === wrongAt && <View style={[styles.square, styles.wrong]} />}
              {ch !== '0' ? (
                <Text style={[styles.num, { fontSize: numFont }]}>{ch}</Text>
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
                          color: '#cfe4ff',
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
      <View style={[styles.pad, { width: boardSize + 6 }]}>
        {Array.from({ length: size }, (_, k) => k + 1).map(v => (
          <Pressable
            key={v}
            onPress={() => pressNumber(v)}
            disabled={left[v] === 0}
            accessibilityRole="button"
            accessibilityLabel={`Number ${v}`}
            style={({ pressed }) => [
              styles.padKey,
              left[v] === 0 && styles.padDone,
              pressed && styles.padPressed,
            ]}
          >
            <View style={[styles.padTile, tileStyle(v)]}>
              <Text style={styles.padNum}>{v}</Text>
            </View>
            <View style={[styles.pill, styles.padCount]}>
              <Text style={styles.padLeft}>{left[v]}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <View style={styles.footer}>
        <View style={styles.tools}>
          <Action
            row
            icon="notes"
            label={`Notes ${notesMode ? 'on' : 'off'}`}
            name="Notes"
            color={notesMode ? '#e8a200' : '#8b3fd9'}
            edge={notesMode ? '#ffe28a' : '#c79cff'}
            onPress={() => setNotesMode(m => !m)}
          />
          <Action
            row
            icon="erase"
            label="Erase"
            name="Erase"
            color="#7b8494"
            edge="#c8ced9"
            onPress={erase}
            disabled={selected < 0 || !round.notes[selected]}
          />
          {hints && (
            <Action
              row
              icon="hint"
              label={`Hint 🪙${HINT_COST}`}
              name="Hint"
              color="#f08a0c"
              edge="#ffd27a"
              onPress={hint}
              disabled={done}
            />
          )}
        </View>
        <View style={styles.restart}>
          <Action
            row
            icon="restart"
            label="Restart"
            name="Restart"
            color="#1677e0"
            edge="#8fd0ff"
            onPress={restart}
            disabled={
              round.cells === givens &&
              !round.mistakes &&
              !Object.keys(round.notes).length
            }
          />
        </View>
      </View>

      {result && (
        <Popup>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card]}>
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
      borderRadius: 20,
      backgroundColor: 'rgba(8,45,110,0.92)',
      borderWidth: 2,
      borderColor: '#6fb8f0',
    },
    info: { paddingHorizontal: 16, paddingVertical: 2, marginTop: 4 },
    infoText: { color: '#ffffff', fontSize: 14, fontWeight: '900' },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      marginTop: 8,
    },
    starPill: {
      flexDirection: 'row',
      gap: 4,
      paddingHorizontal: 12,
      paddingVertical: 1,
    },
    star: { color: '#ffd23f', fontSize: 20 },
    starOff: { color: '#8ea6cc', fontSize: 20 },
    mistakePill: { paddingHorizontal: 22, paddingVertical: 3 },
    mistakes: { color: '#ffffff', fontSize: 16, fontWeight: '900' },
    red: { color: '#ff8a8a' },
    tip: {
      marginTop: 8,
      maxWidth: '94%',
      paddingHorizontal: 14,
      paddingVertical: 5,
    },
    tipText: {
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '900',
      textAlign: 'center',
    },
    board: {
      marginTop: 10,
      borderRadius: 16,
      borderWidth: 3,
      borderColor: '#7fd8ff',
      backgroundColor: 'rgba(6,45,105,0.85)',
      elevation: 6,
    },
    cell: {
      position: 'absolute',
      marginLeft: 2,
      marginTop: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    square: {
      position: 'absolute',
      top: 4,
      left: 4,
      right: 4,
      bottom: 4,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: 'rgba(120,195,255,0.4)',
      backgroundColor: 'rgba(60,140,230,0.2)',
    },
    squarePeer: { backgroundColor: 'rgba(130,200,255,0.34)' },
    tile: { borderColor: 'rgba(255,255,255,0.45)', borderBottomWidth: 4 },
    squareSame: { borderColor: '#ffffff', borderWidth: 3 },
    squareSelected: {
      borderColor: '#ffe13b',
      borderWidth: 4,
      backgroundColor: 'rgba(255,225,60,0.28)',
    },
    wrong: { backgroundColor: '#e5484d', borderColor: '#ffffff' },
    num: {
      color: '#ffffff',
      fontWeight: '900',
      textShadowColor: 'rgba(30,10,60,0.7)',
      textShadowOffset: { width: 1, height: 2 },
      textShadowRadius: 3,
    },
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
      borderWidth: 1.5,
      borderColor: 'rgba(255,255,255,0.85)',
    },
    pad: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 5,
      marginTop: 10,
    },
    padKey: { flex: 1, maxWidth: 82, alignItems: 'center' },
    padDone: { opacity: 0.3 },
    padPressed: { opacity: 0.8, transform: [{ scale: 0.95 }] },
    padTile: {
      alignSelf: 'stretch',
      alignItems: 'center',
      paddingTop: 2,
      paddingBottom: 8,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: 'rgba(255,255,255,0.5)',
      borderBottomWidth: 4,
    },
    padNum: {
      color: '#ffffff',
      fontSize: 26,
      fontWeight: '900',
      textShadowColor: 'rgba(30,10,60,0.7)',
      textShadowOffset: { width: 1, height: 2 },
      textShadowRadius: 3,
    },
    padCount: { marginTop: -10, paddingHorizontal: 9 },
    padLeft: { color: '#ffffff', fontSize: 12, fontWeight: '900' },
    footer: {
      alignSelf: 'stretch',
      alignItems: 'center',
      gap: 8,
      marginTop: 'auto',
      marginBottom: 12,
      paddingHorizontal: 12,
    },
    tools: { flexDirection: 'row', alignSelf: 'stretch', gap: 8 },
    restart: { flexDirection: 'row', width: '50%' },
    exBoard: {
      padding: 2,
      backgroundColor: 'rgba(0,0,0,0.3)',
      borderRadius: 4,
    },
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
    darkText: { color: '#130a3a' },
  }),
);
