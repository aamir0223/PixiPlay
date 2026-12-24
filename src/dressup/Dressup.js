// Dress Up: each level is a place to dress for. Pick hair, top, bottom, shoes
// and an extra, color them, and tap Done to see how well the outfit fits.
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { HintsContext } from '../hints';
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from '../screen';
import { Text } from '../text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { feedback } from '../feedback';
import { Icon } from '../icons';
import { winReward } from '../coins';
import { GameMenu, usePlaying, useQuitAsk } from '../GameMenu';
import { CoinsPlus, GameSign, MoreCoins, RoundButton } from '../GameTop';
import {
  Background,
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
  KINDS,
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
import { skinned } from '../skin';

const rules = [
  ['👗', 'Each level is a place to go: beach, school, party, snow or sports.'],
  [
    '👆',
    'Pick a tab (Top, Bottom, Shoes, Accessories), then tap a piece to wear it.',
  ],
  ['🎨', 'Tap a color circle: the list jumps to a piece of that color.'],
  ['✅', 'Tap Done. Every piece that suits the place gets a ✓.'],
  ['⭐', 'All 4 right = 3 ★, 3 right = 2 ★, 2 right = 1 ★.'],
  ['✨', 'In the first levels, ✨ shows pieces that fit.'],
  [
    '🎯',
    'From level 11 a color is wished for, like "Blue top". Miss it and you get at most 2 ★.',
  ],
  [
    '🛍️',
    'From level 6 an item is asked for, like "Wear a hoodie". Miss it and you get at most 2 ★.',
  ],
  ['👧👦', 'Switch between Girl and Boy any time.'],
];

const WISH_ICON = { top: '👕', bottom: '👖', shoes: '👟' };
// Icons cut from the artist's mockup.
const ICONS = {
  girl: require('../art/dress/icon_girl.png'),
  boy: require('../art/dress/icon_boy.png'),
  hair: require('../art/dress/icon_hair.png'),
  top: require('../art/dress/icon_top.png'),
  bottom: require('../art/dress/icon_bottom.png'),
  shoes: require('../art/dress/icon_shoes.png'),
  extra: require('../art/dress/icon_extra.png'),
};
const LOGO = require('../art/timetwin/logo.png');
const CARD = 62; // the width of one choice, with its gap

const any = list => list[Math.floor(Math.random() * list.length)];
const capitals = text => text.replace(/\b\w/g, c => c.toUpperCase());

function Round({ level, progress, setProgress, onMenu, onPlayLevel }) {
  const showHints = useContext(HintsContext);
  const { width, height } = useScreenSize();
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
  const [showCoins, setShowCoins] = useState(false);
  const [stage, setStage] = useState(0); // height of the character's window
  const list = useRef(null);
  const scrolled = useRef(0);
  const scrollTo = x => {
    scrolled.current = Math.max(0, x);
    list.current?.scrollTo?.({ x: scrolled.current, animated: true });
  };
  const [result, setResult] = useState(null); // { lines, stars, coins }
  const { asking, ask, resume } = useQuitAsk(!!result, onMenu);

  // A new Girl/Boy choice starts again undressed to vest and shorts: the wardrobes differ.
  const firstGender = useRef(true);
  useEffect(() => {
    if (firstGender.current) {
      firstGender.current = false;
      return;
    }
    setOutfit(startOutfit(girl));
    setMessage('');
    scrolled.current = 0;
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
  // Counts changes of clothes, to set off the hop and the sparkles.
  const [changes, setChanges] = useState(0);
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
  }, [changes, hop]);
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

  const items = WARDROBE[gender][tab];
  const current = outfit[tab];
  // A top that comes in several colors shows just those.
  // (undefined, never false, so shades?.find is safe to call on the hair tab.)
  const shades = tab === 'hair' ? undefined : PIECES[current.id]?.shades;
  const colors = shades
    ? shades.map(s => s.hex)
    : tab === 'hair'
    ? HAIR_COLORS
    : CLOTH_COLORS;
  const dressOn = isDress(outfit);
  const charSize = Math.max(180, Math.min(420, (stage || 320) - 6));

  const wear = next => {
    setOutfit(next);
    setChanges(n => n + 1);
    feedback.pour();
  };
  // What an id in the open tab stands for.
  const piece = id => (tab === 'hair' ? HAIR[id] : PIECES[id]);
  const pick = id => {
    // A picture has a color of its own; a drawn piece keeps the chosen one.
    // A top with several colors keeps the color name worn before, if it has it.
    const worn = shades?.find(s => s.hex === current.color)?.like;
    const own = piece(id).shades;
    const color = own
      ? (own.find(s => s.like === (worn || current.color)) || own[0]).hex
      : piece(id).color || worn || current.color;
    wear({ ...outfit, [tab]: { id, color } });
    if (tab === 'bottom' && dressOn)
      setMessage('You are wearing a dress – pick a top to show the bottom');
    else if (tab === 'top' && PIECES[id].full)
      setMessage('A dress counts as top and bottom');
    else setMessage('');
  };
  const paint = color => {
    // The same top in another color: no hop, the color just melts over.
    if (shades) {
      setOutfit({ ...outfit, [tab]: { ...current, color } });
      feedback.pour();
      return;
    }
    // Pictures can't be recolored: go to the first one of that color instead.
    if (piece(current.id).image || piece(current.id).bare) {
      const at = items.findIndex(
        id =>
          piece(id).color === color ||
          piece(id).shades?.some(s => s.like === color),
      );
      if (at < 0) return;
      const match = piece(items[at]).shades?.find(s => s.like === color);
      wear({
        ...outfit,
        [tab]: { id: items[at], color: match ? match.hex : color },
      });
      scrollTo(at * CARD);
    } else {
      wear({ ...outfit, [tab]: { ...current, color } });
    }
  };
  const random = () => {
    const next = {};
    for (const t of TABS) {
      const id = any(WARDROBE[gender][t]);
      const made = t === 'hair' ? HAIR[id] : PIECES[id];
      const own = made.shades ? any(made.shades).hex : made.color;
      next[t] = {
        id,
        color: own || any(t === 'hair' ? HAIR_COLORS : CLOTH_COLORS),
      };
    }
    wear(next);
    setMessage('');
  };
  const reset = () => {
    wear(startOutfit(girl));
    setMessage('');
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

      <View style={look.header}>
        <RoundButton back icon="back" label="Back" onPress={ask} />
        <Image source={LOGO} style={look.logo} resizeMode="contain" />
        <CoinsPlus coins={progress.coins} onPlus={() => setShowCoins(true)} />
        <RoundButton
          icon="settings"
          label="Settings"
          onPress={() => setShowSettings(true)}
        />
      </View>

      <GameSign
        wide
        title={`${place.emoji} ${capitals(place.name)} Dress Up`}
      />
      <View style={look.task}>
        <Text style={look.taskText}>✦ {place.task}! ✦</Text>
        {task.wishes.length + task.wants.length > 0 && (
          <View style={look.wishes}>
            {task.wishes.map(w => (
              <View key={w.slot} style={look.wish}>
                <View style={[look.wishDot, { backgroundColor: w.color }]} />
                <Text style={look.wishText}>
                  {WISH_ICON[w.slot]} {COLOR_NAMES[w.color]} {w.slot}
                </Text>
              </View>
            ))}
            {task.wants.map(w => (
              <View key={w.slot} style={look.wish}>
                <Text style={look.wishText}>🛍️ Wear {KINDS[w.kind].say}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={look.middle}>
        <View
          style={[look.stage, { backgroundColor: place.stage }]}
          onLayout={e => setStage(e.nativeEvent.layout.height)}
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
          <View style={look.level}>
            <Text style={look.levelText}>Level {level}</Text>
          </View>
        </View>

        <View style={look.tabs}>
          <View style={look.genders}>
            {['girl', 'boy'].map(g => (
              <Pressable
                key={g}
                onPress={() => setGender(g)}
                accessibilityRole="button"
                accessibilityLabel={g === 'girl' ? 'Girl' : 'Boy'}
                accessibilityState={{ selected: gender === g }}
                style={[look.gender, gender === g && look.tabOn]}
              >
                <Image
                  source={ICONS[g]}
                  style={look.genderIcon}
                  resizeMode="contain"
                />
                <Text style={[look.genderText, gender === g && look.dark]}>
                  {g === 'girl' ? 'Girl' : 'Boy'}
                </Text>
              </Pressable>
            ))}
          </View>
          {TABS.map(t => (
            <Pressable
              key={t}
              onPress={() => {
                scrolled.current = 0;
                setTab(t);
              }}
              accessibilityRole="button"
              accessibilityLabel={TAB_NAMES[t]}
              accessibilityState={{ selected: tab === t }}
              style={[look.tab, tab === t && look.tabOn]}
            >
              <Image
                source={ICONS[t]}
                style={look.tabIcon}
                resizeMode="contain"
              />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[look.tabText, tab === t && look.dark]}
              >
                {TAB_NAMES[t]}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Text numberOfLines={1} style={look.message}>
        {message}
      </Text>

      <View style={look.title}>
        <Image source={ICONS[tab]} style={look.tabIcon} resizeMode="contain" />
        <Text style={look.titleText}>{TAB_NAMES[tab]}</Text>
      </View>
      <View style={look.choices}>
        <Pressable
          onPress={() => scrollTo(scrolled.current - CARD * 4)}
          accessibilityRole="button"
          accessibilityLabel="Earlier choices"
          hitSlop={8}
        >
          <View style={look.arrow}>
            <Icon name="back" size={16} color="#3b2fc4" />
          </View>
        </Pressable>
        <ScrollView
          key={gender + tab} // each list starts at its first piece
          ref={list}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={e => {
            scrolled.current = e.nativeEvent.contentOffset.x;
          }}
          contentContainerStyle={look.items}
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
                style={[look.item, on && look.itemOn]}
              >
                {id === 'none' || PIECES[id]?.bare ? (
                  <Text style={look.none}>∅</Text>
                ) : (
                  <Thumb tab={tab} id={id} color={current.color} size={50} />
                )}
                {hint && <Text style={look.sparkle}>✨</Text>}
                {on && <Text style={look.tick}>✓</Text>}
              </Pressable>
            );
          })}
        </ScrollView>
        <Pressable
          onPress={() => scrollTo(scrolled.current + CARD * 4)}
          accessibilityRole="button"
          accessibilityLabel="More choices"
          hitSlop={8}
        >
          <View style={[look.arrow, look.flip]}>
            <Icon name="back" size={16} color="#3b2fc4" />
          </View>
        </Pressable>
      </View>

      <View style={[look.swatches, tab === 'extra' && look.hidden]}>
        {colors.map(c => (
          <Pressable
            key={c}
            onPress={() => paint(c)}
            accessibilityRole="button"
            accessibilityLabel={
              COLOR_NAMES[c] ??
              (shades ? `Color ${colors.indexOf(c) + 1}` : 'Hair color')
            }
            accessibilityState={{ selected: current.color === c }}
            disabled={current.id === 'none'}
            style={[
              look.swatch,
              { backgroundColor: c, opacity: current.id === 'none' ? 0.3 : 1 },
              current.color === c && look.swatchOn,
            ]}
          />
        ))}
      </View>

      <Pressable
        onPress={done}
        accessibilityRole="button"
        accessibilityLabel="Done"
        style={look.done}
      >
        <Text style={look.doneText}>✓ Done</Text>
      </Pressable>
      <View style={look.bottom}>
        <Pressable
          onPress={random}
          accessibilityRole="button"
          accessibilityLabel="Random"
          style={[look.small, look.purple]}
        >
          <Text style={look.smallText}>🔀 Random</Text>
        </Pressable>
        <Pressable
          onPress={reset}
          accessibilityRole="button"
          accessibilityLabel="Reset"
          style={[look.small, look.blue]}
        >
          <Text style={look.smallText}>↺ Reset</Text>
        </Pressable>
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

      {showCoins && (
        <MoreCoins
          theme={theme}
          setProgress={setProgress}
          onClose={() => setShowCoins(false)}
        />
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
    card: { maxWidth: 360 },
    lines: { marginTop: 10, alignSelf: 'stretch', gap: 4 },
    line: { fontSize: 15, fontWeight: '700' },
    gold: { color: '#ffd84d' },
    darkText: { color: '#130a3a' },
  }),
);

// The screen itself keeps the colors of the design in every theme.
const panel = {
  backgroundColor: '#0d4f9e',
  borderWidth: 2,
  borderColor: '#4fc3ff',
};
const white = { color: '#ffffff', fontWeight: '800' };
const look = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    paddingTop: 6,
  },
  logo: { width: 112, height: 44 },
  task: {
    ...panel,
    alignItems: 'center',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 4,
    marginTop: 2,
  },
  taskText: { ...white, fontSize: 14 },
  wishes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginTop: 2,
  },
  wish: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  wishDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  wishText: { ...white, fontSize: 13 },
  middle: {
    flex: 1,
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: 8,
    paddingHorizontal: 10,
    marginTop: 8,
  },
  stage: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#7fdcff',
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  level: {
    position: 'absolute',
    top: 8,
    left: 8,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 2,
    backgroundColor: 'rgba(8,40,90,0.75)',
  },
  levelText: { ...white, fontSize: 12 },
  genders: { flexDirection: 'row', gap: 4 },
  gender: {
    flex: 1,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 14,
    backgroundColor: '#1565c0',
    borderWidth: 2,
    borderColor: '#64c8ff',
  },
  genderIcon: { width: 20, height: 20 },
  genderText: { ...white, fontSize: 12 },
  tabs: {
    ...panel,
    width: 142,
    borderRadius: 20,
    padding: 6,
    gap: 6,
    justifyContent: 'center',
  },
  tab: {
    flex: 1,
    maxHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 7,
    borderRadius: 16,
    backgroundColor: '#1565c0',
    borderWidth: 2,
    borderColor: '#64c8ff',
  },
  tabOn: { backgroundColor: '#ffd23f', borderColor: '#fff3b0' },
  tabIcon: { width: 26, height: 24 },
  tabText: { ...white, flex: 1, fontSize: 13 },
  dark: { color: '#2a1a5e' },
  message: { ...white, fontSize: 12, height: 18, marginTop: 2 },
  title: {
    ...panel,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 18,
    paddingHorizontal: 26,
    paddingVertical: 3,
    marginBottom: 2,
  },
  titleText: { ...white, fontSize: 15 },
  choices: {
    ...panel,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    marginHorizontal: 10,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 8,
    gap: 6,
  },
  arrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dbe9ff',
  },
  flip: { transform: [{ rotate: '180deg' }] },
  items: { gap: 6 },
  item: {
    width: CARD - 6,
    height: 68,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#aee3ff',
    borderWidth: 3,
    borderColor: '#e3f6ff',
  },
  itemOn: { borderColor: '#ffd23f', backgroundColor: '#dff6c9' },
  none: { fontSize: 28, fontWeight: '700', color: '#2a5a8a' },
  sparkle: { position: 'absolute', top: 0, right: 1, fontSize: 12 },
  tick: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    overflow: 'hidden',
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 18,
    color: '#ffffff',
    backgroundColor: '#3bae2a',
  },
  swatches: {
    ...panel,
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  hidden: { opacity: 0 },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  swatchOn: {
    borderWidth: 4,
    borderColor: '#ffd23f',
    transform: [{ scale: 1.15 }],
  },
  done: {
    marginTop: 10,
    paddingHorizontal: 56,
    paddingVertical: 8,
    borderRadius: 26,
    backgroundColor: '#3fbf2f',
    borderWidth: 3,
    borderColor: '#b6f58a',
  },
  doneText: { ...white, fontSize: 22 },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    paddingHorizontal: 24,
    marginTop: 4,
    marginBottom: 8,
  },
  small: {
    borderRadius: 20,
    borderWidth: 2,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  purple: { backgroundColor: '#8b46e0', borderColor: '#d3a8ff' },
  blue: { backgroundColor: '#1976d2', borderColor: '#8fd0ff' },
  smallText: { ...white, fontSize: 14 },
});
