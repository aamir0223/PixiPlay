// Pixel Logic: fill squares from the number clues to reveal a hidden picture.
// Tap or drag to fill; switch to ✕ to mark squares you know are empty.
// Mistakes cost stars but never end the level.
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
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
  cluesFor,
  fill,
  hintSquare,
  isDone,
  levelPicture,
  lineDone,
  mark,
  newRound,
  starsFor,
} from './logic';
import { NAVY } from '../premium';
import { skinned } from '../skin';

// The board's outline, drawn outside the squares so they line up with the clues.
const BORDER = 3;

// The revealed picture, colored row by row with the theme's colors.
function Picture({ sol, size, theme, cellSize }) {
  return (
    <View style={{ width: cellSize * size, height: cellSize * size }}>
      {sol.map((f, i) =>
        f ? (
          <View
            key={i}
            style={[
              styles.picCell,
              {
                left: (i % size) * cellSize,
                top: Math.floor(i / size) * cellSize,
                width: cellSize,
                height: cellSize,
                backgroundColor:
                  theme.colors[Math.floor(i / size) % theme.colors.length],
              },
            ]}
          />
        ) : null,
      )}
    </View>
  );
}

// Pictures for the How to play popup.
const SQ = 22;
function ExampleSquare({ on, theme }) {
  return (
    <View style={[styles.exSquare, on && { backgroundColor: NAVY.gold }]} />
  );
}

// A clue and a row of 5 squares that fits it.
function ExampleLine({ clue, row, note, theme }) {
  return (
    <View style={styles.exLine}>
      <Text style={[styles.exClue, { color: theme.text }]}>{clue}</Text>
      <View style={styles.exRow}>
        {row.split('').map((ch, i) => (
          <ExampleSquare key={i} on={ch === '#'} theme={theme} />
        ))}
      </View>
      <Text style={[styles.exNote, { color: theme.muted }]}>{note}</Text>
    </View>
  );
}

// A tiny solved puzzle with its clues: row clues on the left, column clues on top.
function ExampleGrid({ theme }) {
  const rows = ['###', '#.#', '.#.'];
  const colClues = ['2', '1 1', '2'];
  const rowClues = ['3', '1 1', '1'];
  return (
    <View>
      <View style={styles.exRowPlain}>
        <View style={styles.exClueCell} />
        {colClues.map((c, i) => (
          <View key={i} style={styles.exColClue}>
            {c.split(' ').map((n, k) => (
              <Text key={k} style={[styles.exClueSmall, { color: theme.text }]}>
                {n}
              </Text>
            ))}
          </View>
        ))}
      </View>
      {rows.map((r, i) => (
        <View key={i} style={styles.exRowPlain}>
          <Text
            style={[
              styles.exClueCell,
              styles.exClueSmall,
              { color: theme.text },
            ]}
          >
            {rowClues[i]}
          </Text>
          {r.split('').map((ch, k) => (
            <ExampleSquare key={k} on={ch === '#'} theme={theme} />
          ))}
        </View>
      ))}
    </View>
  );
}

