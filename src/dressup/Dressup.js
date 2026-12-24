// Dress Up: each level is a place to dress for. Pick hair, top, bottom, shoes
// and an extra, color them, and tap Done to see how well the outfit fits.
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { HintsContext } from '../hints';
import {
  Animated,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { winReward } from '../coins';
import { GameMenu, usePlaying, useQuitAsk } from '../GameMenu';
import {
  Background,
  Button,
  CoinPill,
  Confetti,
  PopStars,
  Popup,
  THEMES,
  shared,
  QuitPopup,
} from '../ui';
import { SettingsPanel } from '../SettingsPage';
import { Character, HAIR, PIECES, Thumb, WARDROBE } from './art';
import {
  CLOTH_COLORS,
  COLOR_NAMES,
  HAIR_COLORS,
  PLACES,
  TABS,
  TAB_NAMES,
  fits,
  genderOf,
  isDress,
  judge,
  levelTask,
  startOutfit,
} from './logic';
import { Scene } from './scenes';
import { Burst, WinStars } from './fx';
import { NAVY } from '../premium';
import { skinned } from '../skin';

const rules = [
  ['👗', 'Each level is a place to go: beach, school, party, snow or sports.'],
  [
    '👆',
    'Pick a tab (Top, Bottom, Shoes, Extra), then tap a piece to wear it.',
  ],
  ['🎨', 'Tap a color circle to color the piece you are changing.'],
  ['✅', 'Tap Done. Every piece that suits the place gets a ✓.'],
  ['⭐', 'All 4 right = 3 ★, 3 right = 2 ★, 2 right = 1 ★.'],
  ['✨', 'In the first levels, ✨ shows pieces that fit.'],
  [
    '🎯',
    'From level 11 a color is wished for, like "Blue top". Miss it and you get at most 2 ★.',
  ],
  ['👧👦', 'Switch between Girl and Boy any time.'],
];

const WISH_ICON = { top: '👕', bottom: '👖', shoes: '👟' };

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const showHints = useContext(HintsContext);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const gender = genderOf(progress.dressup.gender);
  const girl = gender === 'girl';
  const task = useMemo(() => levelTask(level), [level]);
  const place = PLACES[task.place];
  const [outfit, setOutfit] = useState(() => startOutfit(girl));
  const [tab, setTab] = useState('top');
  const [message, setMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [result, setResult] = useState(null); // { lines, stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);

  // A new Girl/Boy choice starts again in pajamas: the wardrobes differ.
  const firstGender = useRef(true);
  useEffect(() => {
    if (firstGender.current) {
      firstGender.current = false;
      return;
    }
    setOutfit(startOutfit(girl));
    setMessage('');
  }, [girl]);

  // The character slowly turns a little from side to side, to show depth.
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = toValue =>
      Animated.timing(turn, {
        toValue,
        duration: 2200,
        useNativeDriver: true,
      });
    const sway = Animated.loop(Animated.sequence([to(1), to(-1), to(0)]));
    sway.start();
    return () => sway.stop();
  }, [turn]);
  // The character hops when something new goes on, and dances after a win.
  const hop = useRef(new Animated.Value(0)).current;
  const dance = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    hop.setValue(0);
    const move = Animated.sequence([
      Animated.timing(hop, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.spring(hop, {
        toValue: 0,
        friction: 3,
        useNativeDriver: true,
      }),
    ]);
    move.start();
    return () => move.stop();
  }, [outfit, hop]);
  const happy = !!result && result.stars > 0;
  useEffect(() => {
    dance.setValue(0);
    if (!happy) return;
    const step = toValue =>
      Animated.timing(dance, {
        toValue,
        duration: 220,
        useNativeDriver: true,
      });
    const move = Animated.sequence([
      step(1),
      step(-1),
      step(1),
      step(-1),
      step(0),
    ]);
    move.start();
    return () => move.stop();
  }, [happy, dance]);
  const moves = {
    transform: [
      { perspective: 600 },
      {
        rotateY: turn.interpolate({
          inputRange: [-1, 1],
          outputRange: ['-18deg', '18deg'],
        }),
      },
      {
        translateY: hop.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -14],
        }),
      },
      {
        rotate: dance.interpolate({
          inputRange: [-1, 1],
          outputRange: ['-7deg', '7deg'],
        }),
      },
    ],
  };

  // Eyes blink now and then.
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setBlink(b => !b), blink ? 130 : 2600);
    return () => clearTimeout(timer);
  }, [blink]);
  // Counts changes of clothes, to set off the sparkles.
  const [changes, setChanges] = useState(0);

  const items = WARDROBE[gender][tab];
  const colors = tab === 'hair' ? HAIR_COLORS : CLOTH_COLORS;
  const current = outfit[tab];
  const dressOn = isDress(outfit);
  const charSize = Math.max(
    200,
    Math.min(360, height - insets.top - insets.bottom - 450),
  );

  const pick = id => {
    setOutfit(o => ({ ...o, [tab]: { ...o[tab], id } }));
    setChanges(n => n + 1);
    feedback.pour();
    if (tab === 'bottom' && dressOn)
      setMessage('You are wearing a dress – pick a top to show the bottom');
    else if (tab === 'top' && PIECES[id].full)
      setMessage('A dress counts as top and bottom');
    else setMessage('');
  };
  const paint = color => {
    setOutfit(o => ({ ...o, [tab]: { ...o[tab], color } }));
    setChanges(n => n + 1);
    feedback.pour();
  };

  const done = () => {
    const res = judge(outfit, task);
    if (res.stars === 0) {
      setResult({ ...res, coins: 0 });
      feedback.wrong();
      return;
    }
    const coins = winReward(
      false,
      progress.dressup.levels.stars[level] || 0,
      res.stars,
    );
    setResult({ ...res, coins });
    setProgress(p => {
      const lv = p.dressup.levels;
      const levels = {
        stars: {
          ...lv.stars,
          [level]: Math.max(lv.stars[level] || 0, res.stars),
        },
        unlocked: Math.max(lv.unlocked, level + 1),
      };
      return {
        ...p,
        coins: p.coins + coins,
        dressup: { ...p.dressup, levels },
      };
    });
    feedback.win();
  };

  const setGender = g =>
    setProgress(p => ({ ...p, dressup: { ...p.dressup, gender: g } }));

  const thumb = 58;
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
            onPress={ask}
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
            {place.emoji} {place.name}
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

      <View style={[styles.task, { backgroundColor: theme.button }]}>
        <Text style={[styles.taskText, { color: theme.text }]}>
          {place.task}!
        </Text>
        {task.wishes.length > 0 && (
          <View style={styles.wishes}>
            {task.wishes.map(w => (
              <View key={w.slot} style={styles.wish}>
                <View style={[styles.wishDot, { backgroundColor: w.color }]} />
                <Text style={[styles.wishText, { color: theme.text }]}>
                  {WISH_ICON[w.slot]} {COLOR_NAMES[w.color]} {w.slot}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View
        style={[
          styles.stage,
          { backgroundColor: place.stage, height: charSize + 12 },
        ]}
      >
        <Scene place={task.place} />
        <Animated.View style={moves}>
          <Character
            girl={girl}
            outfit={outfit}
            size={charSize}
            blink={blink}
          />
        </Animated.View>
        <Burst trigger={changes} />
        <WinStars show={happy} height={charSize} />
        <View style={styles.genderSwitch}>
          {['girl', 'boy'].map(g => (
            <Pressable
              key={g}
              onPress={() => setGender(g)}
              accessibilityRole="button"
              accessibilityLabel={g === 'girl' ? 'Girl' : 'Boy'}
              accessibilityState={{ selected: gender === g }}
              style={[styles.genderItem, gender === g && styles.genderOn]}
            >
              <Text style={styles.genderText}>
                {g === 'girl' ? '👧' : '👦'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Text style={[shared.message, { color: theme.muted }]}>{message}</Text>

      <View style={styles.tabs}>
        {TABS.map(t => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            accessibilityRole="button"
            accessibilityLabel={TAB_NAMES[t]}
            accessibilityState={{ selected: tab === t }}
            style={[
              styles.tab,
              { backgroundColor: tab === t ? NAVY.gold : theme.button },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                { color: tab === t ? '#130a3a' : theme.text },
              ]}
            >
              {TAB_NAMES[t]}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        key={tab} // each tab starts at its first piece
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.itemsScroll}
        contentContainerStyle={styles.items}
      >
        {items.map(id => {
          const on = current.id === id;
          const name = tab === 'hair' ? HAIR[id].name : PIECES[id].name;
          const hint =
            showHints && task.hints && tab !== 'hair' && fits(id, task.place);
          return (
            <Pressable
              key={id}
              onPress={() => pick(id)}
              accessibilityRole="button"
              accessibilityLabel={name}
              accessibilityState={{ selected: on }}
              style={[
                styles.item,
                { width: thumb + 8, backgroundColor: theme.button },
                on && { borderColor: NAVY.gold },
              ]}
            >
              {id === 'none' ? (
                <Text style={[styles.none, { color: theme.muted }]}>∅</Text>
              ) : (
                <Thumb tab={tab} id={id} color={current.color} size={thumb} />
              )}
              {hint && <Text style={styles.sparkle}>✨</Text>}
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.swatches}>
        {colors.map(c => (
          <Pressable
            key={c}
            onPress={() => paint(c)}
            accessibilityRole="button"
            accessibilityLabel={COLOR_NAMES[c] ?? 'Hair color'}
            accessibilityState={{ selected: current.color === c }}
            disabled={current.id === 'none'}
            style={[
              styles.swatch,
              { backgroundColor: c, opacity: current.id === 'none' ? 0.3 : 1 },
              current.color === c && styles.swatchOn,
            ]}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <Button
          label="Done ✓"
          accessibilityLabel="Done"
          theme={theme}
          onPress={done}
        />
      </View>

      {result && (
        <Popup delay={result.stars > 0 ? 1100 : 0}>
          {result.stars > 0 && (
            <Confetti width={width} height={height} colors={theme.colors} />
          )}
          <View style={[shared.card, styles.card]}>
            <Text style={[shared.winTitle, { color: theme.text }]}>
              {result.stars === 3
                ? 'Perfect!'
                : result.stars > 0
                ? 'Nice outfit!'
                : 'Not quite…'}
            </Text>
            {result.stars > 0 && <PopStars count={result.stars} size={40} />}
            <View style={styles.lines}>
              {result.lines.map(l => (
                <Text
                  key={l.key}
                  style={[styles.line, { color: l.ok ? '#8be38b' : '#ff8a8a' }]}
                >
                  {l.ok ? '✓' : '✗'} {l.text}
                </Text>
              ))}
            </View>
            {result.stars === 0 && (
              <Text style={[shared.winText, { color: theme.text }]}>
                Get at least 2 right to pass
              </Text>
            )}
            {result.coins > 0 && (
              <Text style={[shared.coinsWon, styles.gold]}>
                +{result.coins} 🪙
              </Text>
            )}
            <View style={shared.winButtons}>
              <Pressable
                onPress={() => setResult(null)}
                accessibilityRole="button"
                accessibilityLabel={
                  result.stars > 0 ? 'Change outfit' : 'Try again'
                }
                style={[shared.button, shared.popSecondary]}
              >
                <Text style={[shared.buttonText, { color: theme.text }]}>
                  {result.stars > 0 ? 'Change outfit' : 'Try again'}
                </Text>
              </Pressable>
              {result.stars > 0 && (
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
              )}
            </View>
          </View>
        </Popup>
      )}

      {asking && <QuitPopup theme={theme} onQuit={onMenu} onResume={resume} />}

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

// Dress Up: the levels screen, or a level being played.
export default function Dressup({ progress, setProgress, onHome }) {
  const [playing, setPlaying] = usePlaying();
  if (playing === null) {
    return (
      <GameMenu
        gameKey="dressup"
        title="Dress Up"
        subtitle="Pick the right clothes for every place"
        rules={rules}
        levels={progress.dressup.levels}
        current={progress.dressup.levels.unlocked}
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
    task: {
      marginTop: 10,
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 14,
      alignItems: 'center',
      maxWidth: 380,
    },
    taskText: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
    wishes: { flexDirection: 'row', gap: 12, marginTop: 4 },
    wish: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    wishDot: {
      width: 14,
      height: 14,
      borderRadius: 7,
      borderWidth: 1.5,
      borderColor: '#fff',
    },
    wishText: { fontSize: 14, fontWeight: '700' },
    stage: {
      marginTop: 10,
      width: '92%',
      maxWidth: 380,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'flex-end',
      overflow: 'hidden',
    },
    genderSwitch: { position: 'absolute', top: 8, right: 8, gap: 6 },
    genderItem: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.2)',
    },
    genderOn: { backgroundColor: 'rgba(255,255,255,0.85)' },
    genderText: { fontSize: 22 },
    tabs: { flexDirection: 'row', gap: 6, marginTop: 2 },
    tab: { paddingVertical: 8, paddingHorizontal: 11, borderRadius: 12 },
    tabText: { fontSize: 14, fontWeight: '800' },
    itemsScroll: { flexGrow: 0, marginTop: 10, width: '100%' },
    items: { paddingHorizontal: 14, gap: 8 },
    item: {
      height: 70,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 3,
      borderColor: 'transparent',
    },
    none: { fontSize: 30, fontWeight: '700' },
    sparkle: { position: 'absolute', top: 0, right: 2, fontSize: 14 },
    swatches: { flexDirection: 'row', gap: 9, marginTop: 12 },
    swatch: {
      width: 32,
      height: 32,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: 'rgba(0,0,0,0.25)',
    },
    swatchOn: {
      borderWidth: 4,
      borderColor: '#fff',
      transform: [{ scale: 1.15 }],
    },
    footer: { marginTop: 'auto', marginBottom: 16 },
    card: { maxWidth: 360 },
    lines: { marginTop: 10, alignSelf: 'stretch', gap: 4 },
    line: { fontSize: 15, fontWeight: '700' },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);
