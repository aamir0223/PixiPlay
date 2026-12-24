// Dots and Boxes for two players on one phone: take turns drawing lines;
// close a box to win it and go again. Most boxes wins.
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { HowToPlay, usePlaying, useQuitAsk } from '../GameMenu';
import {
  Background,
  Button,
  CoinPill,
  Confetti,
  THEMES,
  shared,
  Popup,
  QuitPopup,
} from '../ui';
import { SettingsPanel } from '../SettingsPage';
import {
  CPU_LEVELS,
  SIZES,
  cpuMove,
  draw,
  isOver,
  newGame,
  score,
  winner,
} from './logic';
import { NAVY } from '../premium';
import { skinned } from '../skin';

export const PLAYER_COLORS = { 1: '#ff5c7a', 2: '#4fc3f7' };
const NAMES = { 1: 'Player 1', 2: 'Player 2' };
const CPU_NAMES = { 1: 'You', 2: 'Computer' };
const nameOf = (game, p) => (game.cpu ? CPU_NAMES : NAMES)[p];
const CPU_DELAY = 650; // ms the computer waits before each line

const rules = [
  [
    '👫',
    'Two players share one phone and take turns, or play against the computer 🤖.',
  ],
  ['✏️', 'On your turn, tap between two dots to draw a line.'],
  ['🟥', 'Draw the 4th side of a box and it is yours: it gets your color.'],
  ['🔁', 'Close a box and you play again!'],
  ['🏆', 'When all boxes are taken, the player with the most boxes wins.'],
  [
    '💡',
    'Tip: try not to draw the 3rd side of a box, or the other player can close it.',
  ],
];

// The board: dots, the lines between them, and the boxes.
function Board({ game, size, onDraw, disabled }) {
  const { n } = game;
  const pad = 14;
  const s = (size - pad * 2) / n;
  const dot = 12;
  const thick = 6;
  const P = k => pad + k * s;
  const isLast = (kind, r, c) =>
    game.last &&
    game.last.kind === kind &&
    game.last.r === r &&
    game.last.c === c;

  const lines = [];
  for (let r = 0; r <= n; r++) {
    for (let c = 0; c < n; c++) {
      const owner = game.h[r * n + c];
      lines.push(
        <Pressable
          key={`h${r}-${c}`}
          disabled={disabled || !!owner}
          onPress={() => onDraw('h', r, c)}
          accessibilityRole="button"
          accessibilityLabel={`Line across, row ${r + 1}, column ${c + 1}`}
          style={[
            styles.touch,
            {
              left: P(c) + s * 0.15,
              top: P(r) - s * 0.25,
              width: s * 0.7,
              height: s * 0.5,
            },
          ]}
        >
          <View
            style={[
              styles.line,
              {
                width: s - dot,
                height: owner && isLast('h', r, c) ? thick + 3 : thick,
              },
              owner
                ? { backgroundColor: PLAYER_COLORS[owner] }
                : styles.emptyLine,
            ]}
          />
        </Pressable>,
      );
    }
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c <= n; c++) {
      const owner = game.v[r * (n + 1) + c];
      lines.push(
        <Pressable
          key={`v${r}-${c}`}
          disabled={disabled || !!owner}
          onPress={() => onDraw('v', r, c)}
          accessibilityRole="button"
          accessibilityLabel={`Line down, row ${r + 1}, column ${c + 1}`}
          style={[
            styles.touch,
            {
              left: P(c) - s * 0.25,
              top: P(r) + s * 0.15,
              width: s * 0.5,
              height: s * 0.7,
            },
          ]}
        >
          <View
            style={[
              styles.line,
              {
                height: s - dot,
                width: owner && isLast('v', r, c) ? thick + 3 : thick,
              },
              owner
                ? { backgroundColor: PLAYER_COLORS[owner] }
                : styles.emptyLine,
            ]}
          />
        </Pressable>,
      );
    }
  }

  return (
    <View style={{ width: size, height: size }}>
      {game.boxes.map((owner, i) =>
        owner ? (
          <View
            key={`b${i}`}
            style={[
              styles.box,
              {
                left: P(i % n) + 4,
                top: P(Math.floor(i / n)) + 4,
                width: s - 8,
                height: s - 8,
                backgroundColor: PLAYER_COLORS[owner],
              },
            ]}
          >
            <Text style={[styles.boxText, { fontSize: s * 0.32 }]}>
              {owner}
            </Text>
          </View>
        ) : null,
      )}
      {lines}
      {Array.from({ length: (n + 1) * (n + 1) }, (_, k) => (
        <View
          key={`d${k}`}
          pointerEvents="none"
          style={[
            styles.dot,
            {
              width: dot,
              height: dot,
              left: P(k % (n + 1)) - dot / 2,
              top: P(Math.floor(k / (n + 1))) - dot / 2,
            },
          ]}
        />
      ))}
    </View>
  );
}

