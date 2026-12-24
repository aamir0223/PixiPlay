// Balance Scale: put weights on the two pans until both weigh the same.
// Drag a weight up to a pan, or tap it and then tap a pan. Tap a weight on a
// pan to take it back. Then press Check.
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  PanResponder,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from '../screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../text';
import { feedback } from '../feedback';
import { HINT_COST, winReward } from '../coins';
import { HintsContext } from '../hints';
import { GameMenu, usePlaying, useQuitAsk } from '../GameMenu';
import {
  Background,
  Confetti,
  PopStars,
  Popup,
  QuitPopup,
  THEMES,
  shared,
} from '../ui';
import {
  Action,
  CoinsPlus,
  GameSign,
  MoreCoins,
  RoundButton,
} from '../GameTop';
import { SettingsPanel } from '../SettingsPage';
import { skinned } from '../skin';
import { Beam, COLORS, LOCKED, Pan, Stand, Weight } from './art';
import {
  hint,
  judge,
  makeLevel,
  move,
  newRound,
  starsFor,
  totals,
} from './logic';

const LOGO = require('../art/timetwin/logo.png');
const INK = '#130a3a';

const rules = [
  ['⚖️', 'Make both sides of the scale weigh the same!'],
  [
    '👆',
    'Drag a weight up to a side. Or tap a weight, then tap a side. Tap a weight on the scale to take it back.',
  ],
  ['🔢', 'Each level says how many weights you must use, or more.'],
  ['🔒', 'Grey weights are stuck on the scale.'],
  ['✅', 'Press Check when both numbers are equal.'],
  ['⭐', 'A wrong check is a try. One try or none = 3 ★.'],
];

