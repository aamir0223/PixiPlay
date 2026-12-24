// Merge Numbers: swipe to slide every tile; equal tiles merge. Each level has a
// goal tile and a move limit; stars for reaching it in few moves.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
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
import { UNDO_COST, winReward } from '../coins';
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
import {
  STONE,
  biggest,
  canMove,
  levelGoal,
  newRound,
  spawn,
  starsFor,
  swipe,
} from './logic';
import { skinned } from '../skin';

// How far (in points) a finger must move for a swipe.
const SWIPE = 20;
const STONE_COLOR = '#8b93a7';

// One colour per number: 2, 4, 8, 16 … with a darker lower edge.
const TILES = [
  ['#f0334f', '#b01c35'],
  ['#ffbf0f', '#d18a00'],
  ['#21bd45', '#128a2e'],
  ['#1e8bf0', '#0f5fb0'],
  ['#9b4fe8', '#6b2bb0'],
  ['#ff7a1a', '#c2540a'],
  ['#12b8b0', '#0a827c'],
  ['#ff4fa3', '#c02672'],
  ['#4f5ee8', '#2f3aa8'],
  ['#b0703a', '#7d4a20'],
  ['#e8a800', '#a87500'],
];
const tileColors = v => TILES[(Math.log2(v) - 1) % TILES.length];