// The two players' scores; the one whose turn it is stands out.
function Scores({ game, theme }) {
  const sc = score(game);
  const over = isOver(game);
  return (
    <View style={styles.scores}>
      {[1, 2].map(p => {
        const on = !over && game.turn === p;
        return (
          <View
            key={p}
            accessibilityLabel={`${nameOf(game, p)}: ${sc[p - 1]} boxes${
              on ? ', your turn' : ''
            }`}
            style={[
              styles.scoreCard,
              {
                backgroundColor: theme.button,
                borderColor: on ? PLAYER_COLORS[p] : 'transparent',
              },
            ]}
          >
            <View
              style={[styles.scoreDot, { backgroundColor: PLAYER_COLORS[p] }]}
            />
            <Text style={[styles.scoreName, { color: theme.text }]}>
              {nameOf(game, p)}
            </Text>
            <Text style={[styles.scoreNum, { color: PLAYER_COLORS[p] }]}>
              {sc[p - 1]}
            </Text>
            <Text
              style={[styles.turn, { color: theme.text, opacity: on ? 1 : 0 }]}
            >
              {game.cpu && p === 2 ? 'Thinking…' : 'Your turn'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function Match({ progress, setProgress, onMenu }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [game, setGameState] = useState(
    () =>
      progress.dots.game ??
      newGame(
        progress.dots.size,
        progress.dots.mode === 'cpu' ? progress.dots.level ?? 'easy' : null,
      ),
  );
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const win = winner(game);
  const { asking, ask, resume } = useQuitAsk(win !== null, onMenu);

  const setGame = g => {
    setGameState(g);
    setProgress(p => ({
      ...p,
      dots: { ...p.dots, game: isOver(g) ? null : g },
    }));
  };

  // The computer waits while the player is asked about quitting.
  const cpuTurn = !!game.cpu && game.turn === 2 && win === null && !asking;
  const cpuCoins = CPU_LEVELS.find(l => l.key === game.cpu)?.coins ?? 0;

  const onDraw = (kind, r, c) => {
    const res = draw(game, kind, r, c);
    if (!res) return;
    setGame(res.game);
    if (isOver(res.game)) {
      const w = winner(res.game);
      setProgress(p => {
        if (game.cpu) {
          // Against the computer: [won, lost, draws] per level, coins for a win.
          const rec = (p.dots.vsCpu?.[game.cpu] ?? [0, 0, 0]).slice();
          rec[w === 1 ? 0 : w === 2 ? 1 : 2]++;
          return {
            ...p,
            coins: p.coins + (w === 1 ? cpuCoins : 0),
            dots: {
              ...p.dots,
              game: null,
              vsCpu: { ...(p.dots.vsCpu ?? {}), [game.cpu]: rec },
            },
          };
        }
        const wins = p.dots.wins.slice();
        if (w) wins[w - 1]++;
        return {
          ...p,
          dots: {
            ...p.dots,
            game: null,
            wins,
            draws: p.dots.draws + (w === 0 ? 1 : 0),
          },
        };
      });
      setShowEnd(true);
      setMessage('');
      feedback.win();
    } else if (res.won) {
      setMessage(
        `${nameOf(game, game.turn)} got ${
          res.won === 2 ? '2 boxes' : 'a box'
        } – go again!`,
      );
      feedback.bottleDone();
    } else {
      setMessage('');
      feedback.pour();
    }
  };

  const again = () => {
    setShowEnd(false);
    setMessage('');
    setGame(newGame(game.n, game.cpu));
  };

  // The computer plays its lines one at a time, with a short wait.
  useEffect(() => {
    if (!cpuTurn) return;
    const t = setTimeout(() => {
      const line = cpuMove(game, game.cpu);
      if (line) onDraw(...line);
    }, CPU_DELAY);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, cpuTurn]);

  const boardSize = Math.min(
    width - 32,
    400,
    height - insets.top - insets.bottom - 330,
  );
  const sizeName = SIZES.find(x => x.n === game.n)?.name;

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
              ‹ Dots & Boxes
            </Text>
          </Pressable>
          <Text style={[shared.sub, { color: theme.muted }]}>
            {game.cpu
              ? `vs Computer (${
                  CPU_LEVELS.find(l => l.key === game.cpu)?.name
                })`
              : '2 players'}{' '}
            · {sizeName} board
          </Text>
        </View>
        <View style={shared.headerButtons}>
          <Button
            icon="settings"
            accessibilityLabel="Settings"
            theme={theme}
            onPress={() => setShowSettings(true)}
            small
          />
        </View>
      </View>

      <Scores game={game} theme={theme} />
      <Text
        style={[
          shared.message,
          { color: game.turn && !win ? PLAYER_COLORS[game.turn] : theme.muted },
        ]}
      >
        {message ||
          (win === null
            ? cpuTurn
              ? 'The computer is thinking…'
              : `${nameOf(game, game.turn)}: tap between two dots`
            : '')}
      </Text>

      <View style={styles.boardWrap}>
        <Board
          game={game}
          size={boardSize}
          onDraw={onDraw}
          disabled={win !== null || cpuTurn}
        />
      </View>

      <View style={styles.footer}>
        <Button
          label="New game"
          theme={theme}
          onPress={again}
          disabled={cpuTurn}
          small
        />
      </View>

      {showEnd && win !== null && (
        <Popup>
          {win !== 0 && (
            <Confetti
              width={width}
              height={height}
              colors={[PLAYER_COLORS[win], '#ffd84d', '#ffffff']}
            />
          )}
          <View style={[shared.card]}>
            <Text
              style={[
                shared.winTitle,
                { color: win ? PLAYER_COLORS[win] : theme.text },
              ]}
            >
              {win === 1 && game.cpu
                ? 'You win!'
                : win
                ? `${nameOf(game, win)} wins!`
                : "It's a draw!"}
            </Text>
            <Text style={[styles.final, { color: theme.text }]}>
              {score(game)[0]} – {score(game)[1]}
            </Text>
            {game.cpu && win === 1 && (
              <Text style={[shared.coinsWon, styles.gold]}>+{cpuCoins} 🪙</Text>
            )}
            <Text style={[shared.winText, { color: theme.muted }]}>
              {game.cpu
                ? `vs Computer: won ${
                    progress.dots.vsCpu?.[game.cpu]?.[0] ?? 0
                  } · lost ${progress.dots.vsCpu?.[game.cpu]?.[1] ?? 0}`
                : `Games won: ${NAMES[1]} ${progress.dots.wins[0]} · ${NAMES[2]} ${progress.dots.wins[1]}`}
            </Text>
            <View style={shared.winButtons}>
              <Pressable
                onPress={onMenu}
                accessibilityRole="button"
                accessibilityLabel="Menu"
                style={[shared.button, shared.popSecondary]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  Menu
                </Text>
              </Pressable>
              <Pressable
                onPress={again}
                accessibilityRole="button"
                accessibilityLabel="Play again"
                style={[shared.button, shared.popPrimary]}
              >
                <Text style={[shared.buttonText, styles.darkText]}>
                  Play again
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

// The menu: rules, board size, games won, and Play.
function Menu({ progress, setProgress, onHome, onPlay }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [showSettings, setShowSettings] = useState(false);
  // Defaults cover progress saved before the computer player existed.
  const {
    size,
    game,
    wins,
    draws,
    mode = '2p',
    level = 'easy',
    vsCpu = {},
  } = progress.dots;
  const setDots = change =>
    setProgress(p => ({ ...p, dots: { ...p.dots, ...change } }));

  const start = n => {
    setDots({ size: n, game: null });
    onPlay();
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
      <View style={shared.header}>
        <View style={shared.headerLeft}>
          <Pressable
            onPress={onHome}
            accessibilityRole="button"
            accessibilityLabel="Home"
            hitSlop={8}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[shared.title, { color: theme.text }]}
            >
              ‹ Dots & Boxes
            </Text>
          </Pressable>
          <Text style={[shared.sub, { color: theme.muted }]}>
            2 players, or play the computer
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
      <ScrollView style={styles.menuScroll}>
        <HowToPlay
          gameKey="dots"
          title="Dots & Boxes"
          rules={rules}
          progress={progress}
          setProgress={setProgress}
        />

        {game && (
          <Pressable
            onPress={onPlay}
            accessibilityRole="button"
            accessibilityLabel="Continue game"
            style={[styles.bigButton, { backgroundColor: NAVY.gold }]}
          >
            <Text style={[styles.bigText, styles.darkText]}>Continue game</Text>
            <Text style={[styles.bigSub, styles.darkText]}>
              {game.cpu ? 'vs Computer' : '2 players'} · {score(game)[0]} –{' '}
              {score(game)[1]}
            </Text>
          </Pressable>
        )}

        <Text style={[styles.section, { color: theme.text }]}>Who plays?</Text>
        <View style={styles.choiceRow}>
          {[
            ['2p', '2 players'],
            ['cpu', 'vs Computer'],
          ].map(([key, label]) => (
            <Pressable
              key={key}
              onPress={() => setDots({ mode: key })}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: mode === key }}
              style={[
                styles.choice,
                {
                  backgroundColor: mode === key ? NAVY.gold : theme.button,
                },
              ]}
            >
              <Text
                style={[
                  styles.choiceText,
                  { color: mode === key ? '#130a3a' : theme.text },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        {mode === 'cpu' && (
          <View style={[styles.choiceRow, styles.levelRow]}>
            {CPU_LEVELS.map(l => (
              <Pressable
                key={l.key}
                onPress={() => setDots({ level: l.key })}
                accessibilityRole="button"
                accessibilityLabel={l.name}
                accessibilityState={{ selected: level === l.key }}
                style={[
                  styles.choice,
                  styles.levelChoice,
                  {
                    backgroundColor: theme.button,
                    borderColor: level === l.key ? NAVY.gold : 'transparent',
                  },
                ]}
              >
                <Text style={[styles.choiceText, { color: theme.text }]}>
                  {l.name}
                </Text>
                <Text style={[styles.sizeSub, { color: theme.muted }]}>
                  win +{l.coins} 🪙
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <Text style={[styles.section, { color: theme.text }]}>
          New game: pick a board
        </Text>
        <View style={styles.sizes}>
          {SIZES.map(x => (
            <Pressable
              key={x.n}
              onPress={() => start(x.n)}
              accessibilityRole="button"
              accessibilityLabel={`${x.name} board`}
              style={[
                styles.sizeCard,
                {
                  backgroundColor: theme.button,
                  borderColor: x.n === size ? NAVY.gold : 'transparent',
                },
              ]}
            >
              <View style={styles.miniGrid}>
                {Array.from({ length: (x.n + 1) * (x.n + 1) }, (_, k) => (
                  <View
                    key={k}
                    style={[
                      styles.miniDot,
                      {
                        left: (k % (x.n + 1)) * (44 / x.n),
                        top: Math.floor(k / (x.n + 1)) * (44 / x.n),
                      },
                    ]}
                  />
                ))}
              </View>
              <Text style={[styles.sizeName, { color: theme.text }]}>
                {x.name}
              </Text>
              <Text style={[styles.sizeSub, { color: theme.muted }]}>
                {x.n}×{x.n} boxes
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.section, { color: theme.text }]}>
          {mode === 'cpu' ? 'Against the computer' : 'Games won'}
        </Text>
        {mode === 'cpu' ? (
          <View style={[styles.tally, { backgroundColor: theme.button }]}>
            {CPU_LEVELS.map(l => {
              const [won, lost, drew] = vsCpu[l.key] ?? [0, 0, 0];
              return (
                <Text
                  key={l.key}
                  style={[styles.tallyText, { color: theme.text }]}
                >
                  {l.name}: won {won} · lost {lost} · draws {drew}
                </Text>
              );
            })}
          </View>
        ) : (
          <View style={[styles.tally, { backgroundColor: theme.button }]}>
            {[1, 2].map(p => (
              <View key={p} style={styles.tallyItem}>
                <View
                  style={[
                    styles.scoreDot,
                    { backgroundColor: PLAYER_COLORS[p] },
                  ]}
                />
                <Text style={[styles.tallyText, { color: theme.text }]}>
                  {NAMES[p]}: {wins[p - 1]}
                </Text>
              </View>
            ))}
            <Text style={[styles.tallyText, { color: theme.muted }]}>
              Draws: {draws}
            </Text>
          </View>
        )}
      </ScrollView>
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

export default function Dots({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <Menu
        progress={progress}
        setProgress={setProgress}
        onHome={onHome}
        onPlay={() => setPlaying(Date.now())}
      />
    );
  }
  return (
    <Match
      key={playing}
      progress={progress}
      setProgress={setProgress}
      onMenu={() => setPlaying(null)}
    />
  );
}

const styles = skinned(
  StyleSheet.create({
    scores: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 14,
      width: '100%',
      maxWidth: 420,
      paddingHorizontal: 20,
    },
    scoreCard: {
      flex: 1,
      borderRadius: 16,
      borderWidth: 3,
      paddingVertical: 8,
      alignItems: 'center',
    },
    scoreDot: { width: 14, height: 14, borderRadius: 7 },
    scoreName: { fontSize: 15, fontWeight: '800', marginTop: 2 },
    scoreNum: { fontSize: 30, fontWeight: '900' },
    turn: { fontSize: 13, fontWeight: '700' },
    boardWrap: { flex: 1, justifyContent: 'center' },
    touch: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    line: { borderRadius: 3 },
    emptyLine: { backgroundColor: 'rgba(255,255,255,0.13)' },
    dot: { position: 'absolute', borderRadius: 6, backgroundColor: '#ffffff' },
    box: {
      position: 'absolute',
      borderRadius: 8,
      opacity: 0.75,
      alignItems: 'center',
      justifyContent: 'center',
    },
    boxText: { color: '#fff', fontWeight: '900' },
    footer: { marginBottom: 18 },
    final: { fontSize: 40, fontWeight: '900' },
    darkText: { color: '#130a3a' },
    menuScroll: { width: '100%', maxWidth: 420, marginTop: 20 },
    bigButton: {
      marginHorizontal: 20,
      marginBottom: 8,
      borderRadius: 16,
      paddingVertical: 14,
      alignItems: 'center',
    },
    bigText: { fontSize: 18, fontWeight: '800' },
    bigSub: { fontSize: 13, marginTop: 2 },
    section: {
      fontSize: 18,
      fontWeight: '800',
      marginTop: 12,
      marginBottom: 10,
      marginHorizontal: 20,
    },
    sizes: { flexDirection: 'row', gap: 10, paddingHorizontal: 20 },
    sizeCard: {
      flex: 1,
      borderRadius: 16,
      borderWidth: 3,
      paddingVertical: 14,
      alignItems: 'center',
    },
    miniGrid: { width: 50, height: 50, marginBottom: 8, marginLeft: 6 },
    miniDot: {
      position: 'absolute',
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#fff',
    },
    sizeName: { fontSize: 16, fontWeight: '800' },
    sizeSub: { fontSize: 12, marginTop: 2 },
    choiceRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20 },
    levelRow: { marginTop: 10 },
    choice: {
      flex: 1,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: 'center',
    },
    levelChoice: { borderWidth: 3, paddingVertical: 8 },
    choiceText: { fontSize: 15, fontWeight: '800' },
    gold: { color: '#ffd84d' },
    tally: { marginHorizontal: 20, borderRadius: 16, padding: 14, gap: 8 },
    tallyItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    tallyText: { fontSize: 16, fontWeight: '700' },
  }),
);
