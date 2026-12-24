// Tile Slide: tap or swipe a tile in the gap's row or column to slide it; put
// the tiles in order. Levels give stars for finishing in few moves.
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
import { GameMenu, usePlaying, useQuitAsk } from '../GameMenu';
import { winReward } from '../coins';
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
import { isSolved, makeLevel, slide, starsFor, swipeSlides } from './logic';
import { skinned } from '../skin';

// How far (in points) a finger must move before a swipe slides the tile.
const SWIPE = 12;

// A colour for each finished row, with a darker lower edge.
const ROWS_LOOK = [
  ['#f5406c', '#bb2049'],
  ['#ffbf0f', '#d18a00'],
  ['#3cc522', '#268a12'],
  ['#2b95f5', '#1464b8'],
  ['#9b4fe8', '#6b2bb0'],
];

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const puzzle = useMemo(() => makeLevel(level), [level]);
  const { size, target } = puzzle;
  const saved =
    progress.tileslide.round?.level === level ? progress.tileslide.round : null;
  const [tiles, setTiles] = useState(saved ? saved.tiles : puzzle.tiles);
  const [moves, setMoves] = useState(saved ? saved.moves : 0);
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins } once solved
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const [showCoins, setShowCoins] = useState(false);
  const solved = isSolved(tiles);

  const boardSize = Math.min(
    width - 32,
    380,
    height - insets.top - insets.bottom - 350,
  );
  const cell = boardSize / size;
  const at = i => ({ x: (i % size) * cell, y: Math.floor(i / size) * cell });

  // Each tile slides smoothly to its new square.
  const pos = useRef(new Map()).current;
  tiles.forEach((v, i) => {
    if (v && !pos.has(v)) pos.set(v, new Animated.ValueXY(at(i)));
  });
  useEffect(() => {
    tiles.forEach((v, i) => {
      if (!v) return;
      Animated.timing(pos.get(v), {
        toValue: at(i),
        duration: 110,
        useNativeDriver: true,
      }).start();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiles, cell]);

  // Save after every move; a solved level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      tileslide: {
        ...p.tileslide,
        round: solved ? null : { level, tiles, moves },
      },
    }));
  }, [tiles, moves, solved, level, setProgress]);

  // Solved: stars, coins and the next level, once.
  const ended = useRef(false);
  useEffect(() => {
    if (!solved || ended.current) return;
    ended.current = true;
    const stars = starsFor(moves, target);
    const before = progress.tileslide.levels.stars[level] || 0;
    const coins = winReward(false, before, stars);
    setResult({ stars, coins });
    setProgress(p => {
      const lv = p.tileslide.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return {
        ...p,
        coins: p.coins + coins,
        tileslide: { ...p.tileslide, levels },
      };
    });
    feedback.win();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved]);

  const onTap = index => {
    if (solved) return;
    const res = slide(tiles, size, index);
    if (!res) {
      setMessage('Move a tile in the same row or column as the gap');
      feedback.wrong();
      return;
    }
    setMessage('');
    setTiles(res.tiles);
    setMoves(m => m + res.moved);
    feedback.pour();
  };

  // Swiping: each tile gets its own gesture handler. It reads the latest board
  // through refs, and slides the tile once, as soon as the finger has moved
  // SWIPE points toward the gap. A short touch is left to the Pressable as a tap.
  const latest = useRef({});
  latest.current = { tiles, size, solved, onTap };
  const swipers = useRef(new Map()).current;
  const swiperFor = v => {
    if (!swipers.has(v)) {
      let done = false;
      const moved = (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 8;
      swipers.set(
        v,
        PanResponder.create({
          onMoveShouldSetPanResponder: moved,
          onMoveShouldSetPanResponderCapture: moved,
          onPanResponderGrant: () => {
            done = false;
          },
          onPanResponderMove: (_, g) => {
            const now = latest.current;
            if (
              done ||
              now.solved ||
              Math.max(Math.abs(g.dx), Math.abs(g.dy)) < SWIPE
            )
              return;
            done = true;
            const index = now.tiles.indexOf(v);
            if (swipeSlides(now.tiles, now.size, index, g.dx, g.dy))
              now.onTap(index);
          },
          onPanResponderTerminationRequest: () => false,
        }),
      );
    }
    return swipers.get(v).panHandlers;
  };

  const restart = () => {
    ended.current = false;
    setResult(null);
    setMessage('');
    setTiles(puzzle.tiles);
    setMoves(0);
  };

  const fontSize = Math.round(cell * 0.45);
  const gap = tiles.indexOf(0);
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
          {size}×{size} · <Text style={styles.gold}>★★★</Text> in {target} moves
        </Text>
      </View>

      <View style={[styles.pill, styles.movesPill]}>
        <Text style={styles.moves}>
          👣 Moves: <Text style={styles.gold}>{moves}</Text>
        </Text>
      </View>
      <View style={[styles.pill, styles.tip]}>
        <Text style={styles.tipText}>
          {message || (
            <>
              👆 Tap or swipe tiles to put them in order:{'\n'}
              <Text style={styles.gold}>1, 2, 3 …</Text>
            </>
          )}
        </Text>
      </View>

      <View
        style={[
          styles.board,
          { width: boardSize + 14, height: boardSize + 14 },
        ]}
      >
        {gap >= 0 && (
          <View
            style={[
              styles.tileWrap,
              { width: cell, height: cell },
              {
                transform: [
                  { translateX: at(gap).x },
                  { translateY: at(gap).y },
                ],
              },
            ]}
          >
            <View style={styles.hole} />
          </View>
        )}
        {tiles.map((v, i) => {
          if (!v) return null;
          const home = v - 1 === i;
          const row = Math.floor((v - 1) / size);
          return (
            <Animated.View
              key={v}
              {...swiperFor(v)}
              style={[
                styles.tileWrap,
                {
                  width: cell,
                  height: cell,
                  transform: pos.get(v).getTranslateTransform(),
                },
              ]}
            >
              <Pressable
                onPress={() => onTap(tiles.indexOf(v))}
                accessibilityRole="button"
                accessibilityLabel={`Tile ${v}`}
                style={({ pressed }) => [
                  styles.tile,
                  {
                    backgroundColor: ROWS_LOOK[row % ROWS_LOOK.length][0],
                    borderBottomColor: ROWS_LOOK[row % ROWS_LOOK.length][1],
                    opacity: pressed ? 0.8 : 1,
                  },
                  home && styles.tileHome,
                ]}
              >
                <View style={styles.shine} />
                <Text style={[styles.tileText, { fontSize }]}>{v}</Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Action
          row
          icon="restart"
          label="Restart"
          name="Restart"
          color="#1677e0"
          edge="#8fd0ff"
          onPress={restart}
          disabled={!moves || solved}
        />
      </View>

      {result && (
        <Popup>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              Level {level} solved!
            </Text>
            <PopStars count={result.stars} size={44} />
            <Text style={[shared.winText, { color: theme.text }]}>
              {moves} moves{'  ·  '}target {target}
            </Text>
            {result.stars < 3 && (
              <Text style={[shared.winText, { color: theme.muted }]}>
                Finish in {target} moves for 3 stars
              </Text>
            )}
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

export default function TileSlide({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="tileslide"
        title="Tile Slide"
        subtitle="Slide the tiles back into order"
        rules={[
          [
            '🔢',
            'Put the tiles in order: 1, 2, 3 … with the empty square last.',
          ],
          [
            '👆',
            'Tap or swipe a tile next to the empty square to slide it in.',
          ],
          [
            '➡️',
            'A tile in the same row or column as the gap slides the whole line.',
          ],
          ['⬜', 'A white border means the tile is in its right place.'],
          ['⭐', 'Fewer moves = more stars.'],
        ]}
        levels={progress.tileslide.levels}
        current={
          progress.tileslide.round?.level ?? progress.tileslide.levels.unlocked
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
    parPill: {
      alignSelf: 'flex-start',
      marginLeft: 20,
      marginTop: 2,
      paddingHorizontal: 14,
      paddingVertical: 2,
    },
    parText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
    movesPill: { marginTop: 14, paddingHorizontal: 28, paddingVertical: 6 },
    moves: { color: '#ffffff', fontSize: 21, fontWeight: '900' },
    tip: {
      marginTop: 12,
      maxWidth: '94%',
      paddingHorizontal: 16,
      paddingVertical: 7,
    },
    tipText: {
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '900',
      textAlign: 'center',
    },
    board: {
      marginTop: 14,
      borderRadius: 20,
      borderWidth: 3,
      borderColor: '#7fd8ff',
      backgroundColor: 'rgba(6,45,105,0.85)',
      elevation: 6,
    },
    tileWrap: { position: 'absolute', left: 4, top: 4, padding: 4 },
    hole: {
      flex: 1,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: 'rgba(120,195,255,0.45)',
      backgroundColor: 'rgba(20,70,140,0.5)',
    },
    tile: {
      flex: 1,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.45)',
      borderBottomWidth: 6,
    },
    tileHome: { borderColor: '#ffffff', borderWidth: 4, borderBottomWidth: 6 },
    shine: {
      position: 'absolute',
      top: 7,
      left: 10,
      width: '30%',
      height: 8,
      borderRadius: 5,
      backgroundColor: 'rgba(255,255,255,0.65)',
    },
    tileText: {
      fontWeight: '900',
      color: '#ffffff',
      textShadowColor: 'rgba(60,15,50,0.75)',
      textShadowOffset: { width: 1, height: 3 },
      textShadowRadius: 4,
    },
    footer: {
      flexDirection: 'row',
      width: '55%',
      marginTop: 'auto',
      marginBottom: 20,
    },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);
