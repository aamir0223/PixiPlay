// Memory Match: turn two cards over to find matching pairs.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { useScreenSize } from '../screen';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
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
import {
  closeOpen,
  flip,
  isDone,
  levelSettings,
  newRound,
  starsFor,
} from './logic';
import { skinned } from '../skin';

const rules = [
  ['🃏', 'All the cards are face down. Each picture is on two cards.'],
  ['👆', 'Tap a card to turn it over, then tap another one.'],
  [
    '✅',
    'If the two pictures match, they stay up. If not, they turn back – try to remember where they are!',
  ],
  ['🏁', 'Find all the pairs to finish the level.'],
  ['⭐', 'Fewer wrong tries = more stars.'],
  [
    '👀',
    'In the first levels you get a quick look at all the cards first. Stuck? Peek costs coins.',
  ],
];

const MISS_SHOW = 0.8; // seconds two wrong cards stay up
const PEEK_SHOW = 1.5;

// The back of a card: deep blue water with coral and bubbles.
function CardBack() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 100 125"
      preserveAspectRatio="none"
      style={StyleSheet.absoluteFill}
    >
      <Rect width={100} height={125} fill="#2438b0" />
      <Rect x={5} y={5} width={90} height={60} rx={12} fill="#2f55cf" />
      <Path
        d="M14 125 V104 M14 114 L5 101 M14 110 L24 96 M24 125 V112 L31 103"
        stroke="#9b4fe8"
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M84 125 V101 M84 113 L94 99 M84 108 L74 95 M74 125 V114 L66 106"
        stroke="#8a46dd"
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx={17} cy={62} r={5} fill="#a9b8ff" opacity={0.75} />
      <Circle cx={82} cy={24} r={3.5} fill="#cfe4ff" opacity={0.8} />
      <Circle cx={20} cy={20} r={2.5} fill="#cfe4ff" opacity={0.7} />
    </Svg>
  );
}

