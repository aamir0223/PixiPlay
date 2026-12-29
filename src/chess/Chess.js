// Chess: against the computer (you play white), or two players on one phone.
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useScreenSize } from '../screen';
import { Text } from '../text';
import { feedback } from '../feedback';
import { HowToPlay, usePlaying, useQuitAsk } from '../GameMenu';
import { Background, Confetti, THEMES, shared, Popup, QuitPopup } from '../ui';
import { SettingsPanel } from '../SettingsPage';
import { CoinsPlus, GameSign, MoreCoins, RoundButton } from '../GameTop';
import Piece from './Piece';
import {
  CPU_LEVELS,
  cpuMove,
  isOver,
  legalMoves,
  move,
  newGame,
  sideOf,
  status,
} from './logic';

const ART = {
  hero: require('../art/chess/hero.png'),
  sign: require('../art/chess/sign.png'),
  bot: require('../art/chess/bot.png'),
  kids: require('../art/chess/kids.png'),
};
const CLOCK = 10 * 60 * 1000; // each side's thinking time
const fullClock = saved => {
  const ok = x => (Number.isFinite(x) && x > 0 && x <= CLOCK ? x : CLOCK);
  return { w: ok(saved?.w), b: ok(saved?.b) };
};
const clockText = ms => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const winnerOf = g => {
  const lost = g.flag ?? (status(g) === 'mate' ? g.turn : null);
  return lost && (lost === 'w' ? 'b' : 'w');
};

const CPU_DELAY = 450; // ms before the computer starts to think
const NAMES = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};
const SIDE = { w: 'White', b: 'Black' };
const square = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));

const rules = [
  ['👫', 'Play against the computer 🤖, or two players share one phone.'],
  [
    '👆',
    'Tap your piece, then tap where it should go. Dots show where it can.',
  ],
  [
    '♟️',
    'Pawns step forward and take diagonally. A pawn that reaches the far side changes into a stronger piece.',
  ],
  [
    '🐴',
    'Knights jump in an L shape. Bishops go diagonally, rooks straight, and the queen both ways.',
  ],
  [
    '👑',
    'The king moves one square. It can also "castle" with a rook that has not moved.',
  ],
  ['⚠️', 'Check means a king is attacked: you must make it safe.'],
  ['🏆', 'Checkmate, when the king cannot escape, wins the game.'],
];

