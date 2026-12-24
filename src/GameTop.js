// Parts of the top bar in the newer game screens: the coin pill with its green
// "+", and the "More coins" popup it opens.
import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from './text';
import { Icon } from './icons';
import { FreeCoinsButton } from './ads';
import { Popup, shared } from './ui';
import { skinned } from './skin';

const SIGN = require('./art/bubble/sign.png');
const TROPHY =
  'M7 4 H17 V9 A5 5 0 0 1 7 9 Z M7 6 H4 C4 10 5 11 8 11.5 M17 6 H20 C20 10 19 11 16 11.5 M12 14 V18 M8 20 H16';

// The wooden sign with the game's name.
export function GameSign({ title, sub, wide }) {
  const sign = (
    <View style={[styles.sign, wide && styles.signWide]}>
      {/* The wide sign stretches the same picture. */}
      <Image
        source={SIGN}
        style={[styles.signArt, wide && styles.signWide]}
        resizeMode={wide ? 'stretch' : 'cover'}
      />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.signText, wide && styles.signTextWide]}
      >
        {title}
      </Text>
    </View>
  );
  if (!sub) return sign;
  return (
    <View style={styles.signColumn}>
      {sign}
      <View style={styles.signSub}>
        <Text numberOfLines={1} style={styles.signSubText}>
          {sub}
        </Text>
      </View>
    </View>
  );
}

// The round buttons of the top bar.
export function RoundButton({ icon, label, onPress, disabled, back }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={[styles.round, back && styles.backRound]}
    >
      {icon === 'trophy' ? (
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path
            d={TROPHY}
            fill="none"
            stroke="#ffd23f"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : (
        <Icon name={icon} size={21} color={back ? '#3b2fc4' : '#ffd23f'} />
      )}
    </Pressable>
  );
}

const ACTION_ICONS = {
  pause: 'M9 5v14M15 5v14',
  check: 'M4 12.5l5 5L20 6.5',
  notes: 'M4 20 L5 15.5 L16 4.5 L19.5 8 L8.5 19 Z M14 6.5 L17.5 10',
  erase: 'M4 15 L13 6 L20 13 L13 20 H9 Z M9 10 L16 17 M13 20 H21',
  peek: 'M2 12 C5 6.5 8.5 5 12 5 S19 6.5 22 12 C19 17.5 15.5 19 12 19 S5 17.5 2 12 Z M12 15.2 A3.2 3.2 0 1 0 12 8.8 A3.2 3.2 0 1 0 12 15.2 Z',
  shuffle:
    'M3 6 H7 L15 18 H21 M3 18 H7 L9.5 14.5 M12.5 9.5 L15 6 H21 M18 3 L21 6 L18 9 M18 15 L21 18 L18 21',
  undo: 'M9 5 L4 10 L9 15 M4 10 H14 A5.5 5.5 0 0 1 14 21 H10',
  restart:
    'M19 9 A7.5 7.5 0 0 0 5.5 8 M5 3 V8.5 H10.5 M5 15 A7.5 7.5 0 0 0 18.5 16 M19 21 V15.5 H13.5',
  hint: 'M9 17 H15 M10 21 H14 M9 17 C9 14 6 13 6 9 A6 6 0 0 1 18 9 C18 13 15 14 15 17',
  bottle:
    'M9 3 H15 M10 3 V9 L5 18 C4 20 5 21 7 21 H17 C19 21 20 20 19 18 L14 9 V3 M7.5 15 H16.5',
};

