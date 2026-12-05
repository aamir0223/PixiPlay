// Parts shared by every game: themes, background, buttons, coins and settings.
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text, AnimatedText } from './text';
import { Icon } from './icons';
import { LogoMark } from './brand';
import { APP_VERSION } from './version';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { THEME_UNLOCKS, themeUnlocked, totalStars } from './themes';

export const THEMES = {
  space: {
    name: 'Space',
    bgTop: '#0b0624',
    bgBottom: '#2b1463',
    text: '#f4efff',
    muted: '#b9a9e8',
    button: '#3a2380',
    glass: 'rgba(255,255,255,0.55)',
    colors: [
      '#ff4d8d',
      '#35d0ff',
      '#ffd23f',
      '#6dff7a',
      '#a66bff',
      '#ff8a3d',
      '#e9e6ff',
    ],
  },
  ocean: {
    name: 'Ocean',
    bgTop: '#012a4a',
    bgBottom: '#0a7ea4',
    text: '#eafcff',
    muted: '#a6dcec',
    button: '#015f80',
    glass: 'rgba(255,255,255,0.6)',
    colors: [
      '#ff6b6b',
      '#ffd166',
      '#2ee6a6',
      '#c77dff',
      '#3a86ff',
      '#ff9f1c',
      '#f1faee',
    ],
  },
  forest: {
    name: 'Forest',
    decor: 'fireflies',
    bgTop: '#04190f',
    bgBottom: '#1b5236',
    text: '#effff4',
    muted: '#a8d8b9',
    button: '#1f6343',
    glass: 'rgba(255,255,255,0.55)',
    colors: [
      '#ff5d73',
      '#ffd23f',
      '#4cc9f0',
      '#b388ff',
      '#ff9248',
      '#f8f8f2',
      '#c6ff4d',
    ],
  },
  candy: {
    name: 'Candy',
    decor: 'sprinkles',
    bgTop: '#3b0d3a',
    bgBottom: '#a8327a',
    text: '#fff0fa',
    muted: '#f5b8dc',
    button: '#7a1f63',
    glass: 'rgba(255,255,255,0.6)',
    colors: [
      '#ff8fab',
      '#7ae7ff',
      '#fff275',
      '#9bff9b',
      '#c9a0ff',
      '#ffb35c',
      '#ffffff',
    ],
  },
  sunset: {
    name: 'Sunset',
    decor: 'sun',
    bgTop: '#140a33',
    bgBottom: '#8a2f5c',
    text: '#fff4ec',
    muted: '#e8b9c9',
    button: '#5b2370',
    glass: 'rgba(255,255,255,0.55)',
    colors: [
      '#ff5e5b',
      '#ffd23f',
      '#3ee0c5',
      '#7aa7ff',
      '#ff9f43',
      '#d68cff',
      '#fdf6e3',
    ],
  },
};
THEMES.space.decor = 'stars';
THEMES.ocean.decor = 'bubbles';

export function Background({ themeKey, width, height }) {
  const theme = THEMES[themeKey];
  // Fixed dot positions so stars/bubbles don't jump around on every render.
  const decor = theme.decor;
  const dots = useMemo(() => {
    const look = {
      stars: { seed: 7, count: 70, min: 0.6, spread: 1.6 },
      bubbles: { seed: 99, count: 28, min: 3, spread: 10 },
      fireflies: { seed: 31, count: 40, min: 1.2, spread: 2.4 },
      sprinkles: { seed: 53, count: 34, min: 3, spread: 9 },
      sun: { seed: 17, count: 45, min: 0.5, spread: 1.3 },
    }[decor];
    let s = look.seed;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: look.count }, () => ({
      x: r() * width,
      // Sunset stars only in the dark top half of the sky.
      y: r() * height * (decor === 'sun' ? 0.55 : 1),
      size: look.min + r() * look.spread,
      o: 0.3 + r() * 0.6,
    }));
  }, [decor, width, height]);
  const SPRINKLES = ['#ffffff', '#7ae7ff', '#fff275', '#ff8fab'];
  return (
    <Svg style={StyleSheet.absoluteFill} width={width} height={height}>
      <Defs>
        <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={theme.bgTop} />
          <Stop offset="1" stopColor={theme.bgBottom} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill="url(#bg)" />
      {decor === 'sun' && (
        <>
          <Circle
            cx={width * 0.72}
            cy={height * 0.78}
            r={150}
            fill="#ff9f43"
            opacity={0.12}
          />
          <Circle
            cx={width * 0.72}
            cy={height * 0.78}
            r={95}
            fill="#ffd23f"
            opacity={0.16}
          />
        </>
      )}
      {dots.map((d, i) => {
        if (decor === 'bubbles') {
          return (
            <Circle
              key={i}
              cx={d.x}
              cy={d.y}
              r={d.size}
              fill="none"
              stroke="#ffffff"
              strokeWidth={1.2}
              opacity={d.o * 0.5}
            />
          );
        }
        if (decor === 'fireflies') {
          return (
            <React.Fragment key={i}>
              <Circle
                cx={d.x}
                cy={d.y}
                r={d.size * 3}
                fill="#d9ff8a"
                opacity={d.o * 0.12}
              />
              <Circle
                cx={d.x}
                cy={d.y}
                r={d.size}
                fill="#eaffb0"
                opacity={d.o}
              />
            </React.Fragment>
          );
        }
        if (decor === 'sprinkles') {
          return (
            <Circle
              key={i}
              cx={d.x}
              cy={d.y}
              r={d.size}
              fill={SPRINKLES[i % SPRINKLES.length]}
              opacity={d.o * 0.22}
            />
          );
        }
        return (
          <Circle
            key={i}
            cx={d.x}
            cy={d.y}
            r={d.size}
            fill="#ffffff"
            opacity={d.o}
          />
        );
      })}
    </Svg>
  );
}

