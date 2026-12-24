// Block Fit: drag shapes onto an 8×8 board; full rows and columns clear.
// A shape can also be placed by tapping it and then tapping a square.
// A round lasts 2 minutes from the first move; stars for the score reached.
import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  Animated,
  PanResponder,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from '../screen';
import { Text, AnimatedText } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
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
import { HINT_COST } from '../coins';
import { levelGoal, newLevelGame } from './levels';
import {
  SHAPES,
  SIZE,
  STONE,
  STUCK_PENALTY,
  bestMove,
  canPlace,
  canUndo,
  remember,
  shuffle,
  shufflesLeft,
  undo,
  undosLeft,
  coinsForScore,
  dealPieces,
  isStuck,
  place,
  sizeOf,
  starsForScore,
  unstick,
} from './logic';
import { skinned } from '../skin';

const STONE_COLOR = '#8b93a7';
const cellColor = (theme, v) => (v === STONE ? STONE_COLOR : theme.colors[v]);

const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// A shape drawn with square cells of size `cell`.
function PieceView({ shape, color, cell, theme, opacity = 1 }) {
  const { rows, cols } = sizeOf(shape);
  return (
    <View style={{ width: cols * cell, height: rows * cell, opacity }}>
      {SHAPES[shape].map(([r, c]) => (
        <View
          key={`${r}-${c}`}
          style={[
            styles.block,
            styles.glossy,
            {
              left: c * cell,
              top: r * cell,
              width: cell - 2,
              height: cell - 2,
              backgroundColor: theme.colors[color],
            },
          ]}
        />
      ))}
    </View>
  );
}

// Every placement of `shape` that covers square (row, col), the most centred first.
function placementsCovering(grid, shape, row, col) {
  const { rows, cols } = sizeOf(shape);
  return SHAPES[shape]
    .map(([r, c]) => ({
      r: row - r,
      c: col - c,
      d: Math.abs(r - (rows - 1) / 2) + Math.abs(c - (cols - 1) / 2),
    }))
    .filter(p => canPlace(grid, shape, p.r, p.c))
    .sort((a, b) => a.d - b.d);
}

