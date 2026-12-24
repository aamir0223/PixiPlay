import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BackHandler,
  Animated,
  Easing,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from './screen';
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
import {
  Background,
  Confetti,
  PopStars,
  THEMES,
  shared,
  Popup,
  QuitPopup,
} from './ui';
import { SettingsPanel } from './SettingsPage';
import { HowToPlay, useQuitAsk, guardedBack } from './GameMenu';
import LevelScreen from './LevelScreen';
import { Action, CoinsPlus, GameSign, MoreCoins, RoundButton } from './GameTop';
import { HintsContext } from './hints';
import { prepareInterstitial, showInterstitialThen } from './ads';
import { skinned } from './skin';

const TUBE_W = 60;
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
  const fillPath = tubePath(TUBE_W, TUBE_H, 5);
  const glass = tubePath(TUBE_W, TUBE_H, 3);
  return (
    <Svg width={TUBE_W} height={TUBE_H}>
      <Defs>
        <ClipPath id="inside">
          <Path d={fillPath + ' Z'} />
        </ClipPath>
      </Defs>
      {highlight && (
        <Path
          d={glass}
          fill="none"
          stroke={highlight}
          strokeOpacity={0.45}
          strokeWidth={9}
        />
      )}
      <Path d={glass + ' Z'} fill="rgba(200,235,255,0.14)" />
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
        x={11}
        y={TOP_GAP}
        width={7}
        height={TUBE_H - TOP_GAP - 34}
        rx={3.5}
        fill="rgba(255,255,255,0.35)"
      />
      <Path
        d={glass}
        fill="none"
        stroke={highlight || 'rgba(255,255,255,0.85)'}
        strokeWidth={highlight ? 3 : 2.5}
      />
      <Rect
        x={1.5}
        y={1.5}
        width={TUBE_W - 3}
        height={9}
        rx={4.5}
        fill="rgba(255,255,255,0.3)"
        stroke={highlight || '#ffffff'}
        strokeWidth={2}
      />
    </Svg>
  );
}

