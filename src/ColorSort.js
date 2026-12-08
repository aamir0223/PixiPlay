import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from './text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg';
import {
  CAPACITY,
  canPour,
  pourBlockedReason,
  dateKey,
  hint,
  isSolved,
  levelSettings,
  makeDailyLevel,
  makeLevel,
  pour,
  pourAmount,
  starsFor,
  topColor,
} from './logic';
import { feedback } from './feedback';
import { afterDailyWin, currentStreak, wonToday } from './daily';
import { BOTTLE_COST, HINT_COST, winReward } from './coins';
import { newlyUnlockedTheme, totalStars } from './themes';
import {
  Background,
  Button,
  CoinPill,
  Confetti,
  LevelGrid,
  PopStars,
  SettingsPanel,
  THEMES,
  shared,
} from './ui';
import { HowToPlay } from './GameMenu';
import { prepareInterstitial, showInterstitialThen } from './ads';

const TUBE_W = 56;
const TUBE_H = 190;
const TOP_GAP = 16; // empty space at the top of each tube
const LAYER_H = (TUBE_H - TOP_GAP - 4) / CAPACITY;
const ROW_GAP = 70;
const TILT = 70; // degrees

function tubePath(w, h, inset) {
  const r = w / 2 - inset;
  return `M${inset},${inset} L${inset},${h - w / 2} A${r},${r} 0 0 0 ${
    w - inset
  },${h - w / 2} L${w - inset},${inset}`;
}

function Tube({ tube, theme, highlight }) {
  const fillPath = tubePath(TUBE_W, TUBE_H, 3);
  return (
    <Svg width={TUBE_W} height={TUBE_H}>
      <Defs>
        <ClipPath id="inside">
          <Path d={fillPath + ' Z'} />
        </ClipPath>
      </Defs>
      <Path d={fillPath + ' Z'} fill="rgba(255,255,255,0.08)" />
      {tube.map((c, i) => (
        <Rect
          key={i}
          x={0}
          y={TUBE_H - 2 - (i + 1) * LAYER_H}
          width={TUBE_W}
          height={LAYER_H + 0.5}
          fill={theme.colors[c]}
          clipPath="url(#inside)"
        />
      ))}
      <Rect
        x={10}
        y={TOP_GAP}
        width={6}
        height={TUBE_H - TOP_GAP - 30}
        rx={3}
        fill="rgba(255,255,255,0.28)"
      />
      <Path
        d={tubePath(TUBE_W, TUBE_H, 1.5)}
        fill="none"
        stroke={highlight || theme.glass}
        strokeWidth={highlight ? 3.5 : 2.5}
      />
    </Svg>
  );
}