function pixelRules(theme) {
  return [
    ['🎯', 'Color the right squares to make a hidden picture.'],
    [
      '🔢',
      'Each number tells you how many squares are colored together, with no gap.',
    ],
    <View key="lines">
      <ExampleLine clue="5" row="#####" note="all 5" theme={theme} />
      <ExampleLine clue="3" row=".###." note="3 together" theme={theme} />
      <ExampleLine clue="1 1" row="#..#." note="1, gap, 1" theme={theme} />
      <ExampleLine clue="2 1" row="##.#." note="2, gap, 1" theme={theme} />
    </View>,
    [
      '⬅️',
      'Numbers on the LEFT are for that row. Numbers on TOP are for that column.',
    ],
    ['✅', 'A finished puzzle matches every number, like this one:'],
    <ExampleGrid key="grid" theme={theme} />,
    ['👆', 'Tap a square to color it, or drag your finger over many squares.'],
    ['✕', 'Not sure? Switch to ✕ Mark and put ✕ on squares that stay empty.'],
    ['❌', 'Coloring a wrong square is a mistake. No mistakes = 3 ★.'],
    ['💡', 'Start with the biggest numbers. They are the easiest!'],
  ];
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const pic = useMemo(() => levelPicture(level), [level]);
  const { size, sol, name } = pic;
  const clues = useMemo(() => cluesFor(sol, size), [sol, size]);
  const saved =
    progress.pixel.round?.level === level ? progress.pixel.round : null;
  const [round, setRound] = useState(() => saved ?? newRound(level));
  const [markMode, setMarkMode] = useState(false);
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const [showCoins, setShowCoins] = useState(false);
  const hints = useContext(HintsContext);
  const done = isDone(round.cells, sol);

  // Sizes: clues on the left and on top, then the squares.
  // Every clue number gets a box of the same size, so numbers line up.
  const longestRow = Math.max(...clues.rows.map(c => c.length));
  const longestCol = Math.max(...clues.cols.map(c => c.length));
  const font = size <= 5 ? 16 : size <= 8 ? 14 : 12;
  const numW = font + 6; // width of one number in a row clue
  const numH = font + 6; // height of one number in a column clue
  const rowClueW = longestRow * numW + 14;
  const colClueH = longestCol * numH + 10;
  const avail = Math.min(width - 24, 400);
  const cell = Math.floor(
    Math.min(
      (avail - rowClueW - 4) / size,
      (height - insets.top - insets.bottom - 400 - colClueH) / size,
    ),
  );
  const gridSize = cell * size;
  // Center the squares on screen when there is room, keeping the clues on screen.
  const puzzleW = rowClueW + gridSize + BORDER * 2;
  const shift = Math.max(0, Math.min(rowClueW / 2, (width - puzzleW) / 2 - 8));

  // Save after every change; a finished level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      pixel: { ...p.pixel, round: done ? null : round },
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
      progress.pixel.levels.stars[level] || 0,
      stars,
    );
    setResult({ stars, coins });
    setProgress(p => {
      const lv = p.pixel.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return { ...p, coins: p.coins + coins, pixel: { ...p.pixel, levels } };
    });
    feedback.win();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  // The latest round, so a drag over many squares sees its own changes at once.
  const latest = useRef(round);
  latest.current = round;
  const commit = r => {
    latest.current = r;
    setRound(r);
  };

  // Fills or marks one square. `markOn` says whether a mark drag adds or removes marks.
  const act = (i, useMark, markOn) => {
    const r = latest.current;
    if (isDone(r.cells, sol)) return;
    if (useMark) {
      const cells = mark(r.cells, i, markOn);
      if (cells !== r.cells) commit({ ...r, cells });
      return;
    }
    if (r.cells[i] !== '.') return;
    const res = fill(r.cells, sol, size, i);
    if (res.mistake) {
      commit({ ...r, cells: res.cells, mistakes: r.mistakes + 1 });
      setMessage(`Not part of the picture! Mistakes: ${r.mistakes + 1}`);
      feedback.wrong();
    } else {
      commit({ ...r, cells: res.cells });
      setMessage('');
      feedback.pour();
    }
  };

  // Tap or drag across the squares. The grid's place on screen is measured when
  // a touch starts; every square the finger enters gets the same action.
  const gridRef = useRef(null);
  const drag = useRef({ origin: null, last: -1, markOn: true });
  const settings = useRef({});
  settings.current = { markMode, cell, size, act };
  const squareAt = (x, y) => {
    const { origin } = drag.current;
    const { cell: cs, size: n } = settings.current;
    if (!origin) return -1;
    const c = Math.floor((x - origin.x) / cs);
    const r = Math.floor((y - origin.y) / cs);
    return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1;
  };
  const touch = (x, y, first) => {
    const i = squareAt(x, y);
    if (i < 0 || i === drag.current.last) return;
    drag.current.last = i;
    const { markMode: m, act: a } = settings.current;
    if (first) drag.current.markOn = latest.current.cells[i] !== 'x';
    a(i, m, drag.current.markOn);
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: e => {
          const { pageX, pageY } = e.nativeEvent;
          drag.current.last = -1;
          gridRef.current?.measure((_x, _y, _w, _h, px, py) => {
            drag.current.origin = { x: px, y: py };
            touch(pageX, pageY, true);
          });
        },
        onPanResponderMove: (_, g) => touch(g.moveX, g.moveY, false),
        onPanResponderTerminationRequest: () => false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const hint = () => {
    const r = latest.current;
    const i = hintSquare(r.cells, sol);
    if (i < 0) return;
    if (progress.coins < HINT_COST) {
      setMessage(`A hint costs ${HINT_COST} coins`);
      feedback.wrong();
      return;
    }
    setProgress(p => ({ ...p, coins: p.coins - HINT_COST }));
    commit({ ...r, cells: fill(r.cells, sol, size, i).cells });
    setMessage('Hint: one square filled');
    feedback.bottleDone();
  };

  const restart = () => {
    ended.current = false;
    setResult(null);
    setMessage('');
    commit(newRound(level));
  };

  const rowIdx = r => Array.from({ length: size }, (_, k) => r * size + k);
  const colIdx = c => Array.from({ length: size }, (_, k) => k * size + c);
  const thick = k => (k > 0 && k % 5 === 0 ? 2 : 0.5);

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
          {size}×{size} · <Text style={styles.gold}>★★★</Text> with no mistakes
        </Text>
      </View>

      <View style={[styles.pill, styles.mistakePill]}>
        <Text style={styles.mistakes}>
          {round.mistakes ? '❌' : '✅'} Mistakes:{' '}
          <Text style={round.mistakes ? styles.bad : styles.gold}>
            {round.mistakes}
          </Text>
        </Text>
      </View>
      <View style={[styles.pill, styles.tip]}>
        <Text style={styles.tipText}>
          {message || (
            <>
              ℹ️ Numbers show the runs of{' '}
              <Text style={styles.gold}>filled squares</Text> in each line
            </>
          )}
        </Text>
      </View>

      <View style={[styles.puzzle, { width: puzzleW, marginLeft: -shift * 2 }]}>
        {/* Column clues: one shaded strip above each column, numbers top to bottom. */}
        <View
          style={[
            styles.colClues,
            { marginLeft: rowClueW + BORDER, height: colClueH },
          ]}
        >
          {clues.cols.map((clue, c) => (
            <View
              key={c}
              style={[
                styles.colClue,
                { width: cell - 4 },
                lineDone(round.cells, sol, colIdx(c)) && styles.clueDone,
              ]}
            >
              {clue.map((n, k) => (
                <Text
                  key={k}
                  style={[
                    styles.clueText,
                    {
                      fontSize: font,
                      height: numH,
                      lineHeight: numH,
                    },
                  ]}
                >
                  {n}
                </Text>
              ))}
            </View>
          ))}
        </View>
        <View style={styles.row}>
          {/* Row clues: one shaded strip left of each row, numbers left to right. */}
          <View
            style={[styles.rowClues, { width: rowClueW, paddingTop: BORDER }]}
          >
            {clues.rows.map((clue, r) => (
              <View
                key={r}
                style={[
                  styles.rowClue,
                  { height: cell - 4 },
                  lineDone(round.cells, sol, rowIdx(r)) && styles.clueDone,
                ]}
              >
                {clue.map((n, k) => (
                  <Text
                    key={k}
                    style={[styles.clueText, { fontSize: font, width: numW }]}
                  >
                    {n}
                  </Text>
                ))}
              </View>
            ))}
          </View>
          {/* Squares */}
          <View
            ref={gridRef}
            collapsable={false}
            {...pan.panHandlers}
            style={[
              styles.grid,
              { width: gridSize + BORDER * 2, height: gridSize + BORDER * 2 },
            ]}
          >
            {round.cells.split('').map((ch, i) => {
              const r = Math.floor(i / size);
              const c = i % size;
              return (
                <View
                  key={i}
                  accessible
                  accessibilityLabel={`Row ${r + 1}, column ${c + 1}`}
                  accessibilityValue={{
                    text:
                      ch === '#' ? 'filled' : ch === 'x' ? 'marked' : 'empty',
                  }}
                  accessibilityActions={[
                    { name: 'activate' },
                    { name: 'mark' },
                  ]}
                  onAccessibilityAction={e =>
                    e.nativeEvent.actionName === 'mark'
                      ? act(i, true, ch !== 'x')
                      : act(i, markMode, ch !== 'x')
                  }
                  style={[
                    styles.square,
                    {
                      left: c * cell,
                      top: r * cell,
                      width: cell,
                      height: cell,
                      borderLeftWidth: thick(c),
                      borderTopWidth: thick(r),
                    },
                  ]}
                >
                  {ch === '#' && (
                    <View
                      style={[styles.filled, { backgroundColor: NAVY.gold }]}
                    />
                  )}
                  {ch === 'x' && (
                    <Text style={[styles.cross, { fontSize: cell * 0.5 }]}>
                      ✕
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={[styles.pill, styles.modeSwitch]}>
          {[false, true].map(m => (
            <Pressable
              key={String(m)}
              onPress={() => setMarkMode(m)}
              accessibilityRole="button"
              accessibilityLabel={m ? 'Mark mode' : 'Fill mode'}
              accessibilityState={{ selected: markMode === m }}
              style={[styles.modeItem, markMode === m && styles.modeOn]}
            >
              <Text
                style={[styles.modeText, markMode === m && styles.modeTextOn]}
              >
                {m ? '✕ Mark' : '■ Fill'}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.buttons}>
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
            disabled={round.cells === newRound(level).cells || done}
          />
        </View>
      </View>

      {result && (
        <Popup>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              It's {name}!
            </Text>
            <Picture
              sol={sol}
              size={size}
              theme={theme}
              cellSize={Math.floor(120 / size)}
            />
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

// Pixel Logic: the levels screen, or a level being played.
export default function Pixel({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="pixel"
        title="Pixel Logic"
        subtitle="Use the number clues to reveal a picture"
        rules={pixelRules(THEMES[progress.themeKey])}
        levels={progress.pixel.levels}
        current={progress.pixel.round?.level ?? progress.pixel.levels.unlocked}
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
    parPill: {
      alignSelf: 'flex-start',
      marginLeft: 20,
      marginTop: 2,
      paddingHorizontal: 14,
      paddingVertical: 2,
    },
    parText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
    mistakePill: { marginTop: 10, paddingHorizontal: 26, paddingVertical: 4 },
    mistakes: { color: '#ffffff', fontSize: 19, fontWeight: '900' },
    bad: { color: '#ff8a8a' },
    tip: {
      marginTop: 10,
      maxWidth: '94%',
      paddingHorizontal: 14,
      paddingVertical: 5,
    },
    tipText: {
      color: '#ffffff',
      fontSize: 12,
      fontWeight: '800',
      textAlign: 'center',
    },
    puzzle: { marginTop: 14 },
    colClues: { flexDirection: 'row' },
    colClue: {
      marginHorizontal: 2,
      justifyContent: 'flex-end',
      alignItems: 'center',
      paddingBottom: 4,
      borderTopLeftRadius: 10,
      borderTopRightRadius: 10,
      borderWidth: 2,
      borderBottomWidth: 0,
      borderColor: '#6fb8f0',
      backgroundColor: 'rgba(8,60,135,0.94)',
    },
    row: { flexDirection: 'row' },
    rowClues: { paddingRight: 0 },
    rowClue: {
      marginVertical: 2,
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      paddingRight: 4,
      borderTopLeftRadius: 10,
      borderBottomLeftRadius: 10,
      borderWidth: 2,
      borderRightWidth: 0,
      borderColor: '#6fb8f0',
      backgroundColor: 'rgba(8,60,135,0.94)',
    },
    clueDone: { opacity: 0.35 },
    clueText: {
      color: '#ffffff',
      fontWeight: '900',
      textAlign: 'center',
      fontVariant: ['tabular-nums'],
    },
    grid: {
      backgroundColor: 'rgba(6,45,105,0.9)',
      borderWidth: BORDER,
      borderColor: '#ffd23f',
      borderRadius: 8,
      elevation: 6,
    },
    square: {
      position: 'absolute',
      borderColor: 'rgba(140,210,255,0.7)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    filled: {
      position: 'absolute',
      top: 2,
      left: 2,
      right: 2,
      bottom: 2,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: '#fff0a8',
    },
    cross: { color: '#cfe8ff', fontWeight: '700' },
    picCell: { position: 'absolute' },
    footer: {
      marginTop: 'auto',
      marginBottom: 20,
      alignItems: 'center',
      alignSelf: 'stretch',
      gap: 12,
    },
    modeSwitch: { flexDirection: 'row', padding: 3 },
    modeItem: { paddingVertical: 8, paddingHorizontal: 30, borderRadius: 18 },
    modeOn: { backgroundColor: '#ffc61a' },
    modeText: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
    modeTextOn: { color: '#0b2a66' },
    buttons: {
      flexDirection: 'row',
      gap: 12,
      alignSelf: 'stretch',
      paddingHorizontal: 40,
    },
    exSquare: {
      width: SQ,
      height: SQ,
      margin: 1.5,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.35)',
      backgroundColor: 'rgba(0,0,0,0.3)',
    },
    exLine: { flexDirection: 'row', alignItems: 'center', marginVertical: 2 },
    exClue: {
      width: 36,
      textAlign: 'right',
      marginRight: 8,
      fontSize: 15,
      fontWeight: '800',
    },
    exRow: { flexDirection: 'row' },
    exNote: { width: 80, marginLeft: 8, fontSize: 13 },
    exRowPlain: { flexDirection: 'row', alignItems: 'flex-end' },
    exClueCell: {
      width: 36,
      marginRight: 4,
      textAlign: 'right',
      alignSelf: 'center',
    },
    exColClue: { width: SQ + 3, alignItems: 'center', paddingBottom: 2 },
    exClueSmall: { fontSize: 14, fontWeight: '800' },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);