// The board as a list of tiles with ids, so each tile can slide and pop.
let nextId = 1;
const itemsFrom = grid =>
  grid
    .flatMap((row, r) =>
      row.map((v, c) =>
        v > 0 ? { id: nextId++, v, r, c, kind: 'still' } : null,
      ),
    )
    .filter(Boolean);

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const goal = useMemo(() => levelGoal(level), [level]);
  const { size, target, par, limit } = goal;
  const savedRound =
    progress.merge.round?.level === level ? progress.merge.round : null;
  const [round, setRound] = useState(() => savedRound ?? newRound(level));
  const [items, setItems] = useState(() => itemsFrom(round.grid));
  const [ghosts, setGhosts] = useState([]); // tiles sliding into a merge, shown briefly
  const [history, setHistory] = useState([]); // earlier rounds, for Undo
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { won, stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const [showCoins, setShowCoins] = useState(false);

  const won = biggest(round.grid) >= target;
  const stuck = !won && (round.moves >= limit || !canMove(round.grid));
  const over = won || stuck;

  const boardSize = Math.min(
    width - 32,
    380,
    height - insets.top - insets.bottom - 390,
  );
  const cell = boardSize / size;
  const at = (r, c) => ({ x: c * cell, y: r * cell });

  // Position and size animation for each tile id.
  const anims = useRef(new Map()).current;
  const animFor = it => {
    if (!anims.has(it.id)) {
      const fresh = it.kind === 'new' || it.kind === 'merged';
      anims.set(it.id, {
        pos: new Animated.ValueXY(at(it.r, it.c)),
        scale: new Animated.Value(fresh ? 0 : 1),
      });
    }
    return anims.get(it.id);
  };
  useEffect(() => {
    for (const it of [...items, ...ghosts]) {
      const a = animFor(it);
      Animated.timing(a.pos, {
        toValue: at(it.r, it.c),
        duration: 100,
        useNativeDriver: true,
      }).start();
      if (it.kind === 'new') {
        Animated.sequence([
          Animated.delay(90),
          Animated.spring(a.scale, {
            toValue: 1,
            friction: 6,
            useNativeDriver: true,
          }),
        ]).start();
      } else if (it.kind === 'merged') {
        Animated.sequence([
          Animated.delay(90),
          Animated.timing(a.scale, {
            toValue: 1.2,
            duration: 80,
            useNativeDriver: true,
          }),
          Animated.spring(a.scale, {
            toValue: 1,
            friction: 4,
            useNativeDriver: true,
          }),
        ]).start();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, ghosts, cell]);

  // Save after every move; a finished level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      merge: { ...p.merge, round: over ? null : round },
    }));
  }, [round, over, setProgress]);

  // The end of a level: stars and coins for a win, once.
  const ended = useRef(false);
  useEffect(() => {
    if (!over || ended.current) return;
    ended.current = true;
    if (!won) {
      setResult({ won: false });
      feedback.wrong();
      return;
    }
    const stars = starsFor(round.moves, par);
    const coins = winReward(
      false,
      progress.merge.levels.stars[level] || 0,
      stars,
    );
    setResult({ won: true, stars, coins });
    setProgress(p => {
      const lv = p.merge.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return { ...p, coins: p.coins + coins, merge: { ...p.merge, levels } };
    });
    feedback.win();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  const doSwipe = dir => {
    if (over) return;
    const res = swipe(round.grid, dir);
    if (!res.moved) return;
    const sp = spawn(res.grid, level, round.moves);
    // Tiles follow their paths; two tiles that end on one square become one new tile.
    const byCell = new Map(items.map(it => [`${it.r},${it.c}`, it]));
    const arriving = new Map();
    for (const p of res.paths) {
      const key = `${p.to[0]},${p.to[1]}`;
      arriving.set(key, [
        ...(arriving.get(key) ?? []),
        byCell.get(`${p.from[0]},${p.from[1]}`),
      ]);
    }
    const next = [];
    const gone = [];
    for (const [key, list] of arriving) {
      const [r, c] = key.split(',').map(Number);
      if (list.length === 1) next.push({ ...list[0], r, c, kind: 'still' });
      else {
        next.push({ id: nextId++, v: res.grid[r][c], r, c, kind: 'merged' });
        gone.push(...list.map(it => ({ ...it, r, c, kind: 'ghost' })));
      }
    }
    if (sp.at)
      next.push({
        id: nextId++,
        v: sp.grid[sp.at[0]][sp.at[1]],
        r: sp.at[0],
        c: sp.at[1],
        kind: 'new',
      });
    setHistory(h => [...h, { round, items }]);
    setItems(next);
    setGhosts(gone);
    setTimeout(() => setGhosts(g => (g === gone ? [] : g)), 130);
    setRound({ ...round, grid: sp.grid, moves: round.moves + 1 });
    setMessage('');
    if (res.merged.length) feedback.bottleDone();
    else feedback.pour();
  };

  // Undo one swipe for coins (also from the "out of moves" card).
  const undo = () => {
    if (!history.length || won) return;
    if (progress.coins < UNDO_COST) {
      setMessage(`Undo costs ${UNDO_COST} coins`);
      feedback.wrong();
      return;
    }
    const last = history[history.length - 1];
    setProgress(p => ({ ...p, coins: p.coins - UNDO_COST }));
    setHistory(h => h.slice(0, -1));
    setRound(last.round);
    setItems(last.items.map(it => ({ ...it, kind: 'still' })));
    setGhosts([]);
    setResult(null);
    ended.current = false;
  };

  const restart = () => {
    const fresh = newRound(level);
    ended.current = false;
    setResult(null);
    setHistory([]);
    setGhosts([]);
    setMessage('');
    setRound(fresh);
    setItems(itemsFrom(fresh.grid));
  };

  // Swipes anywhere on the board.
  const swipeRef = useRef(doSwipe);
  swipeRef.current = doSwipe;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderRelease: (_, g) => {
          if (Math.max(Math.abs(g.dx), Math.abs(g.dy)) < SWIPE) return;
          if (Math.abs(g.dx) > Math.abs(g.dy))
            swipeRef.current(g.dx > 0 ? 'right' : 'left');
          else swipeRef.current(g.dy > 0 ? 'down' : 'up');
        },
      }),
    [],
  );

  const movesLeft = limit - round.moves;
  const fontFor = v =>
    Math.round(cell * (v < 100 ? 0.42 : v < 1000 ? 0.34 : 0.27));
  const renderTile = it => {
    const a = animFor(it);
    return (
      <Animated.View
        key={it.id}
        pointerEvents="none"
        style={[
          styles.tileWrap,
          {
            width: cell,
            height: cell,
            zIndex: it.kind === 'ghost' ? 1 : 2,
            transform: [...a.pos.getTranslateTransform(), { scale: a.scale }],
          },
        ]}
      >
        <View
          style={[
            styles.tile,
            {
              backgroundColor: tileColors(it.v)[0],
              borderBottomColor: tileColors(it.v)[1],
            },
            it.v >= target && styles.tileGoal,
          ]}
        >
          <View style={styles.shine} />
          <Text style={[styles.tileText, { fontSize: fontFor(it.v) }]}>
            {it.v}
          </Text>
        </View>
      </Animated.View>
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
          <Text style={styles.gold}>★★★</Text> in {par} moves
        </Text>
      </View>

      <View style={[styles.pill, styles.statusRow]}>
        <View style={styles.goal}>
          <Text style={styles.goalLabel}>GOAL</Text>
          <Text style={styles.goalValue}>{target}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.moves}>
          <Text style={[styles.movesLeft, movesLeft <= 10 && styles.late]}>
            {movesLeft}
          </Text>
          <Text style={styles.movesLabel}>moves left</Text>
        </View>
      </View>
      <View style={[styles.pill, styles.tip]}>
        <Text style={styles.tipText}>
          {message || (
            <>
              👆 Swipe to slide all tiles.{' '}
              <Text style={styles.gold}>Make {target}!</Text>
            </>
          )}
        </Text>
      </View>

      <View
        {...pan.panHandlers}
        accessible
        accessibilityLabel="Board"
        accessibilityActions={[
          { name: 'left' },
          { name: 'right' },
          { name: 'up' },
          { name: 'down' },
        ]}
        onAccessibilityAction={e => doSwipe(e.nativeEvent.actionName)}
        style={[
          styles.board,
          { width: boardSize + 14, height: boardSize + 14 },
        ]}
      >
        {round.grid.map((row, r) =>
          row.map((v, c) => (
            <View
              key={`${r}-${c}`}
              style={[
                styles.cell,
                {
                  left: 4 + c * cell,
                  top: 4 + r * cell,
                  width: cell,
                  height: cell,
                },
              ]}
            >
              <View
                style={[
                  styles.cellInner,
                  v === STONE && { backgroundColor: STONE_COLOR },
                ]}
              />
            </View>
          )),
        )}
        {ghosts.map(renderTile)}
        {items.map(renderTile)}
      </View>

      <View style={styles.footer}>
        <Action
          row
          icon="undo"
          label={`Undo 🪙${UNDO_COST}`}
          name="Undo"
          color="#8b3fd9"
          edge="#c79cff"
          onPress={undo}
          disabled={!history.length || over}
        />
        <Action
          row
          icon="restart"
          label="Restart"
          name="Restart"
          color="#1677e0"
          edge="#8fd0ff"
          onPress={restart}
          disabled={!round.moves}
        />
      </View>

      {result && (
        <Popup>
          {result.won && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[shared.card]}>
            {result.won ? (
              <>
                <Text style={[shared.winTitle, { color: theme.text }]}>
                  You made {target}!
                </Text>
                <PopStars count={result.stars} size={44} />
                <Text style={[shared.winText, { color: theme.text }]}>
                  {round.moves} moves{'  ·  '}★★★ in {par}
                </Text>
                {result.coins > 0 && (
                  <Text style={[shared.coinsWon, styles.gold]}>
                    +{result.coins} 🪙
                  </Text>
                )}
              </>
            ) : (
              <>
                <Text style={[shared.winTitle, { color: theme.text }]}>
                  {round.moves >= limit ? 'Out of moves!' : 'No moves left!'}
                </Text>
                <Text style={[shared.winText, { color: theme.muted }]}>
                  Biggest tile: {biggest(round.grid)}
                  {'  ·  '}goal {target}
                </Text>
                {history.length > 0 && (
                  <Pressable
                    onPress={undo}
                    accessibilityRole="button"
                    accessibilityLabel="Undo last move"
                    style={[
                      shared.button,
                      styles.undoButton,
                      shared.popSecondary,
                    ]}
                  >
                    <Text style={[shared.buttonText, { color: theme.text }]}>
                      Undo last move 🪙{UNDO_COST}
                    </Text>
                  </Pressable>
                )}
              </>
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
              {result.won ? (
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

// Merge Numbers: the levels screen, or a level being played.
export default function Merge({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="merge"
        title="Merge Numbers"
        subtitle="Swipe, merge equal tiles, reach the goal"
        rules={[
          ['👆', 'Swipe up, down, left or right. All tiles slide that way.'],
          [
            '➕',
            'Two equal tiles that touch join into one: 2+2 = 4, 4+4 = 8 …',
          ],
          ['🆕', 'After every swipe a new 2 (sometimes 4) appears.'],
          ['🎯', 'Make the GOAL tile before your moves run out.'],
          ['🪨', 'Grey stones never move and block tiles.'],
          ['💡', 'Keep your biggest tile in a corner.'],
          ['↩️', 'Undo takes back one swipe for 10 coins.'],
        ]}
        levels={progress.merge.levels}
        current={progress.merge.round?.level ?? progress.merge.levels.unlocked}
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
      borderColor: '#4f9fe8',
    },
    parPill: {
      alignSelf: 'flex-start',
      marginLeft: 62,
      marginTop: 2,
      paddingHorizontal: 14,
      paddingVertical: 2,
    },
    parText: { color: '#ffffff', fontSize: 14, fontWeight: '900' },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 10,
      padding: 5,
      gap: 14,
    },
    goal: {
      width: 90,
      paddingVertical: 4,
      borderRadius: 16,
      alignItems: 'center',
      backgroundColor: '#9fd4ff',
    },
    goalLabel: {
      fontSize: 12,
      fontWeight: '900',
      color: '#0b2a66',
      letterSpacing: 1,
    },
    goalValue: { fontSize: 28, fontWeight: '900', color: '#0b2a66' },
    divider: {
      width: 2,
      alignSelf: 'stretch',
      marginVertical: 6,
      backgroundColor: '#4f9fe8',
    },
    moves: { minWidth: 100, alignItems: 'center', paddingRight: 6 },
    movesLeft: {
      color: '#ffd23f',
      fontSize: 30,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    late: { color: '#ff8a8a' },
    movesLabel: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
    tip: {
      marginTop: 10,
      maxWidth: '94%',
      paddingHorizontal: 14,
      paddingVertical: 6,
    },
    tipText: {
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '900',
      textAlign: 'center',
    },
    board: {
      marginTop: 10,
      borderRadius: 18,
      borderWidth: 3,
      borderColor: '#7fd8ff',
      backgroundColor: 'rgba(6,45,105,0.82)',
      elevation: 6,
    },
    cell: { position: 'absolute', padding: 4 },
    cellInner: {
      flex: 1,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: 'rgba(120,195,255,0.45)',
      backgroundColor: 'rgba(60,140,230,0.22)',
    },
    tileWrap: { position: 'absolute', left: 4, top: 4, padding: 4 },
    tile: {
      flex: 1,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.45)',
      borderBottomWidth: 5,
    },
    tileGoal: { borderColor: '#ffffff', borderWidth: 4 },
    shine: {
      position: 'absolute',
      top: 4,
      left: 7,
      width: '34%',
      height: 6,
      borderRadius: 4,
      backgroundColor: 'rgba(255,255,255,0.7)',
    },
    tileText: {
      fontWeight: '900',
      color: '#ffffff',
      textShadowColor: 'rgba(30,10,60,0.75)',
      textShadowOffset: { width: 1, height: 2 },
      textShadowRadius: 3,
    },
    footer: {
      flexDirection: 'row',
      alignSelf: 'stretch',
      gap: 14,
      paddingHorizontal: 24,
      marginTop: 'auto',
      marginBottom: 16,
    },
    undoButton: { marginTop: 14 },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);