// A burst of little diamonds from the top of a bottle that just became one color.
function Sparkle({ x, y, color }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [t]);
  return (
    <View pointerEvents="none" style={[styles.sparkle, { left: x, top: y }]}>
      {Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * Math.PI * 2;
        const r = 38 + (i % 2) * 18;
        return (
          <Animated.View
            key={i}
            style={[
              styles.sparkleBit,
              {
                backgroundColor: i % 2 ? '#ffffff' : color,
                opacity: t.interpolate({
                  inputRange: [0, 0.7, 1],
                  outputRange: [1, 1, 0],
                }),
                transform: [
                  {
                    translateX: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, Math.cos(angle) * r],
                    }),
                  },
                  {
                    translateY: t.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, Math.sin(angle) * r],
                    }),
                  },
                  { rotate: '45deg' },
                  {
                    scale: t.interpolate({
                      inputRange: [0, 0.3, 1],
                      outputRange: [0.3, 1.2, 0],
                    }),
                  },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
// "2026-12-05" -> "Dec 5"
function shortDate(key) {
  const [, m, d] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

// Grid of levels. Won levels show their best stars; levels past `unlocked`
// are locked. A few locked ones are shown so the player sees what's ahead.
function LevelSelect({ progress, setProgress, themeKey, onPick, onClose }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[themeKey];
  const allStars = totalStars(progress.stars);
  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <Background themeKey={themeKey} width={width} height={height} />
      <View style={styles.header}>
        <View style={shared.headerLeft}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.title, { color: theme.text }]}
          >
            Levels
          </Text>
          <Text style={[styles.sub, { color: theme.muted }]}>
            ★ {allStars} stars collected
          </Text>
        </View>
        <Button label="Back" theme={theme} onPress={onClose} small />
      </View>
      <ScrollView style={styles.levelScroll}>
        <HowToPlay
          gameKey="colorsort"
          title="Color Sort"
          progress={progress}
          setProgress={setProgress}
          rules={[
            ['👆', 'Tap a bottle, then tap another bottle to pour into it.'],
            ['🎨', 'The top color pours out, as much as fits.'],
            ['🧪', "A bottle holds 4 layers. A full bottle can't take more."],
            ['✅', 'Win when every bottle holds just one color.'],
            ['💡', 'Use the empty bottles to sort the colors.'],
            ['🪙', 'Stuck? Buy a hint or an extra bottle with coins.'],
            ['⭐', 'Fewer moves = more stars.'],
          ]}
        />
        <LevelGrid
          stars={progress.stars}
          unlocked={progress.unlocked}
          current={progress.levelNumber}
          theme={theme}
          onPick={onPick}
        />
      </ScrollView>
    </View>
  );
}

// Bottles per row: 3 for small boards, then two rows.
function columnsFor(count) {
  return count <= 6 ? 3 : Math.ceil(count / 2);
}