function Board({ game, size, picked, targets, checked, onTap, disabled }) {
  const s = Math.floor(size / 8);
  return (
    <View style={{ width: s * 8, height: s * 8 }}>
      {Array.from({ length: 8 }, (_, r) => (
        <View key={r} style={styles.boardRow}>
          {Array.from({ length: 8 }, (_unused, c) => {
            const i = r * 8 + c;
            const piece = game.board[i];
            const target = targets.includes(i);
            return (
              <Pressable
                key={c}
                disabled={disabled}
                onPress={() => onTap(i)}
                accessibilityRole="button"
                accessibilityLabel={`${square(i)}${
                  piece
                    ? `, ${SIDE[sideOf(piece)]} ${NAMES[piece.toLowerCase()]}`
                    : ''
                }`}
                style={[
                  styles.square,
                  { width: s, height: s },
                  (r + c) % 2 ? styles.dark : styles.light,
                  game.last?.includes(i) && styles.moved,
                  picked === i && styles.chosen,
                  checked === i && styles.danger,
                ]}
              >
                {piece !== '' && <Piece piece={piece} size={s * 0.92} />}
                {target && (
                  <View
                    style={
                      piece
                        ? [
                            styles.ring,
                            { width: s, height: s, borderRadius: s },
                          ]
                        : [
                            styles.dot,
                            {
                              width: s * 0.3,
                              height: s * 0.3,
                              borderRadius: s,
                            },
                          ]
                    }
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// The pale sheen across the top half of a button.
const Gloss = () => <View pointerEvents="none" style={styles.gloss} />;

function Person() {
  return (
    <Svg width={28} height={28} viewBox="0 0 24 24">
      <Circle cx="12" cy="7.5" r="4.6" fill="#ffd978" />
      <Path d="M3 22q0-9 9-9t9 9Z" fill="#ffd978" />
    </Svg>
  );
}

// A 0 → 1 → 0 beat, running only while it is this side's turn.
function useBeat(on) {
  const beat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return;
    const step = toValue =>
      Animated.timing(beat, {
        toValue,
        duration: 480,
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
    loop.start();
    return () => {
      loop.stop();
      beat.setValue(0);
    };
  }, [on, beat]);
  return beat;
}

// A side's name, the pieces it has lost, and its clock. The side to move turns
// green, pulses, and has a hand pointing at it.
function Player({
  game,
  side,
  name,
  icon,
  time,
  active,
  thinking,
  check,
  width,
}) {
  const beat = useBeat(active);
  const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const lost = [];
  for (const [type, n] of Object.entries(start)) {
    const piece = side === 'w' ? type.toUpperCase() : type;
    const left = game.board.filter(p => p === piece).length;
    for (let i = left; i < n; i++) lost.push(piece);
  }
  return (
    <View
      style={[styles.player, { width: width - 16 }, !active && styles.idle]}
    >
      <Animated.View
        accessible
        accessibilityLabel={active ? `${name}, to move` : name}
        style={[
          styles.pill,
          styles.nameTag,
          active && styles.active,
          {
            transform: [
              {
                scale: beat.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.08],
                }),
              },
            ],
          },
        ]}
      >
        {icon}
        <Text numberOfLines={1} style={styles.name}>
          {name}
          {thinking ? ' •••' : ''}
        </Text>
      </Animated.View>
      {active && (
        <Animated.Text
          style={[
            styles.pointer,
            {
              transform: [
                {
                  translateX: beat.interpolate({
                    inputRange: [0, 1],
                    outputRange: [8, 0],
                  }),
                },
              ],
            },
          ]}
        >
          👈
        </Animated.Text>
      )}
      {check && <Text style={styles.check}>Check!</Text>}
      <View style={styles.lost}>
        {lost.map((p, i) => (
          <View key={i} style={styles.lostPiece}>
            <Piece piece={p} size={17} />
          </View>
        ))}
      </View>
      <View style={[styles.pill, styles.clock, active && styles.active]}>
        <Text style={styles.name}>⏱ {clockText(time)}</Text>
      </View>
    </View>
  );
}

function Match({ progress, setProgress, onMenu }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const chess = progress.chess;
  const [game, setGameState] = useState(
    () => chess.game ?? newGame(chess.mode === 'cpu' ? chess.level : null),
  );
  const [past, setPast] = useState([]); // earlier positions, for Undo
  const [picked, setPicked] = useState(null);
  const [promoting, setPromoting] = useState(null); // [from, to]
  const [showSettings, setShowSettings] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [clock, setClock] = useState(() => fullClock(game.clock));
  const clockRef = useRef(clock);
  clockRef.current = clock;
  const now = status(game);
  const over = !!game.flag || isOver(game);
  const winner = over ? winnerOf(game) : null;
  const { asking, ask, resume } = useQuitAsk(over, onMenu);
  const cpuTurn = !!game.cpu && game.turn === 'b' && !over && !asking;
  const level = CPU_LEVELS.find(l => l.key === game.cpu);

  const nameOf = side =>
    game.cpu ? (side === 'w' ? 'You' : 'Computer') : SIDE[side];

  const setGame = g => {
    setGameState(g);
    setProgress(p => ({
      ...p,
      chess: {
        ...p.chess,
        game: g.flag || isOver(g) ? null : { ...g, clock: clockRef.current },
      },
    }));
  };

  const finish = g => {
    const won = winnerOf(g);
    setProgress(p => {
      if (g.cpu) {
        // Against the computer: [won, lost, draws] per level, coins for a win.
        const rec = (p.chess.vsCpu?.[g.cpu] ?? [0, 0, 0]).slice();
        rec[won === 'w' ? 0 : won === 'b' ? 1 : 2]++;
        const coins = CPU_LEVELS.find(l => l.key === g.cpu).coins;
        return {
          ...p,
          coins: p.coins + (won === 'w' ? coins : 0),
          chess: {
            ...p.chess,
            game: null,
            vsCpu: { ...(p.chess.vsCpu ?? {}), [g.cpu]: rec },
          },
        };
      }
      const wins = p.chess.wins.slice();
      if (won) wins[won === 'w' ? 0 : 1]++;
      return {
        ...p,
        chess: {
          ...p.chess,
          game: null,
          wins,
          draws: p.chess.draws + (won ? 0 : 1),
        },
      };
    });
    setShowEnd(true);
    feedback.win();
  };

  const make = (from, to, promo) => {
    const next = move(game, from, to, promo);
    if (!next) return;
    setPast(list => [...list, game]);
    setPicked(null);
    setGame(next);
    if (isOver(next)) finish(next);
    else if (game.board[to]) feedback.bottleDone();
    else feedback.pour();
  };

  const targets =
    picked === null ? [] : legalMoves(game, picked).map(m => m.to);

  const onTap = i => {
    if (picked !== null && targets.includes(i)) {
      const pawn = game.board[picked].toLowerCase() === 'p';
      if (pawn && (i < 8 || i >= 56)) return setPromoting([picked, i]);
      return make(picked, i);
    }
    const mine = sideOf(game.board[i]) === game.turn;
    setPicked(mine && i !== picked ? i : null);
  };

  // The computer thinks after a short pause, so your move shows first.
  useEffect(() => {
    if (!cpuTurn) return;
    const t = setTimeout(() => {
      const m = cpuMove(game, game.cpu);
      if (m) make(...m);
    }, CPU_DELAY);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, cpuTurn]);

  // The clocks start after the first move and stop while a popup is open.
  const ticking =
    !over && !!game.last && !asking && !showSettings && !promoting;
  useEffect(() => {
    if (!ticking) return;
    let then = Date.now();
    const timer = setInterval(() => {
      const at = Date.now();
      // Time away from the app is not counted.
      const passed =
        AppState.currentState === 'background' ? 0 : Math.min(at - then, 1000);
      then = at;
      setClock(c => ({
        ...c,
        [game.turn]: Math.max(0, c[game.turn] - passed),
      }));
    }, 500);
    return () => clearInterval(timer);
  }, [ticking, game.turn]);

  useEffect(() => {
    if (over || clock[game.turn] > 0) return;
    const lost = { ...game, flag: game.turn };
    setPicked(null);
    setPromoting(null);
    setGame(lost);
    finish(lost);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock]);

  // Leaving keeps the time already used.
  const quit = () => {
    if (!over && game.last) setGame(game);
    onMenu();
  };

  // Undo takes back your move and the computer's answer.
  const back = game.cpu ? (game.turn === 'w' ? 2 : 1) : 1;
  const canUndo = past.length >= back && !over && !cpuTurn;
  const undo = () => {
    setGame(past[past.length - back]);
    setPast(past.slice(0, -back));
    setPicked(null);
  };

  const again = () => {
    setShowEnd(false);
    setPast([]);
    setPicked(null);
    clockRef.current = fullClock();
    setClock(clockRef.current);
    setGame(newGame(game.cpu));
  };

  const checked =
    now === 'check' || now === 'mate'
      ? game.board.indexOf(game.turn === 'w' ? 'K' : 'k')
      : -1;
  const boardSize = Math.min(
    width - 20,
    480,
    height - insets.top - insets.bottom - 340,
  );
  const boardWidth = Math.min(width, Math.floor(boardSize / 8) * 8 + 30);
  const iconFor = side =>
    !game.cpu ? (
      <Piece piece={side === 'w' ? 'K' : 'k'} size={28} />
    ) : side === 'w' ? (
      <Person />
    ) : (
      <Image source={ART.bot} style={styles.botIcon} resizeMode="contain" />
    );
  const playerRow = side => (
    <Player
      game={game}
      side={side}
      name={nameOf(side)}
      icon={iconFor(side)}
      time={clock[side]}
      active={!over && game.turn === side}
      thinking={side === 'b' && cpuTurn}
      check={now === 'check' && game.turn === side}
      width={boardWidth}
    />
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
        <RoundButton back icon="back" label="Back" onPress={ask} />
        <View style={styles.sign} accessibilityLabel="Chess">
          <Image source={ART.sign} style={styles.signArt} />
          <View style={[styles.level, styles.levelPill]}>
            <Text numberOfLines={1} style={styles.levelText}>
              {level ? level.name : '2 Players'}
            </Text>
          </View>
        </View>
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => setShowSettings(true)}
        />
      </View>

      <View style={styles.middle}>
        {playerRow('b')}
        <View style={styles.frame}>
          <Board
            game={game}
            size={boardSize}
            picked={picked}
            targets={targets}
            checked={checked}
            onTap={onTap}
            disabled={over || cpuTurn}
          />
        </View>
        {playerRow('w')}
      </View>

      <View style={styles.buttons}>
        <Pressable
          onPress={undo}
          disabled={!canUndo}
          accessibilityRole="button"
          accessibilityLabel="Undo"
          style={[
            styles.button,
            styles.half,
            styles.undo,
            !canUndo && styles.off,
          ]}
        >
          <Gloss />
          <Text style={styles.buttonText}>↶ Undo</Text>
        </Pressable>
        <Pressable
          onPress={again}
          disabled={cpuTurn}
          accessibilityRole="button"
          accessibilityLabel="New game"
          style={[
            styles.button,
            styles.half,
            styles.fresh,
            cpuTurn && styles.off,
          ]}
        >
          <Gloss />
          <Text style={[styles.buttonText, styles.darkText]}>↻ New Game</Text>
        </Pressable>
      </View>

      {promoting && (
        <Popup>
          <View style={shared.card}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              Choose a piece
            </Text>
            <View style={styles.promos}>
              {['q', 'r', 'b', 'n'].map(t => (
                <Pressable
                  key={t}
                  onPress={() => {
                    const [from, to] = promoting;
                    setPromoting(null);
                    make(from, to, t);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={NAMES[t]}
                  style={[styles.promo, styles.light]}
                >
                  <Piece
                    piece={game.turn === 'w' ? t.toUpperCase() : t}
                    size={52}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        </Popup>
      )}

      {showEnd && over && (
        <Popup>
          {winner && (
            <Confetti
              width={width}
              height={height}
              colors={['#ffd84d', '#ffffff', '#b98cff']}
            />
          )}
          <View style={shared.card}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              {!winner
                ? "It's a draw!"
                : game.cpu && winner === 'w'
                ? 'You win!'
                : `${nameOf(winner)} wins!`}
            </Text>
            {game.cpu && winner === 'w' && (
              <Text style={[shared.coinsWon, styles.gold]}>
                +{level.coins} 🪙
              </Text>
            )}
            <Text style={[shared.winText, { color: theme.muted }]}>
              {game.cpu
                ? `vs Computer: won ${
                    chess.vsCpu?.[game.cpu]?.[0] ?? 0
                  } · lost ${chess.vsCpu?.[game.cpu]?.[1] ?? 0}`
                : `Games won: White ${chess.wins[0]} · Black ${chess.wins[1]}`}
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
        <QuitPopup theme={theme} onQuit={quit} onResume={resume} saved />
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

// The menu: who plays, how strong the computer is, and Start game.
function Menu({ progress, setProgress, onHome, onPlay }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [showSettings, setShowSettings] = useState(false);
  const [showCoins, setShowCoins] = useState(false);
  const { game, mode, level } = progress.chess;
  const set = change =>
    setProgress(p => ({ ...p, chess: { ...p.chess, ...change } }));

  const who = (key, label, sub, art, artStyle) => {
    const picked = mode === key;
    return (
      <Pressable
        onPress={() => set({ mode: key })}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: picked }}
        style={[styles.who, picked ? styles.whoPicked : styles.whoPlain]}
      >
        <Gloss />
        <Image source={art} style={artStyle} resizeMode="contain" />
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.whoText}>
          {label}
        </Text>
        <Text style={styles.sub}>{sub}</Text>
      </Pressable>
    );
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
        style={styles.menu}
        contentContainerStyle={styles.menuContent}
      >
        <Image
          source={ART.hero}
          style={styles.hero}
          resizeMode="contain"
          accessibilityLabel="Chess"
          accessibilityRole="header"
        />
        <View style={styles.howTo}>
          <HowToPlay
            gameKey="chess"
            title="Chess"
            rules={rules}
            progress={progress}
            setProgress={setProgress}
          />
        </View>

        {game && (
          <Pressable
            onPress={onPlay}
            accessibilityRole="button"
            accessibilityLabel="Continue game"
            style={[styles.button, styles.small, styles.fresh, styles.wide]}
          >
            <Gloss />
            <Text style={[styles.smallText, styles.darkText]}>
              Continue Game
            </Text>
          </Pressable>
        )}

        <View style={styles.row}>
          {who('cpu', 'vs Computer', 'You are white', ART.bot, styles.botArt)}
          {who('2p', '2 Players', 'One phone', ART.kids, styles.kidsArt)}
        </View>

        {mode === 'cpu' && (
          <>
            <View style={styles.heading}>
              <View style={styles.rule} />
              <Text style={styles.section}>Choose Difficulty</Text>
              <View style={styles.rule} />
            </View>
            <View style={styles.row}>
              {CPU_LEVELS.map((l, n) => (
                <Pressable
                  key={l.key}
                  onPress={() => set({ level: l.key })}
                  accessibilityRole="button"
                  accessibilityLabel={l.name}
                  accessibilityState={{ selected: level === l.key }}
                  style={[
                    styles.difficulty,
                    styles[l.key],
                    level === l.key ? styles.chosenLevel : styles.otherLevel,
                  ]}
                >
                  <Gloss />
                  <Text style={styles.stars}>{'★'.repeat(n + 1)}</Text>
                  <Text style={styles.difficultyText}>{l.name}</Text>
                  <Text style={styles.sub}>win +{l.coins} 🪙</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <Pressable
          onPress={() => {
            set({ game: null });
            onPlay();
          }}
          accessibilityRole="button"
          accessibilityLabel="Start game"
          style={[styles.button, styles.small, styles.start, styles.wide]}
        >
          <Gloss />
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

export default function Chess({ progress, setProgress, onHome }) {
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

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    marginTop: 4,
  },
  sign: { width: 210, height: 102 },
  signArt: { width: 210, height: 102 },
  level: {
    position: 'absolute',
    left: '31%',
    width: '38%',
    top: '68%',
    height: '31%',
  },
  levelPill: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#38c3ff',
    backgroundColor: '#0b2f8f',
  },
  levelText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  pill: {
    borderRadius: 22,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: '#9a63e8',
    backgroundColor: 'rgba(48,20,108,0.95)',
  },
  player: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nameTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minWidth: 140,
    height: 42,
    paddingHorizontal: 12,
  },
  clock: { height: 40, justifyContent: 'center', paddingHorizontal: 12 },
  active: { borderColor: '#b6ff7a', backgroundColor: '#1f9d2f' },
  idle: { opacity: 0.6 },
  pointer: { fontSize: 26 },
  check: {
    color: '#ffffff',
    backgroundColor: '#e5303f',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 13,
    fontWeight: '900',
    overflow: 'hidden',
  },
  name: { color: '#ffffff', fontSize: 16, fontWeight: '900' },
  botIcon: { width: 32, height: 30 },
  lost: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', paddingLeft: 6 },
  lostPiece: { marginLeft: -6 },
  buttons: {
    flexDirection: 'row',
    gap: 14,
    alignSelf: 'stretch',
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  button: {
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 30,
    borderWidth: 3,
    borderBottomWidth: 6,
    elevation: 5,
  },
  half: { flex: 1 },
  howTo: { transform: [{ scale: 0.84 }], marginVertical: -5 },
  small: { paddingVertical: 5, borderWidth: 2, borderBottomWidth: 4 },
  smallText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
  difficultyText: { color: '#ffffff', fontSize: 13, fontWeight: '900' },
  gloss: {
    position: 'absolute',
    top: 2,
    left: 10,
    right: 10,
    height: '36%',
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  undo: { backgroundColor: '#5b25c4', borderColor: '#b78bff' },
  fresh: { backgroundColor: '#ffb80f', borderColor: '#ffe27a' },
  start: { backgroundColor: '#27a81c', borderColor: '#9dfb6a', marginTop: 16 },
  off: { opacity: 0.55 },
  buttonText: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
  startText: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
  darkText: { color: '#3a1d00' },
  gold: { color: '#ffd23f' },
  light: { backgroundColor: '#f3e3c3' },
  dark: { backgroundColor: '#9b7fd1' },
  moved: { backgroundColor: '#ffe27a' },
  chosen: { backgroundColor: '#7fe0a0' },
  danger: { backgroundColor: '#ff6b6b' },
  frame: {
    padding: 5,
    borderRadius: 12,
    backgroundColor: '#5b3a92',
    borderWidth: 2,
    borderColor: '#d9b8ff',
    elevation: 6,
  },
  boardRow: { flexDirection: 'row' },
  square: { alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', backgroundColor: 'rgba(20,110,60,0.55)' },
  ring: {
    position: 'absolute',
    borderWidth: 4,
    borderColor: 'rgba(20,110,60,0.65)',
  },
  promos: { flexDirection: 'row', gap: 10, marginTop: 10 },
  promo: { padding: 4, borderRadius: 12 },
  menu: { alignSelf: 'stretch' },
  menuContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 360,
    paddingHorizontal: 30,
    paddingBottom: 12,
  },
  hero: {
    alignSelf: 'center',
    width: '80%',
    height: undefined,
    aspectRatio: 866 / 479,
  },
  wide: { alignSelf: 'center', width: '68%', marginTop: 8 },
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  who: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
    elevation: 4,
  },
  whoPicked: { backgroundColor: '#f09a0c', borderColor: '#ffe66b' },
  whoPlain: { backgroundColor: '#4a1fa8', borderColor: '#9a63e8' },
  botArt: { width: 46, height: 40 },
  kidsArt: { width: 62, height: 40 },
  whoText: { color: '#ffffff', fontSize: 15, fontWeight: '900' },
  sub: { color: '#ffffff', fontSize: 10, fontWeight: '800' },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  rule: { flex: 1, height: 2, borderRadius: 1, backgroundColor: '#ffc94a' },
  section: { color: '#ffffff', fontSize: 14, fontWeight: '900' },
  difficulty: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 2,
    borderRadius: 13,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  easy: { backgroundColor: '#0c7a55', borderColor: '#3fd69a' },
  medium: { backgroundColor: '#1257c9', borderColor: '#56a8ff' },
  hard: { backgroundColor: '#d98208', borderColor: '#ffc94a' },
  chosenLevel: {
    borderColor: '#ffffff',
    elevation: 8,
    transform: [{ scale: 1.05 }],
  },
  otherLevel: { elevation: 3 },
  stars: { color: '#ffe14d', fontSize: 12, letterSpacing: 1 },
});