// One card. It turns over with a quick squeeze when `up` changes.
function Card({ face, up, matched, size, theme, onPress, label }) {
  const scale = useRef(new Animated.Value(1)).current;
  const [shown, setShown] = useState(up);
  useEffect(() => {
    if (up === shown) return;
    Animated.timing(scale, {
      toValue: 0,
      duration: 90,
      useNativeDriver: true,
    }).start(() => {
      setShown(up);
      Animated.timing(scale, {
        toValue: 1,
        duration: 90,
        useNativeDriver: true,
      }).start();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [up]);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: size.w, height: size.h }}
    >
      <Animated.View
        style={[
          styles.card,
          { transform: [{ scaleX: scale }] },
          shown
            ? [styles.cardFace, matched && styles.cardMatched]
            : styles.cardBack,
        ]}
      >
        {shown ? (
          <Text
            style={[styles.face, { fontSize: Math.min(size.w, size.h) * 0.55 }]}
          >
            {face}
          </Text>
        ) : (
          <>
            <CardBack />
            <Text
              style={[
                styles.back,
                { fontSize: Math.min(size.w, size.h) * 0.6 },
              ]}
            >
              ?
            </Text>
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const settings = useMemo(() => levelSettings(level), [level]);
  const saved =
    progress.memory.round?.level === level ? progress.memory.round : null;
  const [round, setRound] = useState(() =>
    saved ? closeOpen(saved) : newRound(level),
  );
  const [peek, setPeek] = useState(saved ? 0 : settings.preview); // seconds left of showing every card
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);
  const [showCoins, setShowCoins] = useState(false);
  const done = isDone(round);

  // Save after every change; a finished level is not kept.
  useEffect(() => {
    setProgress(p => ({
      ...p,
      memory: { ...p.memory, round: done ? null : round },
    }));
  }, [round, done, setProgress]);

  // The look at every card at the start (or after Peek).
  useEffect(() => {
    if (peek <= 0) return;
    const t = setTimeout(() => setPeek(0), peek * 1000);
    return () => clearTimeout(t);
  }, [peek]);

  // Two wrong cards turn back after a moment.
  useEffect(() => {
    if (round.open.length !== 2) return;
    const t = setTimeout(() => setRound(r => closeOpen(r)), MISS_SHOW * 1000);
    return () => clearTimeout(t);
  }, [round.open]);

  // All pairs found: stars, coins and the next level, once.
  const ended = useRef(false);
  useEffect(() => {
    if (!done || ended.current) return;
    ended.current = true;
    const stars = starsFor(round.mistakes, settings.pairs);
    const coins = winReward(
      false,
      progress.memory.levels.stars[level] || 0,
      stars,
    );
    const t = setTimeout(() => {
      setResult({ stars, coins });
      feedback.win();
    }, 400);
    setProgress(p => {
      const lv = p.memory.levels;
      const levels = {
        stars: { ...lv.stars, [level]: Math.max(lv.stars[level] || 0, stars) },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return { ...p, coins: p.coins + coins, memory: { ...p.memory, levels } };
    });
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const tap = i => {
    if (peek > 0 || done) return;
    const res = flip(round.open.length === 2 ? closeOpen(round) : round, i);
    if (!res) return;
    setRound(res.round);
    if (res.event === 'match') {
      setMessage('A pair! 🎉');
      feedback.bottleDone();
    } else if (res.event === 'miss') {
      setMessage('Not a pair – remember them!');
      feedback.wrong();
    } else {
      setMessage('');
      feedback.pour();
    }
  };

  const peekAll = () => {
    if (progress.coins < HINT_COST) {
      setMessage(`Peek costs ${HINT_COST} coins`);
      feedback.wrong();
      return;
    }
    setProgress(p => ({ ...p, coins: p.coins - HINT_COST }));
    setRound(r => closeOpen(r));
    setPeek(PEEK_SHOW);
    setMessage('');
  };

  const restart = () => {
    ended.current = false;
    setResult(null);
    setMessage('');
    setRound(newRound(level));
    setPeek(settings.preview);
  };

  // Card size: fill the width, but leave room above and below.
  const rows = Math.ceil(round.deck.length / settings.cols);
  const gap = 8;
  const boardW = Math.min(width - 32, 420);
  const boardH = height - insets.top - insets.bottom - 360;
  const cardW = Math.floor(
    (boardW - gap * (settings.cols - 1)) / settings.cols,
  );
  const cardH = Math.floor(
    Math.min(cardW * 1.25, (boardH - gap * (rows - 1)) / rows),
  );
  const found = round.matched.filter(Boolean).length / 2;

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
              {settings.set.name.replace(/s$/, '')}{' '}
              <Text style={styles.gold}>Pairs</Text>
            </>
          }
        />
        <CoinsPlus coins={progress.coins} onPlus={() => setShowCoins(true)} />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => setShowSettings(true)}
        />
      </View>

      <View style={[styles.pill, styles.levelPill]}>
        <Text style={styles.levelText}>
          Level <Text style={styles.gold}>{level}</Text>
        </Text>
      </View>
      <View style={[styles.pill, styles.setPill]}>
        <Text style={styles.setText}>
          🐾 {settings.set.name} · {settings.pairs} pairs
        </Text>
      </View>

      <View style={styles.hud}>
        <View style={styles.pill}>
          <Text style={styles.hudText}>
            🃏 Pairs:{' '}
            <Text style={styles.gold}>
              {found} / {settings.pairs}
            </Text>
          </Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.hudText}>
            ❌ Wrong tries:{' '}
            <Text style={round.mistakes ? styles.wrong : styles.gold}>
              {round.mistakes}
            </Text>
          </Text>
        </View>
      </View>
      <View style={[styles.pill, styles.tip]}>
        <Text style={styles.hudText}>
          {peek > 0
            ? 'Look carefully… 👀'
            : message || '👆 Tap two cards to find a pair'}
        </Text>
      </View>

      <View
        style={[
          styles.grid,
          { width: cardW * settings.cols + gap * (settings.cols - 1), gap },
        ]}
      >
        {round.deck.map((face, i) => {
          const up = peek > 0 || round.matched[i] || round.open.includes(i);
          return (
            <Card
              key={i}
              face={face}
              up={up}
              matched={round.matched[i]}
              size={{ w: cardW, h: cardH }}
              theme={theme}
              onPress={() => tap(i)}
              label={up ? `Card ${i + 1}, ${face}` : `Card ${i + 1}`}
            />
          );
        })}
      </View>

      <View style={styles.footer}>
        <Action
          row
          icon="peek"
          label={`Peek 🪙${HINT_COST}`}
          name="Peek"
          color="#8b3fd9"
          edge="#c79cff"
          onPress={peekAll}
          disabled={done || peek > 0}
        />
        <Action
          row
          icon="restart"
          label="Restart"
          name="Restart"
          color="#1677e0"
          edge="#8fd0ff"
          onPress={restart}
          disabled={done}
        />
      </View>

      {result && (
        <Popup>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              All pairs found!
            </Text>
            <PopStars count={result.stars} size={44} />
            <Text style={[shared.winText, { color: theme.text }]}>
              {round.mistakes === 0
                ? 'No wrong tries!'
                : `${round.mistakes} wrong ${
                    round.mistakes === 1 ? 'try' : 'tries'
                  }`}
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

// Memory Match: the levels screen, or a level being played.
export default function Memory({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="memory"
        title="Memory Match"
        subtitle="Turn over cards and find the pairs"
        rules={rules}
        levels={progress.memory.levels}
        current={
          progress.memory.round?.level ?? progress.memory.levels.unlocked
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
      paddingHorizontal: 14,
      paddingVertical: 4,
      borderRadius: 20,
      backgroundColor: 'rgba(8,45,110,0.92)',
      borderWidth: 2,
      borderColor: '#8fc4f0',
    },
    levelPill: { marginTop: 10, borderColor: '#e8b83a' },
    levelText: { color: '#ffffff', fontSize: 19, fontWeight: '900' },
    setPill: { marginTop: 4 },
    setText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
    hud: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
      maxWidth: 420,
      paddingHorizontal: 14,
      marginTop: 10,
    },
    hudText: {
      color: '#ffffff',
      fontSize: 14,
      fontWeight: '900',
      textAlign: 'center',
    },
    wrong: { color: '#ff8a8a' },
    tip: { marginTop: 8, maxWidth: '94%', paddingVertical: 7 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 },
    card: {
      flex: 1,
      borderRadius: 16,
      borderWidth: 4,
      overflow: 'hidden',
      elevation: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardBack: { backgroundColor: '#2438b0', borderColor: '#ffd23f' },
    cardFace: { backgroundColor: '#fffaf0', borderColor: '#ffffff' },
    cardMatched: { backgroundColor: '#e3f9e5', borderColor: '#5fd36b' },
    face: { textAlign: 'center' },
    back: {
      color: '#ffd23f',
      fontWeight: '900',
      textShadowColor: 'rgba(0,0,0,0.35)',
      textShadowOffset: { width: 0, height: 3 },
      textShadowRadius: 4,
    },
    footer: {
      marginTop: 'auto',
      marginBottom: 16,
      flexDirection: 'row',
      alignSelf: 'stretch',
      gap: 14,
      paddingHorizontal: 24,
    },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);
