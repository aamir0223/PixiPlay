// Dots and Boxes for 2 or 3 players on one phone: take turns drawing lines;
// close a box to win it and go again. Most boxes wins.
import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from '../screen';
import Svg, { Path } from 'react-native-svg';
import { Text } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { HowToPlay, usePlaying, useQuitAsk } from '../GameMenu';
import { Background, Confetti, THEMES, shared, Popup, QuitPopup } from '../ui';
import { SettingsPanel } from '../SettingsPage';
import { CoinsPlus, GameSign, MoreCoins, RoundButton } from '../GameTop';
import Title from './Title';
import {
  CPU_LEVELS,
  SIZES,
  cpuMove,
  draw,
  isOver,
  newGame,
  playersOf,
  score,
  winner,
} from './logic';
import { skinned } from '../skin';

export const PLAYER_COLORS = { 1: '#ff5c7a', 2: '#4fc3f7', 3: '#5fd36b' };
const NAMES = { 1: 'Player 1', 2: 'Player 2', 3: 'Player 3' };
const KIDS = [
  require('../art/ludo/kidRed0.png'),
  require('../art/ludo/kidBlue0.png'),
  require('../art/ludo/kidGreen0.png'),
];
const MODES = [
  ['2p', '2 players', 2],
  ['3p', '3 players', 3],
  ['cpu', 'vs Computer', 1],
];
const CPU_NAMES = { 1: 'You', 2: 'Computer' };
const nameOf = (game, p) => (game.cpu ? CPU_NAMES : NAMES)[p];
const CPU_DELAY = 650; // ms the computer waits before each line

