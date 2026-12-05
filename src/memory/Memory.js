// Memory Match: turn two cards over to find matching pairs.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { HINT_COST, winReward } from '../coins';
import { GameMenu, usePlaying } from '../GameMenu';
import {
  Background,
  Button,
  CoinPill,
  Confetti,
  PopStars,
  SettingsPanel,
  THEMES,
  shared,
} from '../ui';
import {
  closeOpen,
  flip,
  isDone,
  levelSettings,
  newRound,
  starsFor,
} from './logic';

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
            : {
                backgroundColor: theme.colors[0],
                borderColor: 'rgba(255,255,255,0.5)',
              },
        ]}
      >
        {shown ? (
          <Text
            style={[styles.face, { fontSize: Math.min(size.w, size.h) * 0.55 }]}
          >
            {face}
          </Text>
        ) : (
          <Text
            style={[styles.back, { fontSize: Math.min(size.w, size.h) * 0.4 }]}
          >
            ?
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const { width, height } = useWindowDimensions();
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
  const boardH = height - insets.top - insets.bottom - 270;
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

      <View style={shared.header}>
        <View style={shared.headerLeft}>
          <Pressable
            onPress={onMenu}
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={8}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[shared.title, { color: theme.text }]}
            >
              ‹ Level {level}
            </Text>
          </Pressable>
          <Text style={[shared.sub, { color: theme.muted }]}>
            {settings.set.name} · {settings.pairs} pairs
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

      <View style={styles.hud}>
        <Text style={[styles.hudText, { color: theme.text }]}>
          Pairs: {found} / {settings.pairs}
        </Text>
        <Text
          style={[
            styles.hudText,
            { color: round.mistakes ? '#ff8a8a' : theme.text },
          ]}
        >
          Wrong tries: {round.mistakes}
        </Text>
      </View>
      <Text style={[shared.message, { color: theme.muted }]}>
        {peek > 0
          ? 'Look carefully… 👀'
          : message || 'Tap two cards to find a pair'}
      </Text>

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
        <Button
          label={`Peek 🪙${HINT_COST}`}
          accessibilityLabel="Peek"
          theme={theme}
          onPress={peekAll}
          disabled={done || peek > 0}
          small
        />
        <Button
          label="Restart"
          theme={theme}
          onPress={restart}
          disabled={done}
          small
        />
      </View>

      {result && (
        <View style={shared.overlay}>
          <Confetti width={width} height={height} colors={theme.colors} />
          <View style={[shared.card, { backgroundColor: theme.button }]}>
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
                style={[shared.button, { backgroundColor: theme.bgTop }]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  Replay
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onPlayLevel(level + 1)}
                accessibilityRole="button"
                accessibilityLabel="Next level"
                style={[shared.button, { backgroundColor: theme.colors[0] }]}
              >
                <Text style={[shared.buttonText, styles.darkText]}>
                  Next level
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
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

const styles = StyleSheet.create({
  hud: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 420,
    paddingHorizontal: 20,
    marginTop: 12,
  },
  hudText: { fontSize: 17, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  card: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFace: { backgroundColor: '#fffaf0', borderColor: '#ffffff' },
  cardMatched: { backgroundColor: '#e3f9e5', borderColor: '#5fd36b' },
  face: { textAlign: 'center' },
  back: { color: 'rgba(26,16,48,0.55)', fontWeight: '900' },
  footer: {
    marginTop: 'auto',
    marginBottom: 18,
    flexDirection: 'row',
    gap: 10,
  },
  gold: { color: '#ffd84d' },
  darkText: { color: '#1a1030' },
});