// A weight in the tray: drag it up to a pan, or tap to pick it.
function TrayWeight({ value, size, colors, selected, onTap, onDrop }) {
  const offset = useRef(new Animated.ValueXY()).current;
  const [dragging, setDragging] = useState(false);
  const latest = useRef({});
  latest.current = { onTap, onDrop };
  const pan = useMemo(() => {
    const back = () => {
      setDragging(false);
      offset.setValue({ x: 0, y: 0 });
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => setDragging(true),
      onPanResponderMove: (_, g) => offset.setValue({ x: g.dx, y: g.dy }),
      onPanResponderRelease: (_, g) => {
        back();
        if (Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8) latest.current.onTap();
        else if (g.dy < -50) latest.current.onDrop(g.moveX);
      },
      onPanResponderTerminate: back,
      onPanResponderTerminationRequest: () => false,
    });
  }, [offset]);
  return (
    <Animated.View
      {...pan.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Weight ${value}`}
      accessibilityState={{ selected }}
      onAccessibilityTap={onTap}
      style={[
        { transform: offset.getTranslateTransform() },
        dragging && styles.dragging,
      ]}
    >
      <Weight value={value} size={size} colors={colors} lifted={selected} />
    </Animated.View>
  );
}

// One level.
function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const hints = useContext(HintsContext);
  const puzzle = useMemo(() => makeLevel(level), [level]);
  const saved =
    progress.scale.round?.level === level ? progress.scale.round : null;
  const [round, setRound] = useState(() => saved ?? newRound(level));
  const [selected, setSelected] = useState(null); // tray number
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showCoins, setShowCoins] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const { left, right } = totals(puzzle, round.placed);
  const used = Object.keys(round.placed).length;

  // Sizes: the scale takes what height the rest of the screen leaves.
  const stageW = Math.floor(
    Math.min(
      width - 16,
      420,
      (height - insets.top - insets.bottom - 465) / 0.62,
    ),
  );
  const stageH = Math.floor(stageW * 0.62);
  const panW = Math.floor(stageW * 0.4);
  const panH = Math.floor(stageH * 0.6);
  const beamW = stageW - panW + 24;
  const pivotY = 25;
  const arm = beamW / 2 - 12;
  const onPan = Math.floor(panW / 4.3);
  const traySize = Math.floor(Math.min((width - 60) / 5, 64));

  // The scale tips towards the heavier side.
  const tilt = useRef(new Animated.Value(0)).current;
  const target = Math.max(-1, Math.min(1, (right - left) / 6));
  useEffect(() => {
    Animated.spring(tilt, {
      toValue: target,
      useNativeDriver: true,
      friction: 6,
      tension: 60,
    }).start();
  }, [target, tilt]);
  const MAX_TILT = 9; // degrees
  const drop = arm * Math.sin((MAX_TILT * Math.PI) / 180);
  const along = ([from, to]) =>
    tilt.interpolate({ inputRange: [-1, 1], outputRange: [from, to] });
  const rotate = along([`-${MAX_TILT}deg`, `${MAX_TILT}deg`]);

  // Save after every change; a finished level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      scale: { ...p.scale, round: result ? null : round },
    }));
  }, [round, result, setProgress]);

  const put = (i, side) => {
    if (result) return;
    setRound(r => move(puzzle, r, i, side));
    setSelected(null);
    setMessage('');
    feedback.pour();
  };
  const pick = i => {
    if (result) return;
    setSelected(selected === i ? null : i);
    setMessage(selected === i ? '' : 'Now tap a side of the scale');
  };
  const tapPan = side => {
    if (selected !== null) put(selected, side);
    else if (!result) setMessage('Tap a weight first');
  };

  const check = () => {
    if (result) return;
    const verdict = judge(puzzle, round.placed);
    if (verdict !== 'balanced') {
      setRound({ ...round, tries: round.tries + 1 });
      setMessage(
        verdict === 'more'
          ? `Equal! Now use at least ${puzzle.need} weights.`
          : `Not equal yet: left ${left}, right ${right}.`,
      );
      feedback.wrong();
      return;
    }
    const stars = starsFor(round.tries);
    const coins = winReward(
      false,
      progress.scale.levels.stars[level] || 0,
      stars,
    );
    setResult({ stars, coins });
    setSelected(null);
    setProgress(p => {
      const lv = p.scale.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return {
        ...p,
        coins: p.coins + coins,
        scale: { levels, round: null },
      };
    });
    feedback.win();
  };

  const useHint = () => {
    if (result) return;
    if (progress.coins < HINT_COST) {
      setMessage(`A hint costs ${HINT_COST} coins`);
      feedback.wrong();
      return;
    }
    const next = hint(puzzle, round);
    if (!next) {
      setMessage('It is ready. Press Check!');
      return;
    }
    setProgress(p => ({ ...p, coins: p.coins - HINT_COST }));
    setRound(next);
    setSelected(null);
    setMessage('Hint: one weight moved to a good place');
    feedback.bottleDone();
  };

  const reset = () => {
    setResult(null);
    setRound(newRound(level));
    setSelected(null);
    setMessage('');
  };

  // One pan: its strings and bowl, with the weights standing in it.
  const pan = (side, name, x, shift) => (
    <Animated.View
      style={[
        styles.pan,
        {
          left: x,
          top: pivotY + 2,
          width: panW,
          height: panH,
          transform: [{ translateY: along(shift) }],
        },
      ]}
    >
      <Pressable
        onPress={() => tapPan(side)}
        accessibilityRole="button"
        accessibilityLabel={`${name} side`}
        style={StyleSheet.absoluteFill}
      >
        <Pan width={panW} height={panH} />
      </Pressable>
      <View style={[styles.load, { bottom: 22 }]} pointerEvents="box-none">
        {puzzle.locked[side].map((v, i) => (
          <Pressable
            key={`locked${i}`}
            onPress={() => setMessage('That weight is stuck')}
            accessibilityRole="button"
            accessibilityLabel={`Stuck ${v} on the ${name.toLowerCase()}`}
          >
            <Weight value={v} size={onPan} colors={LOCKED} />
          </Pressable>
        ))}
        {puzzle.tray.map((v, i) =>
          round.placed[i] === side ? (
            <Pressable
              key={i}
              onPress={() => put(i, null)}
              accessibilityRole="button"
              accessibilityLabel={`Weight ${v} on the ${name.toLowerCase()}`}
            >
              <Weight value={v} size={onPan} colors={COLORS[i]} />
            </Pressable>
          ) : null,
        )}
      </View>
    </Animated.View>
  );

  const box = (name, value) => (
    <View style={[styles.pill, styles.totalBox]}>
      <Text style={styles.totalLabel}>{name}</Text>
      <Text style={styles.totalNumber}>{value}</Text>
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
        <RoundButton back icon="back" label="Back" onPress={ask} />
        <Image source={LOGO} style={styles.logo} resizeMode="contain" />
        <CoinsPlus coins={progress.coins} onPlus={() => setShowCoins(true)} />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => setShowSettings(true)}
        />
      </View>
      <GameSign wide title="⚖️ Balance Scale" />
      <View style={[styles.pill, styles.levelPill]}>
        <Text style={styles.level}>Level {level}</Text>
        <View style={styles.divider} />
        <Text style={styles.goal}>Make both sides equal!</Text>
      </View>

      <View style={styles.totals}>
        {box('Left', left)}
        <Text style={styles.equals}>
          {left === right ? '=' : left > right ? '>' : '<'}
        </Text>
        {box('Right', right)}
      </View>

      <View style={styles.stageArea}>
        <View style={{ width: stageW, height: stageH }}>
          <View style={styles.stand} pointerEvents="none">
            <Stand width={stageW} height={stageH} pivotY={pivotY} />
          </View>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.beam,
              { left: (stageW - beamW) / 2, transform: [{ rotate }] },
            ]}
          >
            <Beam width={beamW} />
          </Animated.View>
          {pan('L', 'Left', stageW / 2 - arm - panW / 2, [drop, -drop])}
          {pan('R', 'Right', stageW / 2 + arm - panW / 2, [-drop, drop])}
        </View>
      </View>

      <View style={styles.tray}>
        {puzzle.tray.map((v, i) =>
          round.placed[i] ? (
            <View key={i} style={{ width: traySize, height: traySize }} />
          ) : (
            <TrayWeight
              key={i}
              value={v}
              size={traySize}
              colors={COLORS[i]}
              selected={selected === i}
              onTap={() => pick(i)}
              onDrop={x => put(i, x < width / 2 ? 'L' : 'R')}
            />
          ),
        )}
      </View>

      <View style={[styles.pill, styles.tip]}>
        <Text style={styles.info}>ⓘ</Text>
        <Text style={styles.tipText}>
          {message || `Drag to both sides. Use ${puzzle.need}+ weights.`}
        </Text>
      </View>

      <View style={styles.tools}>
        <View style={styles.tool}>
          <Action
            row
            icon="restart"
            label="Reset"
            name="Reset"
            color="#0a5cc4"
            edge="#8fd0ff"
            onPress={reset}
            disabled={!used && !round.tries}
          />
        </View>
        <View style={styles.tool}>
          <Action
            row
            icon="check"
            label="Check"
            name="Check"
            color="#3fae1c"
            edge="#b4f58a"
            onPress={check}
            disabled={!used}
          />
        </View>
        {hints && (
          <View style={styles.tool}>
            <Action
              row
              icon="hint"
              label={`Hint 🪙${HINT_COST}`}
              name="Hint"
              color="#7a3ff0"
              edge="#c7a6ff"
              onPress={useHint}
            />
          </View>
        )}
      </View>

      {result && (
        <Popup>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={shared.card}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              Balanced!
            </Text>
            <PopStars count={result.stars} size={44} />
            <Text style={[shared.winText, { color: theme.text }]}>
              {left} = {right}
              {'  ·  '}
              {round.tries === 0
                ? 'First go!'
                : `${round.tries} ${round.tries === 1 ? 'try' : 'tries'}`}
            </Text>
            {result.coins > 0 && (
              <Text style={[shared.coinsWon, styles.gold]}>
                +{result.coins} 🪙
              </Text>
            )}
            <View style={shared.winButtons}>
              <Pressable
                onPress={reset}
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

// Balance Scale: the levels screen, or a level being played.
export default function Scale({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="scale"
        title="Balance Scale"
        subtitle="Make both sides equal"
        rules={rules}
        levels={progress.scale.levels}
        current={progress.scale.round?.level ?? progress.scale.levels.unlocked}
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
    logo: { width: 112, height: 46 },
    pill: {
      borderRadius: 22,
      backgroundColor: 'rgba(8,45,110,0.92)',
      borderWidth: 2,
      borderColor: '#6fb8f0',
    },
    levelPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 6,
      paddingHorizontal: 18,
      paddingVertical: 4,
    },
    level: { color: '#ffd23f', fontSize: 17, fontWeight: '900' },
    divider: { width: 1.5, height: 20, backgroundColor: '#6fb8f0' },
    goal: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
    totals: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 18,
      marginTop: 8,
    },
    totalBox: { width: 112, alignItems: 'center', paddingVertical: 2 },
    totalLabel: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
    totalNumber: {
      color: '#ffffff',
      fontSize: 26,
      lineHeight: 32,
      fontWeight: '900',
    },
    equals: { color: '#ffffff', fontSize: 34, fontWeight: '900' },
    stageArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    stand: { position: 'absolute', left: 0, top: 0 },
    beam: { position: 'absolute', top: 0 },
    pan: { position: 'absolute' },
    load: {
      position: 'absolute',
      left: 4,
      right: 4,
      flexDirection: 'row',
      flexWrap: 'wrap-reverse',
      justifyContent: 'center',
    },
    tray: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignSelf: 'stretch',
      gap: 8,
      marginHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 24,
      borderWidth: 3,
      borderColor: '#4fc3ff',
      backgroundColor: 'rgba(8,45,110,0.92)',
    },
    dragging: { zIndex: 5, elevation: 8 },
    tip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 8,
      marginHorizontal: 12,
      paddingHorizontal: 14,
      paddingVertical: 4,
    },
    info: { color: '#ffd23f', fontSize: 18, fontWeight: '900' },
    tipText: {
      flexShrink: 1,
      color: '#ffffff',
      fontSize: 13,
      fontWeight: '800',
    },
    tools: {
      flexDirection: 'row',
      alignSelf: 'stretch',
      gap: 8,
      paddingHorizontal: 10,
      marginTop: 10,
      marginBottom: 10,
    },
    tool: { flex: 1, flexDirection: 'row' },
    gold: { color: '#ffd84d' },
    darkText: { color: INK },
  }),
);