// The Color Sort game: levels, the daily puzzle and the levels screen.
// `progress` is the whole saved progress (see progress.js), owned by Main.
export default function ColorSort({ progress, setProgress, onHome }) {
  useEffect(() => {
    prepareInterstitial();
  }, []);
  const [showLevels, setShowLevels] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [mode, setMode] = useState('level'); // 'level' or 'daily'
  const today = dateKey();

  const onBoardChange = useCallback(
    board => setProgress(p => ({ ...p, board })),
    [setProgress],
  );
  const onSpendCoins = useCallback(
    amount => setProgress(p => ({ ...p, coins: p.coins - amount })),
    [setProgress],
  );
  const onDailyBoardChange = useCallback(
    board => setProgress(p => ({ ...p, daily: { ...p.daily, board } })),
    [setProgress],
  );

  // Winning today's puzzle grows the streak (once per day) and keeps the best stars.
  const onDailyWin = useCallback(
    (_n, moves, par) =>
      setProgress(p => {
        const got = starsFor(moves, par);
        const before = wonToday(p.daily, today) ? p.daily.stars : 0;
        if (wonToday(p.daily, today) && got <= before) return p;
        return {
          ...p,
          coins: p.coins + winReward(true, before, got),
          daily: {
            ...afterDailyWin(p.daily, today),
            stars: Math.max(before, got),
          },
        };
      }),
    [today, setProgress],
  );

  // Keep the best stars for each level and open the next level.
  const onWin = useCallback(
    (n, moves, par) =>
      setProgress(p => {
        const before = p.stars[n] || 0;
        const best = Math.max(before, starsFor(moves, par));
        if (best === p.stars[n] && p.unlocked > n) return p;
        return {
          ...p,
          coins: p.coins + winReward(false, before, best),
          stars: { ...p.stars, [n]: best },
          unlocked: Math.max(p.unlocked, n + 1),
        };
      }),
    [setProgress],
  );

  if (showLevels) {
    return (
      <LevelSelect
        progress={progress}
        setProgress={setProgress}
        themeKey={progress.themeKey}
        onClose={() => setShowLevels(false)}
        onPick={n => {
          // Picking the level already in progress keeps its board.
          setProgress(p => ({
            ...p,
            levelNumber: n,
            board: n === p.levelNumber ? p.board : null,
          }));
          setMode('level');
          setShowLevels(false);
        }}
      />
    );
  }

  const daily = mode === 'daily';
  // Only today's saved daily board is continued; an older one is replaced.
  const dailyBoard =
    progress.daily.board?.level.key === today ? progress.daily.board : null;
  const streak = currentStreak(progress.daily, today);
  // Best stars already won on the board being played (0 = not won yet).
  const bestStars = daily
    ? wonToday(progress.daily, today)
      ? progress.daily.stars
      : 0
    : progress.stars[progress.levelNumber] || 0;

  // The key gives each level (and each day's puzzle) a fresh board, history and animations.
  return (
    <View style={styles.fill}>
      <Game
        key={daily ? `daily-${today}` : progress.levelNumber}
        daily={daily}
        levelNumber={progress.levelNumber}
        savedBoard={daily ? dailyBoard : progress.board}
        themeKey={progress.themeKey}
        streak={streak}
        coins={progress.coins}
        bestStars={bestStars}
        allStars={totalStars(progress.stars)}
        onSpendCoins={onSpendCoins}
        dailyDone={wonToday(progress.daily, today)}
        today={today}
        onBoardChange={daily ? onDailyBoardChange : onBoardChange}
        onWin={daily ? onDailyWin : onWin}
        onOpenLevels={() => setShowLevels(true)}
        onOpenSettings={() => setShowSettings(true)}
        onHome={onHome}
        onOpenDaily={() => setMode('daily')}
        onBackToLevels={() => setMode('level')}
        onNext={() =>
          showInterstitialThen(() =>
            setProgress(p => ({
              ...p,
              levelNumber: p.levelNumber + 1,
              board: null,
            })),
          )
        }
      />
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

function Game({
  daily,
  levelNumber,
  savedBoard,
  themeKey,
  streak,
  coins,
  bestStars,
  allStars,
  onSpendCoins,
  dailyDone,
  today,
  onBoardChange,
  onWin,
  onOpenLevels,
  onOpenSettings,
  onOpenDaily,
  onBackToLevels,
  onNext,
  onHome,
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // A saved board continues where the player left off; otherwise build the level.
  const [level, setLevel] = useState(
    () =>
      savedBoard?.level ??
      (daily ? makeDailyLevel(today) : makeLevel(levelNumber, dateKey())),
  );
  const [tubes, setTubes] = useState(() => savedBoard?.tubes ?? level.tubes);
  const [history, setHistory] = useState(() => savedBoard?.history ?? []);

  useEffect(() => {
    onBoardChange({ level, tubes, history });
  }, [level, tubes, history, onBoardChange]);
  const [selected, setSelected] = useState(null);
  const [hintMove, setHintMove] = useState(null);
  const [message, setMessage] = useState('');
  const [pouring, setPouring] = useState(null); // { from, to, color }
  const [stream, setStream] = useState(null); // { x, y, h, color }
  const [sparkles, setSparkles] = useState([]); // [{ id, x, y, color }]
  const [celebrate, setCelebrate] = useState(false); // confetti after a win
  const busy = useRef(false);

  const theme = THEMES[themeKey];
  const won = isSolved(tubes);
  const moves = history.length;
  const stars = won ? starsFor(moves, level.par) : 0;

  // Coins won, worked out once when the puzzle becomes solved (before the
  // new stars are saved, so `bestStars` is still the old best).
  const [earned, setEarned] = useState(0);
  const [newTheme, setNewTheme] = useState(null); // a theme this win opened
  const wasWon = useRef(false);
  useEffect(() => {
    if (won && !wasWon.current) {
      setEarned(winReward(daily, bestStars, stars));
      const after = allStars - bestStars + Math.max(bestStars, stars);
      setNewTheme(daily ? null : newlyUnlockedTheme(allStars, after));
    }
    wasWon.current = won;
  }, [won, daily, bestStars, stars, allStars]);

  useEffect(() => {
    if (won) onWin(levelNumber, moves, level.par);
  }, [won, levelNumber, moves, level.par, onWin]);

  // Bottles in rows, centred. Bigger levels get more bottles per row.
  const boardW = Math.min(width, 420);
  const tubeCount = tubes.length;
  const cols = columnsFor(tubeCount);
  const rows = Math.ceil(tubeCount / cols);
  const positions = useMemo(
    () =>
      Array.from({ length: tubeCount }, (_, i) => {
        const row = Math.floor(i / cols);
        const inRow = row === rows - 1 ? tubeCount - row * cols : cols;
        const slot = boardW / cols;
        const rowStart = (boardW - inRow * slot) / 2; // centre a shorter last row
        return {
          x: rowStart + slot * (i % cols) + slot / 2 - TUBE_W / 2,
          y: row * (TUBE_H + ROW_GAP) + 40,
        };
      }),
    [tubeCount, boardW, cols, rows],
  );

  const lift = useRef(tubes.map(() => new Animated.Value(0))).current;
  const move = useRef(
    tubes.map(() => new Animated.ValueXY({ x: 0, y: 0 })),
  ).current;
  const tilt = useRef(tubes.map(() => new Animated.Value(0))).current;
  const shake = useRef(tubes.map(() => new Animated.Value(0))).current;
  const bounce = useRef(tubes.map(() => new Animated.Value(1))).current;

  const setLift = (i, up) =>
    Animated.timing(lift[i], {
      toValue: up ? -22 : 0,
      duration: 140,
      useNativeDriver: true,
    }).start();

  const doPour = useCallback(
    (from, to) => {
      busy.current = true;
      setHintMove(null);
      setMessage('');
      const color = topColor(tubes[from]);
      const amount = pourAmount(tubes, from, to);
      const after = pour(tubes, from, to);
      const side = positions[to].x >= positions[from].x ? 1 : -1;
      const rad = (TILT * Math.PI) / 180;
      // Place the tilted tube so its mouth sits just above the target's mouth.
      const mouthX = (TUBE_H / 2) * Math.sin(rad);
      const mouthY = (TUBE_H / 2) * Math.cos(rad);
      const target = {
        x: positions[to].x - positions[from].x - side * mouthX,
        y: positions[to].y - positions[from].y - 26 + mouthY - TUBE_H / 2,
      };
      setPouring({ from, to });

      Animated.sequence([
        Animated.parallel([
          Animated.timing(move[from], {
            toValue: target,
            duration: 320,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(tilt[from], {
            toValue: side,
            duration: 320,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(lift[from], {
            toValue: 0,
            duration: 320,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => {
        feedback.pour();
        const surface =
          positions[to].y + TUBE_H - 2 - tubes[to].length * LAYER_H;
        setStream({
          x: positions[to].x + TUBE_W / 2 - 3,
          y: positions[to].y - 26,
          h: surface - positions[to].y + 26,
          color,
        });
        setTubes(after);
        setHistory(h => [...h, tubes]);
        const filled =
          after[to].length === CAPACITY &&
          after[to].every(c => c === after[to][0]);
        const levelWon = isSolved(after);
        setTimeout(() => {
          setStream(null);
          Animated.parallel([
            Animated.timing(move[from], {
              toValue: { x: 0, y: 0 },
              duration: 300,
              easing: Easing.inOut(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(tilt[from], {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
          ]).start(() => {
            setPouring(null);
            busy.current = false;
            if (levelWon) {
              setCelebrate(true);
              feedback.win();
            }
          });
          if (filled) {
            // The bottle is now one color: sparkle, bounce and pop.
            const id = Date.now();
            setSparkles(list => [
              ...list,
              {
                id,
                x: positions[to].x + TUBE_W / 2,
                y: positions[to].y + TOP_GAP,
                color,
              },
            ]);
            setTimeout(
              () => setSparkles(list => list.filter(sp => sp.id !== id)),
              800,
            );
            Animated.sequence([
              Animated.timing(bounce[to], {
                toValue: 1.08,
                duration: 110,
                useNativeDriver: true,
              }),
              Animated.spring(bounce[to], {
                toValue: 1,
                friction: 3,
                useNativeDriver: true,
              }),
            ]).start();
            if (!levelWon) feedback.bottleDone();
          }
        }, 180 + amount * 120);
      });
    },
    [tubes, positions, move, tilt, lift, bounce],
  );

  const onTubePress = i => {
    if (busy.current || won) return;
    setMessage('');
    if (selected === null) {
      if (!tubes[i].length) return;
      setSelected(i);
      setLift(i, true);
      return;
    }
    if (selected === i) {
      setSelected(null);
      setLift(i, false);
      return;
    }
    if (canPour(tubes, selected, i)) {
      const from = selected;
      setSelected(null);
      doPour(from, i);
    } else {
      // Wrong target: shake the lifted tube, say why, and keep it selected.
      setMessage(pourBlockedReason(tubes, selected, i));
      feedback.wrong();
      const s = shake[selected];
      Animated.sequence(
        [10, -10, 8, -8, 0].map(v =>
          Animated.timing(s, {
            toValue: v,
            duration: 50,
            useNativeDriver: true,
          }),
        ),
      ).start();
    }
  };

  const clearSelection = () => {
    if (selected !== null) setLift(selected, false);
    setSelected(null);
    setHintMove(null);
    setMessage('');
  };

  const onUndo = () => {
    if (busy.current || !history.length) return;
    clearSelection();
    setTubes(history[history.length - 1]);
    setHistory(h => h.slice(0, -1));
  };

  const onRestart = () => {
    if (busy.current) return;
    clearSelection();
    setCelebrate(false);
    setEarned(0);
    setNewTheme(null);
    setTubes(level.tubes);
    setHistory([]);
  };

  // A hint costs coins; it is free to see the same hint again, and nothing is
  // charged when there is no way to win.
  const onHint = () => {
    if (busy.current || won || hintMove) return;
    clearSelection();
    if (coins < HINT_COST) {
      setMessage(`A hint costs ${HINT_COST} coins. Win levels to earn more!`);
      feedback.wrong();
      return;
    }
    const h = hint(tubes);
    if (!h) {
      setMessage('No way to win from here. Try Undo or Restart.');
      return;
    }
    onSpendCoins(HINT_COST);
    setHintMove(h);
  };

  // One extra empty bottle, bought with coins, once per level. It is added to the
  // level itself, so Restart keeps it and it is saved with the board.
  const onAddBottle = () => {
    if (busy.current || won || level.extraBottle) return;
    clearSelection();
    if (coins < BOTTLE_COST) {
      setMessage(
        `An extra bottle costs ${BOTTLE_COST} coins. Win levels to earn more!`,
      );
      feedback.wrong();
      return;
    }
    onSpendCoins(BOTTLE_COST);
    lift.push(new Animated.Value(0));
    move.push(new Animated.ValueXY({ x: 0, y: 0 }));
    tilt.push(new Animated.Value(0));
    shake.push(new Animated.Value(0));
    bounce.push(new Animated.Value(1));
    setLevel(l => ({ ...l, tubes: [...l.tubes, []], extraBottle: true }));
    setTubes(t => [...t, []]);
    setHistory(h => h.map(t => [...t, []]));
    setMessage('An empty bottle was added!');
    feedback.bottleDone();
  };

  const boardH = rows * TUBE_H + (rows - 1) * ROW_GAP + 70;
  // Shrink the board on short screens so the buttons never cover the tubes.
  // CHROME_H is the height of the title, move counter, message and buttons.
  const CHROME_H = 280;
  const scale = Math.min(
    1,
    (height - insets.top - insets.bottom - CHROME_H) / boardH,
  );

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <Background themeKey={themeKey} width={width} height={height} />

      <View style={styles.header}>
        <View style={shared.headerLeft}>
          <Pressable
            onPress={onHome}
            disabled={!!pouring}
            accessibilityRole="button"
            accessibilityLabel="Home"
            hitSlop={8}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.title, { color: theme.text }]}
            >
              ‹ Color Sort
            </Text>
          </Pressable>
          <Text style={[styles.sub, { color: theme.muted }]}>
            {daily
              ? `Daily puzzle · ${shortDate(level.key)}`
              : `Level ${levelNumber} · ${level.colors} colors`}
          </Text>
        </View>
        <View style={styles.headerButtons}>
          <CoinPill coins={coins} theme={theme} />
          <Button
            icon="levels"
            accessibilityLabel="Levels"
            theme={theme}
            onPress={onOpenLevels}
            disabled={!!pouring}
            small
          />
          <Button
            icon="settings"
            accessibilityLabel="Settings"
            theme={theme}
            onPress={onOpenSettings}
            small
          />
        </View>
      </View>

      <Pressable
        onPress={daily ? onBackToLevels : onOpenDaily}
        disabled={!!pouring}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.banner,
          {
            backgroundColor: daily
              ? theme.button
              : dailyDone
              ? theme.button
              : theme.colors[0],
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Text
          style={[
            styles.bannerText,
            { color: daily || dailyDone ? theme.text : '#1a1030' },
          ]}
        >
          {daily
            ? `← Back to Level ${levelNumber}`
            : dailyDone
            ? `✓ Today's puzzle done  ·  🔥 ${streak}`
            : streak > 0
            ? `📅 Today's puzzle  ·  🔥 ${streak} — keep it going!`
            : "📅 Today's puzzle  ·  start a 🔥 streak"}
        </Text>
      </Pressable>

      <Text style={[styles.moves, { color: theme.text }]}>Moves: {moves}</Text>
      <Text style={[styles.message, { color: theme.muted }]}>
        {message ||
          (hintMove
            ? 'Hint: pour the white-outlined bottle into the yellow-outlined one'
            : 'Tap a bottle, then tap where to pour')}
      </Text>

      <View
        style={[
          styles.board,
          { width: boardW * scale, height: boardH * scale },
        ]}
      >
        <View
          style={{
            width: boardW,
            height: boardH,
            transformOrigin: 'top left',
            transform: [{ scale }],
          }}
        >
          {tubes.map((tube, i) => {
            const rotate = tilt[i].interpolate({
              inputRange: [-1, 0, 1],
              outputRange: [`-${TILT}deg`, '0deg', `${TILT}deg`],
            });
            const isHintFrom = hintMove && hintMove[0] === i;
            const isHintTo = hintMove && hintMove[1] === i;
            const highlight = isHintFrom
              ? '#ffffff'
              : isHintTo
              ? '#ffe066'
              : selected === i
              ? '#ffffff'
              : null;
            return (
              <Animated.View
                key={i}
                style={{
                  position: 'absolute',
                  left: positions[i].x,
                  top: positions[i].y,
                  zIndex: pouring && pouring.from === i ? 10 : 1,
                  elevation: pouring && pouring.from === i ? 10 : 1,
                  transform: [
                    { translateX: Animated.add(move[i].x, shake[i]) },
                    { translateY: Animated.add(move[i].y, lift[i]) },
                    { rotate },
                    { scale: bounce[i] },
                  ],
                }}
              >
                <Pressable onPress={() => onTubePress(i)} hitSlop={12}>
                  <Tube tube={tube} theme={theme} highlight={highlight} />
                </Pressable>
              </Animated.View>
            );
          })}
          {sparkles.map(sp => (
            <Sparkle
              key={sp.id}
              x={sp.x}
              y={sp.y}
              color={theme.colors[sp.color]}
            />
          ))}
          {stream && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: stream.x,
                top: stream.y,
                width: 6,
                height: stream.h,
                borderRadius: 3,
                backgroundColor: theme.colors[stream.color],
                zIndex: 5,
                elevation: 5,
              }}
            />
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          label="Undo"
          theme={theme}
          onPress={onUndo}
          disabled={!history.length}
          compact
        />
        <Button
          label="Restart"
          theme={theme}
          onPress={onRestart}
          disabled={!history.length}
          compact
        />
        <Button
          label={`Hint 🪙${HINT_COST}`}
          accessibilityLabel="Hint"
          theme={theme}
          onPress={onHint}
          disabled={won}
          compact
        />
        <Button
          label={`+Bottle 🪙${BOTTLE_COST}`}
          accessibilityLabel="Add a bottle"
          theme={theme}
          onPress={onAddBottle}
          disabled={won || !!level.extraBottle}
          compact
        />
      </View>

      {won && !pouring && (
        <View style={styles.overlay}>
          {celebrate && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[styles.card, { backgroundColor: theme.button }]}>
            <Text style={[styles.winTitle, { color: theme.text }]}>
              {daily ? 'Daily puzzle solved!' : `Level ${levelNumber} solved!`}
            </Text>
            <PopStars count={stars} size={44} />
            <Text style={[styles.winText, { color: theme.text }]}>
              {moves} moves{'  ·  '}
              {level.parIsBest ? 'best possible' : 'target'} is {level.par}
            </Text>
            {stars < 3 && (
              <Text style={[styles.winText, { color: theme.muted }]}>
                Finish in {level.par} moves for 3 stars
              </Text>
            )}
            {earned > 0 && (
              <Text style={[styles.coinsWon, { color: '#ffd84d' }]}>
                +{earned} 🪙
              </Text>
            )}
            {newTheme && (
              <Text style={[styles.newTheme, { color: theme.text }]}>
                🎨 New theme unlocked: {THEMES[newTheme].name}!{'\n'}Try it in ⚙
                Settings
              </Text>
            )}
            {daily ? (
              <>
                <Text style={[styles.streakText, { color: theme.text }]}>
                  🔥 {streak}-day streak
                </Text>
                <Text style={[styles.winText, { color: theme.muted }]}>
                  A new puzzle arrives tomorrow
                </Text>
              </>
            ) : (
              <Text style={[styles.winText, { color: theme.muted }]}>
                Next level: {levelSettings(levelNumber + 1).colors} colors
              </Text>
            )}
            <View style={styles.winButtons}>
              <Pressable
                onPress={onRestart}
                style={[styles.button, { backgroundColor: theme.bgTop }]}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>
                  Replay
                </Text>
              </Pressable>
              <Pressable
                onPress={daily ? onBackToLevels : onNext}
                style={[styles.button, { backgroundColor: theme.colors[0] }]}
              >
                <Text style={[styles.buttonText, { color: '#1a1030' }]}>
                  {daily ? 'Back to levels' : 'Next level'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = {
  ...shared,
  ...StyleSheet.create({
    banner: {
      marginTop: 14,
      paddingVertical: 10,
      paddingHorizontal: 18,
      borderRadius: 22,
      maxWidth: 380,
    },
    bannerText: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
    streakText: { fontSize: 20, fontWeight: '800', marginTop: 6 },
    moves: { fontSize: 18, fontWeight: '700', marginTop: 18 },
    board: { marginTop: 10 },
    newTheme: {
      fontSize: 15,
      fontWeight: '700',
      marginTop: 8,
      textAlign: 'center',
    },
    levelScroll: { width: '100%', maxWidth: 420, marginTop: 16 },
    sparkle: { position: 'absolute', zIndex: 20, elevation: 20 },
    sparkleBit: {
      position: 'absolute',
      width: 8,
      height: 8,
      marginLeft: -4,
      marginTop: -4,
    },
    footer: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 'auto',
      marginBottom: 24,
      paddingHorizontal: 8,
    },
  }),
};