// The big coloured buttons at the bottom; `badge` shows how many uses are left.
export function Action({
  icon,
  label,
  name,
  color,
  edge,
  onPress,
  disabled,
  badge,
  row, // icon beside the label instead of above it
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={name}
      style={({ pressed }) => [
        styles.action,
        row && styles.actionRow,
        { backgroundColor: color, borderColor: edge },
        disabled && styles.off,
        pressed && styles.pressed,
      ]}
    >
      <Svg width={28} height={28} viewBox="0 0 24 24">
        <Path
          d={ACTION_ICONS[icon]}
          fill="none"
          stroke="#ffffff"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.actionText}>
        {label}
      </Text>
      {badge !== undefined && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function CoinsPlus({ coins, onPlus }) {
  return (
    <View style={styles.coins}>
      <View style={styles.coinCount} accessibilityLabel={`${coins} coins`}>
        <Icon name="coin" size={22} />
        <Text style={styles.coinText}>{coins}</Text>
      </View>
      <Pressable
        onPress={onPlus}
        accessibilityRole="button"
        accessibilityLabel="Get more coins"
        hitSlop={8}
        style={styles.plus}
      >
        <Text style={styles.plusText}>+</Text>
      </Pressable>
    </View>
  );
}

export function MoreCoins({ theme, setProgress, onClose }) {
  return (
    <Popup>
      <View style={shared.card}>
        <Text style={[shared.winTitle, styles.gold]}>More coins</Text>
        <Text style={[shared.winText, { color: theme.text }]}>
          Win levels to earn coins, or watch a short video.
        </Text>
        <FreeCoinsButton setProgress={setProgress} theme={theme} />
        <View style={shared.winButtons}>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={[shared.button, shared.popSecondary]}
          >
            <Text style={[shared.buttonText, { color: theme.text }]}>
              Close
            </Text>
          </Pressable>
        </View>
      </View>
    </Popup>
  );
}

const styles = skinned(
  StyleSheet.create({
    coins: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      paddingVertical: 4,
      paddingLeft: 8,
      paddingRight: 4,
      borderRadius: 22,
      backgroundColor: '#0b3170',
      borderWidth: 2,
      borderColor: '#e8b83a',
    },
    coinCount: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    coinText: { color: '#ffffff', fontSize: 16, fontWeight: '900' },
    plus: {
      width: 27,
      height: 27,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#2fbf3f',
      borderWidth: 2,
      borderColor: '#d8ffd0',
    },
    plusText: {
      color: '#ffffff',
      fontSize: 19,
      lineHeight: 21,
      fontWeight: '900',
    },
    gold: { color: '#ffd84d' },
    action: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
      paddingVertical: 9,
      paddingHorizontal: 4,
      borderRadius: 20,
      borderWidth: 2,
      borderBottomWidth: 5,
      elevation: 4,
    },
    actionText: {
      flexShrink: 1,
      color: '#ffffff',
      fontSize: 14,
      fontWeight: '900',
    },
    off: { opacity: 0.55 },
    pressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
    actionRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 11,
    },
    badge: {
      position: 'absolute',
      top: -8,
      right: -4,
      minWidth: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#e5343d',
      borderWidth: 2,
      borderColor: '#ffffff',
    },
    badgeText: { color: '#ffffff', fontSize: 12, fontWeight: '900' },
    round: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0b3170',
      borderWidth: 2,
      borderColor: '#4f9fe8',
      elevation: 4,
    },
    backRound: { backgroundColor: '#ffffff', borderColor: '#bfe3ff' },
    signColumn: { alignItems: 'center' },
    signSub: {
      marginTop: -5,
      paddingHorizontal: 14,
      paddingVertical: 1,
      borderRadius: 12,
      backgroundColor: '#0b3170',
      borderWidth: 1.5,
      borderColor: '#4f9fe8',
    },
    signSubText: { color: '#ffffff', fontSize: 11, fontWeight: '900' },
    sign: {
      width: 140,
      height: 46,
      alignItems: 'center',
      justifyContent: 'center',
    },
    signArt: { position: 'absolute', width: 140, height: 46 },
    signText: {
      width: 106,
      textAlign: 'center',
      color: '#ffffff',
      fontSize: 20,
      fontWeight: '900',
      textShadowColor: '#0b2a6b',
      textShadowOffset: { width: 0, height: 2 },
      textShadowRadius: 4,
    },
    signWide: { width: 230 },
    signTextWide: { width: 180 },
  }),
);

const HEART =
  'M12 21 C5 16 2 12.5 2 8.5 C2 5.5 4.3 3.5 7 3.5 C9.2 3.5 11 4.8 12 6.6 C13 4.8 14.8 3.5 17 3.5 C19.7 3.5 22 5.5 22 8.5 C22 12.5 19 16 12 21 Z';

export function Heart({ full }) {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      <Path
        d={HEART}
        fill={full ? '#ff3b4e' : '#14305f'}
        stroke={full ? '#ffb3ba' : '#4f6fa8'}
        strokeWidth={1.5}
      />
    </Svg>
  );
}
