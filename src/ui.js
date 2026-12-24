// Parts shared by every game: themes, background, buttons, coins and settings.
import React, { useEffect, useMemo, useRef, useContext } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { Text, AnimatedText } from './text';
import { Icon } from './icons';
import { NAVY } from './premium';
import { HintsContext } from './hints';
import { BACKGROUNDS } from './backgrounds';
import ThemeFx from './ThemeFx';
import { SKINS, skinned } from './skin';

export const THEMES = {
  space: {
    name: 'Space',
    bgTop: '#0b0a2b',
    bgBottom: '#1a0f4d',
    text: '#f4f7ff',
    muted: '#c3b9ee',
    button: '#2a1a6e',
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
  winter: {
    name: 'Winter',
    bgTop: '#0b2f66',
    bgBottom: '#3d6fc4',
    text: '#ffffff',
    muted: '#d5cfee',
    button: '#0b2f66',
    glass: 'rgba(255,255,255,0.58)',
    colors: [
      '#ff4d6d',
      '#ffd23f',
      '#2ee6a6',
      '#5aa9ff',
      '#c77dff',
      '#ff9248',
      '#f8f8f2',
    ],
  },
  galaxy: {
    name: 'Galaxy',
    bgTop: '#12062f',
    bgBottom: '#4a1a8c',
    text: '#ffffff',
    muted: '#d5cfee',
    button: '#12062f',
    glass: 'rgba(255,255,255,0.58)',
    colors: [
      '#ff4d6d',
      '#ffd23f',
      '#2ee6a6',
      '#5aa9ff',
      '#c77dff',
      '#ff9248',
      '#f8f8f2',
    ],
  },
  neon: {
    name: 'Neon City',
    bgTop: '#0d0636',
    bgBottom: '#2b1470',
    text: '#ffffff',
    muted: '#d5cfee',
    button: '#0d0636',
    glass: 'rgba(255,255,255,0.58)',
    colors: [
      '#ff4d6d',
      '#ffd23f',
      '#2ee6a6',
      '#5aa9ff',
      '#c77dff',
      '#ff9248',
      '#f8f8f2',
    ],
  },
  desert: {
    name: 'Desert',
    bgTop: '#43173a',
    bgBottom: '#a8552f',
    text: '#ffffff',
    muted: '#d5cfee',
    button: '#43173a',
    glass: 'rgba(255,255,255,0.58)',
    colors: [
      '#ff4d6d',
      '#ffd23f',
      '#2ee6a6',
      '#5aa9ff',
      '#c77dff',
      '#ff9248',
      '#f8f8f2',
    ],
  },
  volcano: {
    name: 'Volcano',
    bgTop: '#1c0410',
    bgBottom: '#7a1f16',
    text: '#ffffff',
    muted: '#d5cfee',
    button: '#1c0410',
    glass: 'rgba(255,255,255,0.58)',
    colors: [
      '#ff4d6d',
      '#ffd23f',
      '#2ee6a6',
      '#5aa9ff',
      '#c77dff',
      '#ff9248',
      '#f8f8f2',
    ],
  },
  jungle: {
    name: 'Jungle',
    bgTop: '#03211c',
    bgBottom: '#0f5a46',
    text: '#ffffff',
    muted: '#d5cfee',
    button: '#03211c',
    glass: 'rgba(255,255,255,0.58)',
    colors: [
      '#ff4d6d',
      '#ffd23f',
      '#2ee6a6',
      '#5aa9ff',
      '#c77dff',
      '#ff9248',
      '#f8f8f2',
    ],
  },
  aurora: {
    name: 'Aurora',
    bgTop: '#06123f',
    bgBottom: '#1d3f86',
    text: '#ffffff',
    muted: '#d5cfee',
    button: '#06123f',
    glass: 'rgba(255,255,255,0.58)',
    colors: [
      '#ff4d6d',
      '#ffd23f',
      '#2ee6a6',
      '#5aa9ff',
      '#c77dff',
      '#ff9248',
      '#f8f8f2',
    ],
  },
};
for (const [key, colors] of Object.entries(SKINS)) {
  Object.assign(THEMES[key], {
    bgTop: colors.nav,
    bgBottom: colors.card,
    text: colors.text,
    muted: colors.soft,
    button: colors.card,
  });
}

// The theme's painting in its full colors, with a little movement on top.
export function Background({ themeKey, width, height }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image
        source={BACKGROUNDS[themeKey]}
        style={{ width, height }}
        resizeMode="cover"
      />
      <ThemeFx themeKey={themeKey} width={width} height={height} />
    </View>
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
        // an icon button is its own shape, without the raised edge
        !icon && shared.button,
        !icon && small && shared.buttonSmall,
        !icon && compact && shared.buttonCompact,
        icon && shared.iconButton,
        { backgroundColor: theme.button, opacity: disabled ? 0.4 : 1 },
        icon && { backgroundColor: NAVY.deep },
        pressed && shared.pressed,
      ]}
    >
      {icon ? (
        <View style={shared.buttonIcon}>
          <Icon name={icon} size={24} color={NAVY.gold} />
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
        trackColor={{ false: 'rgba(255,255,255,0.2)', true: NAVY.gold }}
        thumbColor="#ffffff"
      />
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

// A game's hint button, hidden when "Show Hints" is off.
export function HintButton(props) {
  return useContext(HintsContext) ? <Button {...props} /> : null;
}

// The player's coins, shown at the top of every screen.
export function CoinPill({ coins, theme }) {
  return (
    <View
      style={[shared.coinPill, shared.coinRow]}
      accessibilityLabel={`${coins} coins`}
    >
      <Icon name="coin" size={22} />
      <Text style={[shared.coinText, { color: theme.text }]}>{coins}</Text>
    </View>
  );
}

// The raised edge every button has: light on top, dark underneath.
export const raised = {
  borderWidth: 1.5,
  borderBottomWidth: 4,
  borderColor: NAVY.line,
  borderBottomColor: NAVY.lip,
};

// A dimmed screen with its card popping in. `delay` holds it back a moment.
export function Popup({ children, delay = 0 }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const show = Animated.spring(t, {
      toValue: 1,
      delay,
      friction: 6,
      tension: 80,
      useNativeDriver: true,
    });
    show.start();
    return () => show.stop();
  }, [t, delay]);
  const opacity = t.interpolate({
    inputRange: [0, 0.4],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
  return (
    <Animated.View style={[shared.overlay, { opacity }]}>
      <Animated.View style={[shared.popupBody, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

// Asked when Back is pressed in the middle of a game.
export function QuitPopup({ theme, onQuit, onResume, saved }) {
  return (
    <Popup>
      <View style={shared.card}>
        <Text style={[shared.winTitle, shared.askTitle]}>Quit game?</Text>
        <Text style={[shared.askText, { color: theme.text }]}>
          {saved
            ? 'Your progress is saved.'
            : 'If you quit, this game will end.'}
        </Text>
        <View style={shared.winButtons}>
          <Pressable
            onPress={onQuit}
            accessibilityRole="button"
            accessibilityLabel="Quit"
            style={[shared.button, shared.popSecondary]}
          >
            <Text style={[shared.buttonText, { color: theme.text }]}>Quit</Text>
          </Pressable>
          <Pressable
            onPress={onResume}
            accessibilityRole="button"
            accessibilityLabel="Resume"
            style={[shared.button, shared.popPrimary]}
          >
            <Text style={[shared.buttonText, shared.askResume]}>Resume</Text>
          </Pressable>
        </View>
      </View>
    </Popup>
  );
}

export const shared = skinned(
  StyleSheet.create({
    pressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
    askTitle: { color: '#ffd84d' },
    askText: { fontSize: 15, marginBottom: 14, textAlign: 'center' },
    askResume: { color: '#14134a' },
    popupBody: {
      width: '100%',
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonIcon: {},
    iconButton: {
      width: 46,
      height: 46,
      borderRadius: 23,
      borderWidth: 1.5,
      borderColor: NAVY.line,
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
      borderRadius: 20,
      borderWidth: 1.5,
      borderBottomWidth: 5,
      borderColor: NAVY.line,
      backgroundColor: NAVY.card,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    levelWon: { borderColor: NAVY.gold },
    levelLocked: { backgroundColor: NAVY.deep, borderColor: '#2b1d66' },
    levelNext: { backgroundColor: NAVY.gold, borderColor: '#ffe58a' },
    levelNum: { fontSize: 24, fontWeight: '800', color: '#ffffff' },
    levelNumLocked: { opacity: 0.45 },
    levelNumNext: { color: NAVY.ink },
    popStars: { flexDirection: 'row', marginVertical: 4 },
    root: { flex: 1, alignItems: 'center' },
    fill: { flex: 1 },
    segment: { flexDirection: 'row', gap: 6 },
    segmentItem: {
      paddingVertical: 7,
      paddingHorizontal: 12,
      borderRadius: 10,
    },
    segmentText: { fontSize: 14, fontWeight: '700' },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 14,
    },
    settingLabel: { flex: 1, fontSize: 17, fontWeight: '600' },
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
      textShadowColor: 'rgba(0,0,0,0.4)',
      textShadowOffset: { width: 0, height: 3 },
      textShadowRadius: 4,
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
      height: 46,
      justifyContent: 'center',
      paddingHorizontal: 14,
      borderRadius: 23,
      borderWidth: 1.5,
      borderColor: NAVY.line,
      backgroundColor: NAVY.deep,
    },
    coinText: { fontSize: 15, fontWeight: '800' },
    coinsWon: { fontSize: 22, fontWeight: '800', marginTop: 6 },
    buttonSmall: {
      paddingVertical: 9,
      paddingHorizontal: 14,
      borderRadius: 12,
    },
    buttonTextSmall: { fontSize: 14 },
    buttonCompact: { paddingHorizontal: 12 },
    buttonTextCompact: { fontSize: 15 },
    confetti: { position: 'absolute', top: -20, borderRadius: 2 },
    button: {
      ...raised,
      paddingVertical: 12,
      paddingHorizontal: 22,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: { fontSize: 17, fontWeight: '800' },
    overlay: {
      // Written out: StyleSheet.absoluteFillObject no longer exists in React Native 0.88.
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: 'rgba(4,8,18,0.76)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    card: {
      padding: 28,
      borderRadius: 28,
      alignItems: 'center',
      minWidth: 290,
      borderWidth: 2,
      borderColor: '#7a52e8',
      backgroundColor: NAVY.card,
      elevation: 18,
    },
    // the two kinds of button on a popup: gold to carry on, outlined otherwise
    panel: {
      backgroundColor: NAVY.card,
      borderWidth: 1.5,
      borderColor: NAVY.line,
    },
    popPrimary: {
      borderRadius: 26,
      borderWidth: 0,
      borderTopWidth: 0,
      borderLeftWidth: 0,
      borderRightWidth: 0,
      borderBottomWidth: 4,
      borderBottomColor: '#c99a00',
      backgroundColor: NAVY.gold,
    },
    popSecondary: {
      borderRadius: 26,
      borderWidth: 1.5,
      borderBottomWidth: 4,
      borderColor: '#8d5cf0',
      borderTopColor: '#8d5cf0',
      borderLeftColor: '#8d5cf0',
      borderRightColor: '#8d5cf0',
      borderBottomColor: NAVY.lip,
      backgroundColor: NAVY.accent,
    },
    winTitle: {
      fontSize: 32,
      fontWeight: '800',
      marginBottom: 8,
      textAlign: 'center',
      textShadowColor: 'rgba(0,0,0,0.35)',
      textShadowOffset: { width: 0, height: 3 },
      textShadowRadius: 0,
    },
    winButtons: { flexDirection: 'row', gap: 12, marginTop: 20 },
    winText: { fontSize: 16, marginTop: 4, textAlign: 'center' },
  }),
);