// The dashed arrow a hint draws from one bottle to the other.
function HintArrow({ from, to, width, height }) {
  const x1 = from.x + TUBE_W / 2;
  const x2 = to.x + TUBE_W / 2;
  const y1 = from.y - 4;
  const y2 = to.y - 6;
  const top = Math.min(y1, y2) - 38;
  return (
    <View pointerEvents="none" style={styles.arrow}>
      <Svg width={width} height={height}>
        <Path
          d={`M${x1},${y1} C${x1},${top} ${x2},${top} ${x2},${y2 - 8}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth={4}
          strokeDasharray="8 7"
          strokeLinecap="round"
        />
        <Path
          d={`M${x2 - 9},${y2 - 12} L${x2 + 9},${y2 - 12} L${x2},${y2 + 2} Z`}
          fill="#ffffff"
        />
      </Svg>
    </View>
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
function LevelSelect({ progress, setProgress, onPick, onClose, onDaily }) {
  const today = dateKey();
  const done = wonToday(progress.daily, today);
  const streak = currentStreak(progress.daily, today);
  return (
    <LevelScreen
      gameKey="colorsort"
      title="Color Sort"
      subtitle="Pour the colors until every bottle holds one"
      howTo={
        <>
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
          <Pressable
            onPress={onDaily}
            accessibilityRole="button"
            style={({ pressed }) => [styles.daily, pressed && styles.pressed]}
          >
            <Text style={styles.dailyText}>
              {done
                ? `✓ Today's puzzle done  ·  🔥 ${streak}`
                : streak > 0
                ? `📅 Today's puzzle  ·  🔥 ${streak} — keep it going!`
                : "📅 Today's puzzle  ·  start a 🔥 streak"}
            </Text>
          </Pressable>
        </>
      }
      stars={progress.stars}
      unlocked={progress.unlocked}
      current={progress.levelNumber}
      progress={progress}
      setProgress={setProgress}
      backLabel="Home"
      onBack={onClose}
      onPick={onPick}
    />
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
  // Like the other games, Color Sort opens on its level page.
  const [showLevels, setShowLevels] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [mode, setMode] = useState('level'); // 'level' or 'daily'
  const today = dateKey();

  // Android's back button goes from a level back to the level page.
  useEffect(() => {
    if (showLevels) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      guardedBack(() => setShowLevels(true));
      return true;
    });
    return () => sub.remove();
  }, [showLevels]);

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
        onClose={onHome}
        onDaily={() => {
          setMode('daily');
          setShowLevels(false);
        }}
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
        onSpendCoins={onSpendCoins}
        setProgress={setProgress}
        today={today}
        onBoardChange={daily ? onDailyBoardChange : onBoardChange}
        onWin={daily ? onDailyWin : onWin}
        onOpenLevels={() => setShowLevels(true)}
        onOpenSettings={() => setShowSettings(true)}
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
  onSpendCoins,
  setProgress,
  today,
  onBoardChange,
  onWin,
  onOpenLevels,
  onOpenSettings,
  onNext,
}) {
  const { width, height } = useScreenSize();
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
  const [showCoins, setShowCoins] = useState(false);
  const hints = useContext(HintsContext);

  const theme = THEMES[themeKey];
  const won = isSolved(tubes);
  const { asking, ask, resume } = useQuitAsk(won, onOpenLevels);
  const moves = history.length;
  const stars = won ? starsFor(moves, level.par) : 0;

  // Coins won, worked out once when the puzzle becomes solved (before the
  // new stars are saved, so `bestStars` is still the old best).
  const [earned, setEarned] = useState(0);
  const wasWon = useRef(false);
  useEffect(() => {
    if (won && !wasWon.current) {
      setEarned(winReward(daily, bestStars, stars));
    }
    wasWon.current = won;
  }, [won, daily, bestStars, stars]);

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
  const CHROME_H = 316;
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
        <RoundButton
          back
          icon="back"
          label="Back"
          onPress={ask}
          disabled={!!pouring}
        />
        <GameSign title="Color Sort" />
        <CoinsPlus coins={coins} onPlus={() => setShowCoins(true)} />
        <RoundButton
          icon="levels"
          label="Levels"
          onPress={onOpenLevels}
          disabled={!!pouring}
        />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={onOpenSettings}
        />
      </View>

      <View style={[styles.pill, styles.levelPill]}>
        {daily ? (
          <Text style={styles.pillText}>
            Daily puzzle · {shortDate(level.key)}
          </Text>
        ) : (
          <Text style={styles.pillText}>
            Level {levelNumber} ·{' '}
            <Text style={styles.goldText}>{`${level.colors} colors`}</Text>
          </Text>
        )}
      </View>
      <View style={styles.pill}>
        <Text style={styles.pillText}>
          Moves: <Text style={styles.goldText}>{moves}</Text>
        </Text>
      </View>
      <View style={[styles.pill, styles.tipPill]}>
        <Text style={styles.tipHand}>👆</Text>
        <Text style={styles.tipText}>
          {message ||
            (hintMove
              ? 'Hint: follow the arrow'
              : 'Tap a bottle, then tap where to pour')}
        </Text>
      </View>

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
            const highlight = isHintTo
              ? '#ffe066'
              : isHintFrom || selected === i
              ? '#6dff8a'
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
          {hintMove && (
            <HintArrow
              from={positions[hintMove[0]]}
              to={positions[hintMove[1]]}
              width={boardW}
              height={boardH}
            />
          )}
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
        <Action
          icon="undo"
          label="Undo"
          name="Undo"
          color="#8b3fd9"
          edge="#c79cff"
          onPress={onUndo}
          disabled={!history.length}
        />
        <Action
          icon="restart"
          label="Restart"
          name="Restart"
          color="#1677e0"
          edge="#8fd0ff"
          onPress={onRestart}
          disabled={!history.length}
        />
        {hints && (
          <Action
            icon="hint"
            label={`Hint 🪙${HINT_COST}`}
            name="Hint"
            color="#f5850f"
            edge="#ffd27a"
            onPress={onHint}
            disabled={won}
          />
        )}
        <Action
          icon="bottle"
          label={`+Bottle 🪙${BOTTLE_COST}`}
          name="Add a bottle"
          color="#2fae3b"
          edge="#a6f29a"
          onPress={onAddBottle}
          disabled={won || !!level.extraBottle}
        />
      </View>

      {showCoins && (
        <MoreCoins
          theme={theme}
          setProgress={setProgress}
          onClose={() => setShowCoins(false)}
        />
      )}

      {asking && (
        <QuitPopup
          theme={theme}
          onQuit={onOpenLevels}
          onResume={resume}
          saved
        />
      )}

      {won && !pouring && (
        <Popup>
          {celebrate && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[styles.card]}>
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
                style={[styles.button, shared.popSecondary]}
              >
                <Text style={[styles.buttonText, { color: theme.text }]}>
                  Replay
                </Text>
              </Pressable>
              <Pressable
                onPress={daily ? onOpenLevels : onNext}
                style={[styles.button, shared.popPrimary]}
              >
                <Text style={[styles.buttonText, { color: '#130a3a' }]}>
                  {daily ? 'Back to levels' : 'Next level'}
                </Text>
              </Pressable>
            </View>
          </View>
        </Popup>
      )}
    </View>
  );
}

const styles = {
  ...shared,
  ...skinned(
    StyleSheet.create({
      levelsTitle: {
        alignSelf: 'stretch',
        paddingHorizontal: 20,
        marginTop: 20,
        marginBottom: 4,
        fontSize: 20,
        fontWeight: '800',
      },
      streakText: { fontSize: 20, fontWeight: '800', marginTop: 6 },
      board: { marginTop: 8 },
      header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        alignSelf: 'stretch',
        paddingHorizontal: 10,
        marginTop: 6,
      },
      pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 8,
        paddingHorizontal: 20,
        paddingVertical: 5,
        borderRadius: 20,
        backgroundColor: 'rgba(8,45,110,0.9)',
        borderWidth: 2,
        borderColor: '#4f9fe8',
      },
      levelPill: { marginTop: 14 },
      pillText: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
      goldText: { color: '#ffd23f' },
      tipPill: { maxWidth: '94%', paddingHorizontal: 14 },
      tipHand: { fontSize: 18 },
      tipText: {
        flexShrink: 1,
        color: '#ffffff',
        fontSize: 13,
        fontWeight: '800',
        textAlign: 'center',
      },
      daily: {
        alignSelf: 'center',
        marginTop: 8,
        paddingHorizontal: 18,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#ffd23f',
        borderWidth: 2,
        borderColor: '#fff1b0',
      },
      dailyText: { color: '#130a3a', fontSize: 14, fontWeight: '900' },
      arrow: { position: 'absolute', left: 0, top: 0, zIndex: 6 },
      pressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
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
        alignSelf: 'stretch',
        gap: 8,
        marginTop: 'auto',
        marginBottom: 16,
        paddingHorizontal: 10,
      },
    }),
  ),
};
