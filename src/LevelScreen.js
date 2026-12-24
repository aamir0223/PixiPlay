// The level selection page, built to the design: the game at the top, a panel
// of 20 levels a page.
import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useScreenSize } from './screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Text } from './text';
import { Icon } from './designIcons';
import { Icon as AppIcon } from './icons';
import { Background, Button, CoinPill, THEMES } from './ui';
import { SettingsPanel } from './SettingsPage';
import { FreeCoinsButton } from './ads';
import { PICTURE_FOR } from './pictures';
import { totalStars } from './themes';
import { NAVY } from './premium';
import { skinned } from './skin';

const ASTRONAUT = require('./art/levelHeroBadge.png');

const PER_PAGE = 20;
const COLUMNS = 5;
const pageOf = level => Math.floor((level - 1) / PER_PAGE);

function Chevron({ left }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        d={left ? 'M15 4 L7 12 L15 20' : 'M9 4 L17 12 L9 20'}
        stroke="#ffffff"
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

function Level({ n, size, stars, unlocked, current, onPick }) {
  const locked = n > unlocked;
  const next = n === current;
  const won = !locked && !next && stars > 0;
  return (
    <Pressable
      disabled={locked}
      onPress={() => onPick(n)}
      accessibilityRole="button"
      accessibilityLabel={
        locked ? `Level ${n}, locked` : `Level ${n}, ${stars} stars`
      }
      style={({ pressed }) => [
        styles.level,
        { width: size, height: size * 1.1 },
        won && styles.levelWon,
        locked && styles.levelLocked,
        next && styles.levelNext,
        pressed && styles.pressed,
      ]}
    >
      {locked && <AppIcon name="lock" size={18} color="#d9d3f5" />}
      <Text style={[styles.number, locked && styles.numberLocked]}>{n}</Text>
      {next && (
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Path d="M6 4 L20 12 L6 20 Z" fill="#ffe58a" />
        </Svg>
      )}
      {!locked && !next && (
        <View style={styles.stars}>
          {[1, 2, 3].map(i => (
            <Text key={i} style={i <= stars ? styles.starOn : styles.starOff}>
              ★
            </Text>
          ))}
        </View>
      )}
    </Pressable>
  );
}

export default function LevelScreen({
  gameKey,
  title,
  subtitle,
  howTo,
  stars,
  unlocked,
  current,
  progress,
  setProgress,
  backLabel,
  onBack,
  onPick,
}) {
  const { width, height } = useScreenSize();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [showSettings, setShowSettings] = useState(false);
  const [page, setPage] = useState(() => pageOf(current));

  // At least three pages, and always one locked page after the last open one.
  const pages = Math.max(3, pageOf(unlocked) + 2);
  const screen = Math.min(width, 420);
  const size = Math.floor((screen - 16 - 2 * 24 - (COLUMNS - 1) * 8) / COLUMNS);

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
      <Background themeKey={progress.themeKey} width={width} height={height} />
      <View style={styles.top}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          hitSlop={8}
          style={({ pressed }) => [styles.round, pressed && styles.pressed]}
        >
          <AppIcon name="back" size={20} />
        </Pressable>
        <View style={styles.topRight}>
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

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <Image source={PICTURE_FOR[gameKey]} style={styles.picture} />
          <View style={styles.flex}>
            <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
              {title}
            </Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          <Image source={ASTRONAUT} style={styles.astronaut} />
        </View>
        {howTo}

        <View style={styles.panel}>
          <View style={styles.panelHead}>
            <View style={styles.panelName}>
              <Icon name="level" size={22} />
              <Text style={styles.panelTitle}>All Levels</Text>
            </View>
            <View style={styles.total}>
              <Text style={styles.totalStar}>★</Text>
              <Text style={styles.totalText}>
                {totalStars(stars)} / {(pageOf(unlocked) + 1) * PER_PAGE * 3}
              </Text>
            </View>
          </View>

          <View style={styles.grid}>
            {Array.from(
              { length: PER_PAGE },
              (_, i) => page * PER_PAGE + i + 1,
            ).map(n => (
              <Level
                key={n}
                n={n}
                size={size}
                stars={stars[n] || 0}
                unlocked={unlocked}
                current={current}
                onPick={onPick}
              />
            ))}
          </View>

          <View style={styles.pager}>
            <Pressable
              onPress={() => setPage(page - 1)}
              disabled={page === 0}
              accessibilityRole="button"
              accessibilityLabel="Previous levels"
              style={[styles.round, page === 0 && styles.off]}
            >
              <Chevron left />
            </Pressable>
            <View style={styles.dots}>
              {Array.from({ length: Math.min(pages, 7) }, (_, i) => (
                <View
                  key={i}
                  style={[styles.dot, i === Math.min(page, 6) && styles.dotOn]}
                />
              ))}
            </View>
            <Pressable
              onPress={() => setPage(page + 1)}
              disabled={page === pages - 1}
              accessibilityRole="button"
              accessibilityLabel="Next levels"
              style={[styles.round, page === pages - 1 && styles.off]}
            >
              <Chevron />
            </Pressable>
          </View>
        </View>
        <FreeCoinsButton setProgress={setProgress} theme={theme} />
      </ScrollView>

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

const styles = skinned(
  StyleSheet.create({
    root: { flex: 1, alignItems: 'center' },
    flex: { flex: 1 },
    pressed: { opacity: 0.75, transform: [{ scale: 0.96 }] },
    top: {
      width: '100%',
      maxWidth: 420,
      paddingHorizontal: 14,
      paddingTop: 6,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    round: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 2,
      borderColor: NAVY.secondary,
      backgroundColor: NAVY.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    off: { opacity: 0.35 },
    scroll: { alignSelf: 'stretch' },
    content: { alignItems: 'center', paddingBottom: 20 },
    head: {
      width: '100%',
      maxWidth: 420,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    picture: {
      width: 62,
      height: 62,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: NAVY.lilac,
    },
    title: { color: '#ffffff', fontSize: 23, fontWeight: '800' },
    subtitle: { color: NAVY.soft, fontSize: 11.5 },
    astronaut: { width: 80, height: 80 },
    panel: {
      width: '96%',
      maxWidth: 404,
      marginTop: 12,
      paddingVertical: 12,
      borderRadius: 26,
      borderWidth: 2,
      borderColor: '#5b2fd0',
      backgroundColor: 'rgba(26,15,77,0.94)',
      alignItems: 'center',
    },
    panelHead: {
      alignSelf: 'stretch',
      paddingHorizontal: 20,
      marginBottom: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    panelName: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    panelTitle: { color: '#ffffff', fontSize: 19, fontWeight: '800' },
    total: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 4,
      paddingHorizontal: 12,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: NAVY.line,
    },
    totalStar: { color: NAVY.gold, fontSize: 16 },
    totalText: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
    grid: {
      alignSelf: 'stretch',
      paddingHorizontal: 20,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 8,
    },
    level: {
      borderRadius: 16,
      borderWidth: 2,
      borderColor: NAVY.secondary,
      backgroundColor: '#2c1d78',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    levelWon: { borderColor: NAVY.gold, backgroundColor: '#5a3a2e' },
    levelLocked: { borderColor: '#5b3fc0', backgroundColor: '#24155f' },
    levelNext: {
      borderColor: '#e2c6ff',
      borderWidth: 3,
      backgroundColor: NAVY.accent,
      elevation: 8,
      shadowColor: '#b57bff',
    },
    number: { color: '#ffffff', fontSize: 19, fontWeight: '800' },
    numberLocked: { color: '#c7c0ea', fontSize: 16 },
    stars: { flexDirection: 'row', gap: 1 },
    starOn: { color: NAVY.gold, fontSize: 13 },
    starOff: { color: '#8c83b8', fontSize: 13 },
    pager: {
      alignSelf: 'stretch',
      marginTop: 12,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    dots: { flexDirection: 'row', gap: 10 },
    dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#6f5cc4' },
    dotOn: { backgroundColor: NAVY.gold },
  }),
);