export function Button({
  label,
  onPress,
  theme,
  disabled,
  small,
  compact,
  accessibilityLabel,
  icon,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      style={({ pressed }) => [
        shared.button,
        small && shared.buttonSmall,
        compact && shared.buttonCompact,
        icon && shared.iconButton,
        {
          backgroundColor: theme.button,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
        },
      ]}
    >
      {icon ? (
        <View style={shared.buttonIcon}>
          <Icon name={icon} size={24} color={theme.text} />
        </View>
      ) : (
        <Text
          style={[
            shared.buttonText,
            (small || compact) && shared.buttonTextSmall,
            compact && shared.buttonTextCompact,
            { color: theme.text },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

// Confetti falling over the whole screen when a level is won.
export function Confetti({ width, height, colors }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        x: Math.random() * width,
        drift: (Math.random() - 0.5) * 120,
        delay: Math.random() * 400,
        duration: 1600 + Math.random() * 1200,
        spin: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 540),
        color: colors[i % colors.length],
        w: 6 + Math.random() * 6,
        h: 10 + Math.random() * 8,
        t: new Animated.Value(0),
      })),
    [width, colors],
  );
  useEffect(() => {
    Animated.parallel(
      pieces.map(p =>
        Animated.timing(p.t, {
          toValue: 1,
          duration: p.duration,
          delay: p.delay,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    ).start();
  }, [pieces]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            shared.confetti,
            {
              left: p.x,
              width: p.w,
              height: p.h,
              backgroundColor: p.color,
              transform: [
                {
                  translateY: p.t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, height + 40],
                  }),
                },
                {
                  translateX: p.t.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, p.drift],
                  }),
                },
                {
                  rotate: p.t.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', `${p.spin}deg`],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

export function SettingRow({ label, value, onChange, theme }) {
  return (
    <View style={shared.settingRow}>
      <Text style={[shared.settingLabel, { color: theme.text }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ false: 'rgba(255,255,255,0.2)', true: theme.colors[1] }}
        thumbColor="#ffffff"
      />
    </View>
  );
}

// The settings page, shown over the whole screen: sound, vibration and theme.
// The back arrow (or the phone's back button) closes it.
export function SettingsPanel({ progress, onChange, onClose }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const { sound, vibration } = progress.settings;
  const stars = totalStars(progress.stars);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);
  const row = (icon, label, value, set) => (
    <View style={shared.settingRow}>
      <View style={[shared.settingIcon, { backgroundColor: theme.colors[0] }]}>
        <Icon name={icon} size={20} color="#1a1030" />
      </View>
      <Text style={[shared.settingLabel, { color: theme.text }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={set}
        accessibilityLabel={label}
        trackColor={{ false: 'rgba(255,255,255,0.2)', true: theme.colors[1] }}
        thumbColor="#ffffff"
      />
    </View>
  );
  return (
    <View
      style={[
        shared.page,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <Background themeKey={progress.themeKey} width={width} height={height} />
      <View style={shared.pageHeader}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close settings"
          hitSlop={10}
          style={[shared.pageBack, { backgroundColor: theme.button }]}
        >
          <Icon name="back" size={22} color={theme.text} />
        </Pressable>
        <Text style={[shared.pageTitle, { color: theme.text }]}>Settings</Text>
      </View>
      <ScrollView
        style={shared.pageScroll}
        contentContainerStyle={shared.pageBody}
      >
        <Text style={[shared.sectionTitle, { color: theme.muted }]}>
          SOUND & FEEL
        </Text>
        <View style={[shared.section, { backgroundColor: theme.button }]}>
          {row('sound', 'Sound', sound, v =>
            onChange({ settings: { sound: v, vibration } }),
          )}
          <View style={shared.divider} />
          {row('vibrate', 'Vibration', vibration, v =>
            onChange({ settings: { sound, vibration: v } }),
          )}
        </View>

        <Text style={[shared.sectionTitle, { color: theme.muted }]}>THEME</Text>
        <View style={shared.themeGrid}>
          {Object.keys(THEME_UNLOCKS).map(key => {
            const t = THEMES[key];
            const open = themeUnlocked(key, stars);
            const on = progress.themeKey === key;
            return (
              <Pressable
                key={key}
                onPress={() => onChange({ themeKey: key })}
                disabled={!open}
                accessibilityRole="button"
                accessibilityLabel={
                  open
                    ? t.name
                    : `${t.name}, locked, needs ${THEME_UNLOCKS[key]} stars`
                }
                accessibilityState={{ selected: on, disabled: !open }}
                style={[
                  shared.themeChip,
                  {
                    backgroundColor: t.bgBottom,
                    borderColor: on ? '#ffffff' : 'rgba(255,255,255,0.15)',
                    opacity: open ? 1 : 0.6,
                  },
                ]}
              >
                <View style={[shared.themeTop, { backgroundColor: t.bgTop }]}>
                  <View style={shared.themeDots}>
                    {t.colors.slice(0, 4).map(c => (
                      <View
                        key={c}
                        style={[shared.themeDot, { backgroundColor: c }]}
                      />
                    ))}
                  </View>
                  {on && (
                    <View style={shared.themeCheck}>
                      <Icon name="check" size={14} color="#1a1030" />
                    </View>
                  )}
                </View>
                <View style={shared.themeFoot}>
                  <Text style={[shared.themeName, { color: t.text }]}>
                    {t.name}
                  </Text>
                  {!open && (
                    <Text style={[shared.themeLock, { color: t.text }]}>
                      🔒 {THEME_UNLOCKS[key]} ★
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
        <Text style={[shared.themeHint, { color: theme.muted }]}>
          You have ★ {stars}. Win levels with more stars to open themes.
        </Text>

        <Text style={[shared.sectionTitle, { color: theme.muted }]}>ABOUT</Text>
        <View
          style={[
            shared.section,
            shared.aboutBox,
            { backgroundColor: theme.button },
          ]}
        >
          <View style={shared.aboutRow}>
            <LogoMark size={30} />
            <Text style={[shared.settingLabel, { color: theme.text }]}>
              PixiPlay
            </Text>
            <Text style={[shared.aboutVersion, { color: theme.muted }]}>
              Version {APP_VERSION}
            </Text>
          </View>
          <Text style={[shared.aboutText, { color: theme.muted }]}>
            Your progress is saved only on this device. PixiPlay has no ads, no
            accounts and collects no personal data.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const STAR_ON = '#ffd23f';
const STAR_OFF = 'rgba(255,255,255,0.25)';

// Three stars, `count` of them lit.
export function Stars({ count, size }) {
  return (
    <Text style={{ fontSize: size, letterSpacing: size * 0.15 }}>
      {[1, 2, 3].map(i => (
        <Text key={i} style={{ color: i <= count ? STAR_ON : STAR_OFF }}>
          ★
        </Text>
      ))}
    </Text>
  );
}

// Stars that pop in one after another on the win screen.
export function PopStars({ count, size }) {
  const anims = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    Animated.stagger(
      180,
      anims.map(a =>
        Animated.spring(a, {
          toValue: 1,
          friction: 4,
          tension: 120,
          useNativeDriver: true,
        }),
      ),
    ).start();
  }, [anims]);
  return (
    <View style={[shared.popStars, { gap: size * 0.15 }]}>
      {anims.map((a, i) => (
        <AnimatedText
          key={i}
          style={{
            fontSize: size,
            color: i < count ? STAR_ON : STAR_OFF,
            transform: [{ scale: a }],
          }}
        >
          ★
        </AnimatedText>
      ))}
    </View>
  );
}

// Grid of level tiles. Won levels show their best stars; levels past
// `unlocked` are locked, and a few locked ones show what's ahead.
export function LevelGrid({ stars, unlocked, current, theme, onPick }) {
  const { width } = useWindowDimensions();
  const cols = 4;
  const gap = 12;
  const tile = Math.floor(
    (Math.min(width, 420) - 40 - (cols - 1) * gap) / cols,
  );
  const total = Math.ceil((unlocked + 4) / cols) * cols;
  return (
    <View style={[shared.levelGrid, { gap }]}>
      {Array.from({ length: total }, (_, i) => i + 1).map(n => {
        const locked = n > unlocked;
        return (
          <Pressable
            key={n}
            disabled={locked}
            onPress={() => onPick(n)}
            accessibilityLabel={
              locked
                ? `Level ${n}, locked`
                : `Level ${n}, ${stars[n] || 0} stars`
            }
            style={({ pressed }) => [
              shared.levelTile,
              {
                width: tile,
                height: tile,
                backgroundColor: theme.button,
                borderColor: n === current ? theme.text : 'transparent',
                opacity: locked ? 0.35 : pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text style={[shared.levelNum, { color: theme.text }]}>
              {locked ? '🔒' : n}
            </Text>
            {!locked && <Stars count={stars[n] || 0} size={14} />}
          </Pressable>
        );
      })}
    </View>
  );
}

// The player's coins, shown at the top of every screen.
export function CoinPill({ coins, theme }) {
  return (
    <View
      style={[
        shared.coinPill,
        shared.coinRow,
        { backgroundColor: theme.button },
      ]}
      accessibilityLabel={`${coins} coins`}
    >
      <Icon name="coin" size={22} />
      <Text style={[shared.coinText, { color: theme.text }]}>{coins}</Text>
    </View>
  );
}

export const shared = StyleSheet.create({
  buttonIcon: {},
  iconButton: {
    width: 44,
    height: 44,
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  levelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  levelTile: {
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  levelNum: { fontSize: 22, fontWeight: '800' },
  popStars: { flexDirection: 'row', marginVertical: 4 },
  root: { flex: 1, alignItems: 'center' },
  fill: { flex: 1 },
  segment: { flexDirection: 'row', gap: 6 },
  segmentItem: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 10 },
  segmentText: { fontSize: 14, fontWeight: '700' },
  page: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
  },
  pageHeader: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 6,
  },
  pageBack: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: { fontSize: 28, fontWeight: '800' },
  pageScroll: { flex: 1, width: '100%' },
  aboutBox: { paddingVertical: 14 },
  aboutRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  aboutVersion: { fontSize: 13, fontWeight: '600' },
  aboutText: { fontSize: 13, lineHeight: 19, marginTop: 10 },
  pageBody: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginTop: 22,
    marginBottom: 10,
    marginLeft: 4,
  },
  section: { borderRadius: 20, paddingHorizontal: 16 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingLabel: { flex: 1, fontSize: 17, fontWeight: '600' },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginLeft: 50,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  themeChip: {
    width: '48%',
    borderRadius: 18,
    borderWidth: 2,
    overflow: 'hidden',
  },
  themeTop: {
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeCheck: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  themeName: { fontSize: 15, fontWeight: '700' },
  themeDots: { flexDirection: 'row', gap: 6 },
  themeDot: { width: 16, height: 16, borderRadius: 8 },
  themeLock: { fontSize: 12, fontWeight: '700' },
  themeHint: { fontSize: 13, marginTop: 16, textAlign: 'center' },
  header: {
    width: '100%',
    maxWidth: 420,
    paddingHorizontal: 20,
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    includeFontPadding: false,
  },
  sub: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 0,
    includeFontPadding: false,
  },
  message: {
    fontSize: 14,
    marginTop: 6,
    minHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  headerButtons: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  headerLeft: { flex: 1, flexShrink: 1, marginRight: 10 },
  coinPill: {
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  coinText: { fontSize: 15, fontWeight: '800' },
  coinsWon: { fontSize: 22, fontWeight: '800', marginTop: 6 },
  buttonSmall: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 12 },
  buttonTextSmall: { fontSize: 14 },
  buttonCompact: { paddingHorizontal: 12 },
  buttonTextCompact: { fontSize: 15 },
  confetti: { position: 'absolute', top: -20, borderRadius: 2 },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  overlay: {
    // Written out: StyleSheet.absoluteFillObject no longer exists in React Native 0.88.
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { padding: 28, borderRadius: 24, alignItems: 'center', minWidth: 260 },
  winTitle: { fontSize: 32, fontWeight: '800', marginBottom: 8 },
  winButtons: { flexDirection: 'row', gap: 12, marginTop: 20 },
  winText: { fontSize: 16, marginTop: 4, textAlign: 'center' },
});