const rules = [
  [
    '👫',
    'Two or three players share one phone and take turns, or play against the computer 🤖.',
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
  const dot = 16;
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

// Each player's score; the one whose turn it is stands out.
function Scores({ game }) {
  const sc = score(game);
  const over = isOver(game);
  return (
    <View style={styles.scores}>
      {sc.map((boxes, i) => {
        const p = i + 1;
        const on = !over && game.turn === p;
        return (
          <View
            key={p}
            accessibilityLabel={`${nameOf(game, p)}: ${boxes} boxes${
              on ? ', your turn' : ''
            }`}
            style={[
              styles.pill,
              styles.scoreCard,
              on && { borderColor: PLAYER_COLORS[p], borderWidth: 4 },
            ]}
          >
            <View style={styles.scoreHead}>
              <View
                style={[styles.scoreDot, { backgroundColor: PLAYER_COLORS[p] }]}
              />
              <Text numberOfLines={1} style={styles.scoreName}>
                {nameOf(game, p)}
              </Text>
            </View>
            <Text style={styles.scoreNum}>{boxes}</Text>
            <View style={[styles.turnTag, !on && styles.hidden]}>
              <Text numberOfLines={1} style={styles.turn}>
                {game.cpu && p === 2 ? 'Thinking…' : 'Your turn'}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Match({ progress, setProgress, onMenu }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [game, setGameState] = useState(
    () =>
      progress.dots.game ??
      newGame(
        progress.dots.size,
        progress.dots.mode === 'cpu' ? progress.dots.level ?? 'easy' : null,
        progress.dots.mode === '3p' ? 3 : 2,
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
    setGame(newGame(game.n, game.cpu, playersOf(game)));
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
    height - insets.top - insets.bottom - 390,
  );
  const sizeName = SIZES.find(x => x.n === game.n)?.name;
  const level = CPU_LEVELS.find(l => l.key === game.cpu)?.name;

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
        <GameSign
          title={
            <>
              DOTS & <Text style={styles.gold}>BOXES</Text>
            </>
          }
        />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => setShowSettings(true)}
        />
      </View>
      <View style={[styles.pill, styles.info]}>
        <Text style={styles.infoText}>
          {game.cpu ? `vs Computer (${level})` : `${playersOf(game)} players`} ·{' '}
          {sizeName} board ({game.n}×{game.n})
        </Text>
      </View>

      <Scores game={game} />
      <View style={[styles.pill, styles.tip]}>
        <Text
          style={[
            styles.tipText,
            win === null && { color: PLAYER_COLORS[game.turn] },
          ]}
        >
          {message ||
            (win === null
              ? cpuTurn
                ? 'The computer is thinking…'
                : `${nameOf(game, game.turn)}: tap between two dots`
              : 'Game over')}
        </Text>
      </View>

      <View style={styles.boardWrap}>
        <View style={styles.frame}>
          <Board
            game={game}
            size={boardSize}
            onDraw={onDraw}
            disabled={win !== null || cpuTurn}
          />
        </View>
      </View>

      <Pressable
        onPress={again}
        disabled={cpuTurn}
        accessibilityRole="button"
        accessibilityLabel="New game"
        style={[styles.gameButton, styles.newGame, cpuTurn && styles.off]}
      >
        <Text style={styles.newGameText}>↻ New Game</Text>
      </Pressable>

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
              {score(game).join(' – ')}
            </Text>
            {game.cpu && win === 1 && (
              <Text style={[shared.coinsWon, styles.gold]}>+{cpuCoins} 🪙</Text>
            )}
            <Text style={[shared.winText, { color: theme.muted }]}>
              {game.cpu
                ? `vs Computer: won ${
                    progress.dots.vsCpu?.[game.cpu]?.[0] ?? 0
                  } · lost ${progress.dots.vsCpu?.[game.cpu]?.[1] ?? 0}`
                : `Games won: ${score(game)
                    .map((_, i) => `${NAMES[i + 1]} ${progress.dots.wins[i]}`)
                    .join(' · ')}`}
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

// The menu: who plays, the board size, and Start game.
function Menu({ progress, setProgress, onHome, onPlay }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [showSettings, setShowSettings] = useState(false);
  const [showCoins, setShowCoins] = useState(false);
  // Defaults cover progress saved before the computer player existed.
  const { size, game, mode = '2p', level = 'easy' } = progress.dots;
  const setDots = change =>
    setProgress(p => ({ ...p, dots: { ...p.dots, ...change } }));

  const start = () => {
    setDots({ game: null });
    onPlay();
  };

  const heading = label => (
    <View style={styles.heading}>
      <View style={styles.rule} />
      <Text style={styles.section}>{label}</Text>
      <View style={styles.rule} />
    </View>
  );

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
        <RoundButton back icon="back" label="Home" onPress={onHome} />
        <GameSign title="PixiPlay" />
        <CoinsPlus coins={progress.coins} onPlus={() => setShowCoins(true)} />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => setShowSettings(true)}
        />
      </View>
      <ScrollView
        style={styles.menuScroll}
        contentContainerStyle={styles.menuContent}
      >
        <View style={styles.titleWrap} accessibilityLabel="Dots & Boxes">
          <Title width={Math.min(width - 24, 400)} />
        </View>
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
            style={[styles.gameButton, styles.resume]}
          >
            <View style={styles.resumeWords}>
              <Text style={styles.resumeText}>Continue Game</Text>
              <Text style={styles.resumeSub}>
                {game.cpu ? 'vs Computer' : `${playersOf(game)} players`} ·{' '}
                {score(game).join(' – ')}
              </Text>
            </View>
            <View style={styles.playDot}>
              <Svg width={20} height={20} viewBox="0 0 24 24">
                <Path d="M7 4 L20 12 L7 20 Z" fill="#ffffff" />
              </Svg>
            </View>
          </Pressable>
        )}

        {heading('Who plays?')}
        <View style={styles.choiceRow}>
          {MODES.map(([key, label, kids]) => (
            <Pressable
              key={key}
              onPress={() => setDots({ mode: key })}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: mode === key }}
              style={[styles.choice, mode === key && styles.picked]}
            >
              <View style={styles.kids}>
                {KIDS.slice(0, kids).map((art, i) => (
                  <Image key={i} source={art} style={styles.kid} />
                ))}
                {key === 'cpu' && <Text style={styles.robot}>🤖</Text>}
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.choiceText, mode === key && styles.pickedText]}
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
                style={[styles.choice, level === l.key && styles.picked]}
              >
                <Text
                  style={[
                    styles.choiceText,
                    level === l.key && styles.pickedText,
                  ]}
                >
                  {l.name}
                </Text>
                <Text
                  style={[styles.sizeSub, level === l.key && styles.pickedText]}
                >
                  win +{l.coins} 🪙
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {heading('Pick a board size')}
        <View style={styles.choiceRow}>
          {SIZES.map(x => (
            <Pressable
              key={x.n}
              onPress={() => setDots({ size: x.n })}
              accessibilityRole="button"
              accessibilityLabel={`${x.name} board`}
              accessibilityState={{ selected: x.n === size }}
              style={[styles.choice, x.n === size && styles.sizePicked]}
            >
              <View style={styles.miniGrid}>
                {Array.from({ length: x.n + 1 }, (_, k) => (
                  <React.Fragment key={k}>
                    <View
                      style={[styles.miniAcross, { top: k * (48 / x.n) }]}
                    />
                    <View style={[styles.miniDown, { left: k * (48 / x.n) }]} />
                  </React.Fragment>
                ))}
                {Array.from({ length: (x.n + 1) * (x.n + 1) }, (_, k) => (
                  <View
                    key={`d${k}`}
                    style={[
                      styles.miniDot,
                      {
                        left: (k % (x.n + 1)) * (48 / x.n) - 3,
                        top: Math.floor(k / (x.n + 1)) * (48 / x.n) - 3,
                      },
                    ]}
                  />
                ))}
              </View>
              <Text style={styles.choiceText}>
                {x.n} × {x.n}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={start}
          accessibilityRole="button"
          accessibilityLabel="Start game"
          style={[styles.gameButton, styles.startButton]}
        >
          <Text style={styles.startText}>▶ Start Game</Text>
        </Pressable>
      </ScrollView>

      {showCoins && (
        <MoreCoins
          theme={theme}
          setProgress={setProgress}
          onClose={() => setShowCoins(false)}
        />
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
    gold: { color: '#ffd23f' },
    info: { paddingHorizontal: 16, paddingVertical: 2, marginTop: 4 },
    infoText: { color: '#ffffff', fontSize: 13, fontWeight: '900' },
    scores: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 10,
      width: '100%',
      maxWidth: 420,
      paddingHorizontal: 16,
    },
    scoreCard: { flex: 1, paddingVertical: 4, alignItems: 'center' },
    scoreHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    scoreDot: { width: 14, height: 14, borderRadius: 7 },
    scoreName: { color: '#ffffff', fontSize: 14, fontWeight: '900' },
    scoreNum: { color: '#ffd23f', fontSize: 30, fontWeight: '900' },
    turnTag: {
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: '#ffc61a',
    },
    turn: { color: '#0b2a66', fontSize: 13, fontWeight: '900' },
    hidden: { opacity: 0 },
    tip: {
      marginTop: 10,
      maxWidth: '94%',
      paddingHorizontal: 14,
      paddingVertical: 5,
    },
    tipText: {
      color: '#ffffff',
      fontSize: 14,
      fontWeight: '900',
      textAlign: 'center',
    },
    boardWrap: { flex: 1, justifyContent: 'center' },
    frame: {
      borderRadius: 20,
      borderWidth: 3,
      borderColor: '#7fd8ff',
      backgroundColor: 'rgba(6,45,105,0.85)',
      elevation: 6,
    },
    touch: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    line: { borderRadius: 3 },
    emptyLine: { backgroundColor: 'rgba(130,200,255,0.4)' },
    dot: {
      position: 'absolute',
      borderRadius: 8,
      backgroundColor: '#ffffff',
      elevation: 3,
    },
    box: {
      position: 'absolute',
      borderRadius: 8,
      opacity: 0.8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    boxText: { color: '#fff', fontWeight: '900' },
    gameButton: {
      borderRadius: 30,
      borderWidth: 2,
      borderBottomWidth: 6,
      alignItems: 'center',
      elevation: 4,
    },
    off: { opacity: 0.55 },
    newGame: {
      paddingHorizontal: 40,
      paddingVertical: 9,
      marginBottom: 16,
      backgroundColor: '#ffc61a',
      borderColor: '#ffe58a',
    },
    newGameText: { color: '#0b2a66', fontSize: 20, fontWeight: '900' },
    final: { fontSize: 40, fontWeight: '900' },
    darkText: { color: '#130a3a' },
    menuScroll: { width: '100%', maxWidth: 420 },
    menuContent: { paddingBottom: 20 },
    titleWrap: { alignItems: 'center', marginTop: 6, marginBottom: 4 },
    resume: {
      flexDirection: 'row',
      marginHorizontal: 24,
      marginTop: 10,
      paddingVertical: 8,
      paddingHorizontal: 16,
      backgroundColor: '#ffc61a',
      borderColor: '#ffe58a',
    },
    resumeWords: { flex: 1, alignItems: 'center' },
    resumeText: { color: '#0b2a66', fontSize: 20, fontWeight: '900' },
    resumeSub: { color: '#0b2a66', fontSize: 13, fontWeight: '800' },
    playDot: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#1677e0',
      borderWidth: 3,
      borderColor: '#ffffff',
    },
    heading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 14,
      marginBottom: 8,
      paddingHorizontal: 20,
    },
    rule: { flex: 1, height: 2, backgroundColor: '#7fd8ff' },
    section: {
      color: '#ffffff',
      fontSize: 19,
      fontWeight: '900',
      textShadowColor: 'rgba(5,30,80,0.8)',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 3,
    },
    choiceRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
    levelRow: { marginTop: 10 },
    choice: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 8,
      paddingHorizontal: 4,
      borderRadius: 18,
      borderWidth: 3,
      borderColor: '#5fb4f5',
      backgroundColor: 'rgba(10,80,175,0.94)',
    },
    picked: { backgroundColor: '#ffc61a', borderColor: '#fff0a8' },
    sizePicked: { borderColor: '#ffd23f', borderWidth: 4 },
    kids: { flexDirection: 'row', alignItems: 'flex-end', height: 52 },
    kid: { width: 32, height: 52, resizeMode: 'contain' },
    robot: { fontSize: 30 },
    choiceText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
    pickedText: { color: '#0b2a66' },
    sizeSub: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
    miniGrid: { width: 48, height: 48, marginTop: 6, marginBottom: 8 },
    miniAcross: {
      position: 'absolute',
      left: 0,
      width: 48,
      height: 2,
      marginTop: -1,
      backgroundColor: '#6fd0ff',
    },
    miniDown: {
      position: 'absolute',
      top: 0,
      height: 48,
      width: 2,
      marginLeft: -1,
      backgroundColor: '#6fd0ff',
    },
    miniDot: {
      position: 'absolute',
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#fff',
    },
    startButton: {
      marginHorizontal: 40,
      marginTop: 18,
      paddingVertical: 11,
      backgroundColor: '#3cbc25',
      borderColor: '#a8f08a',
    },
    startText: { color: '#ffffff', fontSize: 22, fontWeight: '900' },
  }),
);