// One round of a level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const goal = levelGoal(level);
  const fresh = () => newLevelGame(level);
  const [game, setGame] = useState(() => {
    const saved = progress.blockfit.levelGame;
    return saved && saved.level === level ? saved : fresh();
  });
  const [selected, setSelected] = useState(null); // tray slot picked by tapping
  const [drag, setDrag] = useState(null); // { index, x, y }: the dragged shape's top-left on screen
  const [message, setMessage] = useState('');
  const [result, setResult] = useState(null); // { score, coins, stars } once the round ends
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const [showSettings, setShowSettings] = useState(false);
  const [clearing, setClearing] = useState(null); // { id, cells } fading out
  const [hint, setHint] = useState(null); // { index, row, col }
  const [showGoals, setShowGoals] = useState(false);
  const [showCoins, setShowCoins] = useState(false);
  const hints = useContext(HintsContext);
  const fade = useRef(new Animated.Value(0)).current;
  // "+11 LINE!" floating up from the cleared lines, and a bounce on the score.
  const [popup, setPopup] = useState(null); // { id, points, label, r, c }
  const rise = useRef(new Animated.Value(1)).current;
  const scoreBump = useRef(new Animated.Value(1)).current;

  // The round ends when the clock reaches 0.
  const over = game.timeLeft <= 0;

  // The clock runs only while the app is open and nothing covers the board.
  const [appActive, setAppActive] = useState(
    AppState.currentState !== 'background',
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', state =>
      setAppActive(state === 'active'),
    );
    return () => sub.remove();
  }, []);
  const covered = showSettings || showGoals || showCoins || asking;
  const ticking = game.started && !over && !covered && appActive;
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(
      () => setGame(g => ({ ...g, timeLeft: Math.max(0, g.timeLeft - 1) })),
      1000,
    );
    return () => clearInterval(id);
  }, [ticking]);

  // The last 10 seconds: the clock pulses on every tick.
  const clockBump = useRef(new Animated.Value(1)).current;
  const hurry = game.started && game.timeLeft <= 10 && !over;
  useEffect(() => {
    if (!hurry) return;
    clockBump.setValue(1.25);
    Animated.spring(clockBump, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  }, [hurry, game.timeLeft, clockBump]);

  // Stuck: after a short moment, three new shapes and 5 seconds off the clock.
  useEffect(() => {
    if (over || !isStuck(game.grid, game.pieces)) return;
    const id = setTimeout(() => {
      setGame(g =>
        g.timeLeft > 0 && isStuck(g.grid, g.pieces)
          ? { ...unstick(g), past: [] }
          : g,
      );
      setHint(null);
      setMessage(`No room — new shapes!  −${STUCK_PENALTY}s`);
      feedback.wrong();
    }, 700);
    return () => clearTimeout(id);
  }, [over, game.grid, game.pieces]);

  // Board size: as large as fits, leaving room for the header and the tray.
  const boardSize = Math.min(
    width - 36,
    400,
    height - insets.top - insets.bottom - 410,
  );
  const cell = boardSize / SIZE;
  const trayCell = Math.min(cell * 0.55, 22);
  const lift = cell * 1.6; // a dragged shape floats above the finger so it stays visible

  // Save the game after every move; a finished game is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      blockfit: { ...p.blockfit, levelGame: over ? null : game },
    }));
  }, [game, over, setProgress]);

  // The end of a round: stars and coins, once.
  const ended = useRef(false);
  useEffect(() => {
    if (!over || ended.current) return;
    ended.current = true;
    const coins = coinsForScore(game.score);
    const stars = starsForScore(game.score, goal.targets);
    setResult({ score: game.score, coins, stars });
    setSelected(null);
    setDrag(null);
    setProgress(p => {
      const bf = p.blockfit;
      // Keep the level's best stars; any star opens the next level.
      const lv = bf.levels;
      const levels = {
        stars:
          stars > 0
            ? { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) }
            : lv.stars,
        unlocked: stars > 0 ? Math.max(lv.unlocked, level + 1) : lv.unlocked,
      };
      return { ...p, coins: p.coins + coins, blockfit: { ...bf, levels } };
    });
    if (stars > 0) feedback.win();
    else feedback.wrong();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  // Places tray piece `index` with its top-left at (row, col).
  const placePiece = useCallback(
    (index, row, col) => {
      if (game.timeLeft <= 0) return;
      const piece = game.pieces[index];
      const res = place(game.grid, piece, row, col);
      let pieces = game.pieces.map((p, i) => (i === index ? null : p));
      if (pieces.every(p => p === null)) pieces = dealPieces(res.grid);
      // The first move starts the clock.
      setGame({
        ...game,
        grid: res.grid,
        pieces,
        score: game.score + res.points,
        started: true,
        past: remember(game),
      });
      setSelected(null);
      setHint(null);
      if (res.lines) {
        setMessage(
          res.lines > 1
            ? `${res.lines} lines!  +${res.points}`
            : `Line!  +${res.points}`,
        );
        setClearing({ id: Date.now(), cells: res.cleared });
        const avg = k =>
          res.cleared.reduce((a, x) => a + x[k], 0) / res.cleared.length;
        setPopup({
          id: Date.now(),
          points: res.points,
          label:
            res.lines === 1
              ? 'LINE!'
              : res.lines === 2
              ? 'DOUBLE!'
              : res.lines === 3
              ? 'TRIPLE!'
              : 'AMAZING!',
          r: avg('r'),
          c: avg('c'),
        });
        rise.setValue(0);
        Animated.timing(rise, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }).start();
        scoreBump.setValue(1.35);
        Animated.spring(scoreBump, {
          toValue: 1,
          friction: 4,
          useNativeDriver: true,
        }).start();
        fade.setValue(1);
        Animated.timing(fade, {
          toValue: 0,
          duration: 380,
          useNativeDriver: true,
        }).start();
        feedback.bottleDone();
      } else {
        setMessage('');
        feedback.pour();
      }
    },
    [game, fade, rise, scoreBump],
  );

  // Where the board is on screen, for dragging.
  const boardRef = useRef(null);
  const boardPos = useRef({ x: 0, y: 0 });
  const measureBoard = () =>
    boardRef.current?.measureInWindow((x, y) => {
      boardPos.current = { x, y };
    });

  // The board square under a dragged shape's top-left corner.
  const dropCell = d => ({
    r: Math.round((d.y - boardPos.current.y) / cell),
    c: Math.round((d.x - boardPos.current.x) / cell),
  });

  const target = useMemo(() => {
    if (!drag) return null;
    const piece = game.pieces[drag.index];
    if (!piece) return null;
    const { r, c } = dropCell(drag);
    if (!canPlace(game.grid, piece.shape, r, c)) return null;
    // The squares that would clear, so the player can see it coming.
    const clears = new Set(
      place(game.grid, piece, r, c).cleared.map(x => x.r * SIZE + x.c),
    );
    return { r, c, piece, clears };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag, game]);

  // Dragging from the tray. A short touch is left to the tray's Pressable as a tap.
  const gameRef = useRef(game);
  gameRef.current = game;
  const targetRef = useRef(target);
  targetRef.current = target;
  const placeRef = useRef(placePiece);
  placeRef.current = placePiece;
  const responders = useMemo(
    () =>
      [0, 1, 2].map(index => {
        const at = (g, w, h) => ({
          index,
          x: g.moveX - w / 2,
          y: g.moveY - h - lift,
        });
        const dims = () => {
          const p = gameRef.current.pieces[index];
          const s = p ? sizeOf(p.shape) : { rows: 1, cols: 1 };
          return [s.cols * cell, s.rows * cell];
        };
        const moved = (_, g) =>
          !!gameRef.current.pieces[index] &&
          Math.abs(g.dx) + Math.abs(g.dy) > 6;
        return PanResponder.create({
          onMoveShouldSetPanResponder: moved,
          onMoveShouldSetPanResponderCapture: moved,
          onPanResponderGrant: (_, g) => {
            measureBoard();
            setSelected(null);
            setDrag(at(g, ...dims()));
          },
          onPanResponderMove: (_, g) => setDrag(at(g, ...dims())),
          onPanResponderRelease: () => {
            const t = targetRef.current;
            if (t) placeRef.current(index, t.r, t.c);
            else feedback.wrong();
            setDrag(null);
          },
          onPanResponderTerminate: () => setDrag(null),
          onPanResponderTerminationRequest: () => false,
        });
      }),
    [cell, lift],
  );

  // Tapping: pick a shape, then tap the square it should cover.
  const onSlotPress = index => {
    if (!game.pieces[index]) return;
    setSelected(s => (s === index ? null : index));
    setMessage('Now tap the board where it should go');
  };
  const onCellPress = (r, c) => {
    if (selected === null) return;
    const piece = game.pieces[selected];
    const spot = placementsCovering(game.grid, piece.shape, r, c)[0];
    if (spot) placePiece(selected, spot.r, spot.c);
    else {
      setMessage("It doesn't fit there");
      feedback.wrong();
    }
  };

  // What is on screen from the last move goes when the tray or board is reset.
  const clearMarks = () => {
    setSelected(null);
    setHint(null);
    setClearing(null);
    setPopup(null);
    setMessage('');
  };
  const onUndo = () => {
    if (over) return;
    clearMarks();
    setGame(undo);
  };
  const onShuffle = () => {
    if (over) return;
    clearMarks();
    setGame(shuffle(game));
    feedback.pour();
  };
  // A hint costs coins; seeing the same one again is free.
  const onHint = () => {
    if (over || hint) return;
    if (progress.coins < HINT_COST) {
      setMessage(`A hint costs ${HINT_COST} coins. Win levels to earn more!`);
      feedback.wrong();
      return;
    }
    const move = bestMove(game.grid, game.pieces);
    if (!move) return;
    setProgress(p => ({ ...p, coins: p.coins - HINT_COST }));
    setHint(move);
    setSelected(move.index);
    setMessage('Put the glowing shape on the gold squares');
  };

  // Start this level again.
  const restart = () => {
    setShowGoals(false);
    clearMarks();
    ended.current = false;
    setResult(null);
    setGame(fresh());
  };

  const dragPiece = drag && game.pieces[drag.index];
  const hintPiece = hint && game.pieces[hint.index];
  const isHintCell = (r, c) =>
    !!hintPiece &&
    SHAPES[hintPiece.shape].some(
      ([dr, dc]) => hint.row + dr === r && hint.col + dc === c,
    );
  const best = progress.blockfit.levels.stars[level] || 0;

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
        <GameSign title="Block Fit" />
        <CoinsPlus coins={progress.coins} onPlus={() => setShowCoins(true)} />
        <RoundButton
          icon="trophy"
          label="Level goals"
          onPress={() => setShowGoals(true)}
        />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => setShowSettings(true)}
        />
      </View>

      <View style={[styles.pill, styles.banner]}>
        <Text style={styles.bannerText}>
          {message ||
            (game.started
              ? 'Fill a row or column to score'
              : 'Place a shape to start the clock')}
        </Text>
      </View>

      <View style={styles.statusRow}>
        <View style={styles.pill}>
          <Text style={styles.statusText}>Level {level}</Text>
        </View>
        <AnimatedText
          style={[styles.score, { transform: [{ scale: scoreBump }] }]}
        >
          {game.score}
        </AnimatedText>
        <Animated.View
          accessibilityLabel={`${game.timeLeft} seconds left`}
          style={[
            styles.pill,
            hurry && styles.hurry,
            { transform: [{ scale: clockBump }] },
          ]}
        >
          <Text style={styles.statusText}>⏱ {clock(game.timeLeft)}</Text>
        </Animated.View>
      </View>
      <Text style={styles.targets}>
        ★ {goal.targets[0]}
        {'  '}★★ {goal.targets[1]}
        {'  '}★★★ {goal.targets[2]}
      </Text>

      <View style={styles.frame}>
        <View
          ref={boardRef}
          onLayout={measureBoard}
          style={[
            styles.board,
            { width: boardSize + 4, height: boardSize + 4 },
          ]}
        >
          {game.grid.map((row, r) =>
            row.map((v, c) => {
              const isTarget =
                target &&
                SHAPES[target.piece.shape].some(
                  ([dr, dc]) => target.r + dr === r && target.c + dc === c,
                );
              const willClear = target && target.clears.has(r * SIZE + c);
              const hinted = v < 0 && isHintCell(r, c);
              const color =
                v >= 0
                  ? cellColor(theme, v)
                  : isTarget
                  ? theme.colors[target.piece.color]
                  : hinted
                  ? theme.colors[hintPiece.color]
                  : 'rgba(90,170,255,0.2)';
              return (
                <Pressable
                  key={`${r}-${c}`}
                  onPress={() => onCellPress(r, c)}
                  accessibilityLabel={`Square ${r + 1}-${c + 1}`}
                  style={[
                    styles.block,
                    v >= 0 && styles.glossy,
                    {
                      left: 2 + c * cell,
                      top: 2 + r * cell,
                      width: cell - 2,
                      height: cell - 2,
                      backgroundColor: color,
                      opacity: (isTarget && v < 0) || hinted ? 0.6 : 1,
                    },
                    hinted && styles.hinted,
                    willClear && styles.willClear,
                  ]}
                />
              );
            }),
          )}
          {clearing && (
            <Animated.View
              key={`clear-${clearing.id}`}
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: fade,
                  transform: [
                    {
                      scale: fade.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1.04, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              {clearing.cells.map(({ r, c, color }) => (
                <View
                  key={`${r}-${c}`}
                  style={[
                    styles.block,
                    {
                      left: 2 + c * cell,
                      top: 2 + r * cell,
                      width: cell - 2,
                      height: cell - 2,
                      backgroundColor: cellColor(theme, color),
                    },
                  ]}
                />
              ))}
            </Animated.View>
          )}
          {popup && (
            <Animated.View
              key={`popup-${popup.id}`}
              pointerEvents="none"
              style={[
                styles.popup,
                {
                  // Centred on the cleared squares, kept inside the board.
                  left: Math.min(
                    Math.max(2 + (popup.c + 0.5) * cell - 80, 0),
                    boardSize - 156,
                  ),
                  top: Math.min(
                    Math.max(2 + (popup.r + 0.5) * cell - 40, 0),
                    boardSize - 76,
                  ),
                  opacity: rise.interpolate({
                    inputRange: [0, 0.15, 0.7, 1],
                    outputRange: [0, 1, 1, 0],
                  }),
                  transform: [
                    {
                      translateY: rise.interpolate({
                        inputRange: [0, 1],
                        outputRange: [10, -50],
                      }),
                    },
                    {
                      scale: rise.interpolate({
                        inputRange: [0, 0.15, 0.3, 1],
                        outputRange: [0.5, 1.25, 1, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.popupPoints}>+{popup.points}</Text>
              <Text style={styles.popupLabel}>{popup.label}</Text>
            </Animated.View>
          )}
        </View>
      </View>

      <View
        style={[
          styles.tray,
          { width: boardSize + 16, height: trayCell * 5 + 14 },
        ]}
      >
        {game.pieces.map((p, i) => (
          <View key={i} style={styles.slot} {...responders[i].panHandlers}>
            {p && (
              <Pressable
                onPress={() => onSlotPress(i)}
                accessibilityRole="button"
                accessibilityLabel={`Shape ${i + 1}`}
                accessibilityState={{ selected: selected === i }}
                style={[styles.slotInner, selected === i && styles.slotPicked]}
              >
                <PieceView
                  shape={p.shape}
                  color={p.color}
                  cell={trayCell}
                  theme={theme}
                  opacity={drag?.index === i ? 0.25 : 1}
                />
              </Pressable>
            )}
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Action
          icon="undo"
          label="Undo"
          name="Undo"
          color="#1677e0"
          edge="#8fd0ff"
          badge={undosLeft(game)}
          onPress={onUndo}
          disabled={over || !canUndo(game)}
        />
        <Action
          icon="shuffle"
          label="Shuffle"
          name="Shuffle"
          color="#1677e0"
          edge="#8fd0ff"
          badge={shufflesLeft(game)}
          onPress={onShuffle}
          disabled={over || !shufflesLeft(game)}
        />
        {hints && (
          <Action
            icon="hint"
            label={`Hint 🪙${HINT_COST}`}
            name="Hint"
            color="#8b3fd9"
            edge="#c79cff"
            onPress={onHint}
            disabled={over}
          />
        )}
      </View>

      {dragPiece && (
        <View
          pointerEvents="none"
          style={[styles.dragging, { left: drag.x, top: drag.y }]}
        >
          <PieceView
            shape={dragPiece.shape}
            color={dragPiece.color}
            cell={cell}
            theme={theme}
            opacity={0.9}
          />
        </View>
      )}

      {result && (
        <Popup>
          {result.stars > 0 && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[shared.card]}>
            <Text style={[styles.timesUp, { color: theme.muted }]}>
              ⏱ Level {level}
            </Text>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              {result.stars > 0 ? '🏆 You win!' : 'Try again!'}
            </Text>
            <PopStars count={result.stars} size={44} />
            <Text style={[styles.finalScore, { color: theme.text }]}>
              {result.score}
            </Text>
            {result.stars < 3 && (
              <Text style={[shared.winText, { color: theme.muted }]}>
                Score {goal.targets[result.stars]} for{' '}
                {'★'.repeat(result.stars + 1)}
              </Text>
            )}
            {result.coins > 0 && (
              <Text style={[shared.coinsWon, { color: '#ffd84d' }]}>
                +{result.coins} 🪙
              </Text>
            )}
            <View style={shared.winButtons}>
              <Pressable
                onPress={onMenu}
                accessibilityRole="button"
                accessibilityLabel="Levels"
                style={[shared.button, shared.popSecondary]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  Levels
                </Text>
              </Pressable>
              {result.stars > 0 ? (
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
              ) : (
                <Pressable
                  onPress={restart}
                  accessibilityRole="button"
                  accessibilityLabel="Retry"
                  style={[shared.button, shared.popPrimary]}
                >
                  <Text style={[shared.buttonText, styles.darkText]}>
                    Retry
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </Popup>
      )}

      {showGoals && (
        <Popup>
          <View style={shared.card}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              Level {level}
            </Text>
            <PopStars count={best} size={40} />
            <Text style={[shared.winText, { color: theme.text }]}>
              ★ {goal.targets[0]}
              {'  '}★★ {goal.targets[1]}
              {'  '}★★★ {goal.targets[2]}
            </Text>
            <View style={shared.winButtons}>
              <Pressable
                onPress={restart}
                accessibilityRole="button"
                accessibilityLabel="Restart"
                style={[shared.button, shared.popSecondary]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  Restart
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setShowGoals(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={[shared.button, shared.popPrimary]}
              >
                <Text style={[shared.buttonText, styles.darkText]}>Close</Text>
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

export default function BlockFit({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="blockfit"
        title="Block Fit"
        subtitle="Fill rows and columns before time runs out"
        rules={[
          ['👆', 'Drag a shape from the bottom onto the board.'],
          ['➖', 'Fill a whole row or column to clear it and score points.'],
          ['✨', 'Clear more lines at once for a bigger score.'],
          [
            '⏱️',
            'The clock starts with your first move. Reach the target score in time.',
          ],
          [
            '🪨',
            'Grey stones start on the board. Fill their line to clear them too.',
          ],
          ['🔄', 'No room? You get new shapes, but lose 5 seconds.'],
          ['⭐', 'Higher score = more stars.'],
        ]}
        levels={progress.blockfit.levels}
        current={
          progress.blockfit.levelGame?.level ??
          progress.blockfit.levels.unlocked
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
    block: { position: 'absolute', borderRadius: 7 },
    glossy: {
      borderWidth: 2,
      borderTopColor: 'rgba(255,255,255,0.6)',
      borderLeftColor: 'rgba(255,255,255,0.35)',
      borderRightColor: 'rgba(0,0,0,0.15)',
      borderBottomColor: 'rgba(0,0,0,0.22)',
    },
    hinted: { borderWidth: 3, borderColor: '#ffd23f' },
    willClear: { borderWidth: 2, borderColor: '#ffffff' },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      alignSelf: 'stretch',
      paddingHorizontal: 10,
      marginTop: 6,
    },
    pill: {
      paddingHorizontal: 14,
      paddingVertical: 5,
      borderRadius: 20,
      backgroundColor: 'rgba(8,45,110,0.9)',
      borderWidth: 2,
      borderColor: '#4f9fe8',
    },
    banner: { marginTop: 10, maxWidth: '94%' },
    bannerText: {
      color: '#ffffff',
      fontSize: 14,
      fontWeight: '900',
      textAlign: 'center',
    },
    frame: {
      marginTop: 6,
      padding: 5,
      borderRadius: 20,
      backgroundColor: 'rgba(6,40,105,0.88)',
      borderWidth: 3,
      borderColor: '#4fd0ff',
      elevation: 6,
    },
    board: { borderRadius: 12 },
    score: {
      minWidth: 70,
      textAlign: 'center',
      color: '#ffffff',
      fontSize: 32,
      fontWeight: '900',
      textShadowColor: '#0b2a6b',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 5,
    },
    statusText: {
      color: '#ffffff',
      fontSize: 15,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    hurry: { backgroundColor: '#e5484d' },
    targets: {
      color: '#ffe066',
      fontSize: 13,
      fontWeight: '900',
      textShadowColor: '#0b2a6b',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      marginTop: 4,
    },
    timesUp: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
    popup: {
      position: 'absolute',
      width: 160,
      height: 80,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 30,
      elevation: 30,
    },
    popupPoints: {
      fontSize: 40,
      fontWeight: '900',
      color: '#ffe066',
      textShadowColor: 'rgba(0,0,0,0.6)',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 6,
    },
    popupLabel: {
      fontSize: 18,
      fontWeight: '900',
      color: '#ffffff',
      letterSpacing: 2,
      textShadowColor: 'rgba(0,0,0,0.6)',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 6,
    },
    tray: {
      flexDirection: 'row',
      marginTop: 10,
      padding: 6,
      gap: 8,
      borderRadius: 22,
      backgroundColor: 'rgba(6,40,105,0.85)',
      borderWidth: 2,
      borderColor: '#6fc4ff',
    },
    slot: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 16,
      backgroundColor: 'rgba(90,170,255,0.16)',
    },
    slotInner: {
      padding: 4,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    slotPicked: { borderColor: '#ffd23f' },
    footer: {
      flexDirection: 'row',
      alignSelf: 'stretch',
      gap: 14,
      marginTop: 'auto',
      marginBottom: 14,
      paddingHorizontal: 20,
    },
    dragging: { position: 'absolute', zIndex: 50, elevation: 50 },
    finalScore: { fontSize: 48, fontWeight: '800' },
    darkText: { color: '#130a3a' },
  }),
);
