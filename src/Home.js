// The first screen: a welcome banner, one card per game, and tabs for all
// games, achievements and the player's profile.
import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from './text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background, Button, CoinPill, THEMES, shared } from './ui';
import { SettingsPanel } from './SettingsPage';
import { totalStars } from './themes';
import { payRewards } from './achievements';
import AchievementsPage from './AchievementsPage';
import ProfilePage from './ProfilePage';
import { HomeBanner } from './ads';
import { NAVY } from './premium';
import { Icon } from './designIcons';
import { PICTURE_FOR } from './pictures';
import Svg, { Circle, Path } from 'react-native-svg';
import { skin, skinned } from './skin';

// Home screen artwork: the banner and first four cards come from the design;
// the rest are drawn by tools/art/make_art.py.
// The curved card is two pictures: a glass pane tinted to the theme, and the
// art, rim and shadow on top of it.
const BANNER = require('./art/bannerFront.png');
const BANNER_GLASS = require('./art/bannerGlass.png');
const ASTRONAUT = require('./art/astronautBadge.png');
const ASTRONAUT_SIZE = 180;
const LOGO = require('./art/logo.png');

// Tab id, label and icon.
const TABS = [
  ['home', 'Home', 'home'],
  ['games', 'Games', 'games'],
  ['achievements', 'Achievements', 'trophy'],
  ['profile', 'Profile', 'profile'],
];

const KINDS = ['All', 'Racing', 'Puzzle', 'Arcade', 'Brain', 'Board', 'Words'];

function gameList(progress) {
  return [
    {
      screen: 'turbo',
      kind: 'Racing',
      title: 'Turbo Ridge',
      line: 'Race, drift and boost in 3D tracks',
      info: '3D Racing',
    },
    {
      screen: 'ludo',
      kind: 'Board',
      title: 'Board Race',
      line: 'Roll the dice and race your tokens home',
      info: '2–4 Players',
    },
    {
      screen: 'chess',
      kind: 'Board',
      title: 'Chess',
      line: 'Trap the king: 2 players or vs computer',
      info: '2 Players',
    },
    {
      screen: 'bubble',
      kind: 'Arcade',
      title: 'Bubble Shooter',
      line: 'Aim, shoot and pop 3 of a color',
      info: `Level ${progress.bubble.levels.unlocked}  ·  ★ ${totalStars(
        progress.bubble.levels.stars,
      )}`,
    },
    {
      screen: 'colorsort',
      kind: 'Puzzle',
      title: 'Color Sort',
      line: 'Pour the colors until every bottle holds one',
      info: `Level ${progress.levelNumber}  ·  ★ ${totalStars(progress.stars)}`,
    },
    {
      screen: 'ghostmaze',
      kind: 'Arcade',
      title: 'Ghost Maze',
      line: 'Dodge the ghosts and reach the star exit',
      info: `Level ${progress.ghostmaze.levels.unlocked}  ·  ★ ${totalStars(
        progress.ghostmaze.levels.stars,
      )}`,
    },
    {
      screen: 'blockfit',
      kind: 'Puzzle',
      title: 'Block Fit',
      line: 'Fit the shapes, clear full rows and columns',
      info: `Level ${progress.blockfit.levels.unlocked}  ·  ★ ${totalStars(
        progress.blockfit.levels.stars,
      )}`,
    },
    {
      screen: 'snake',
      kind: 'Arcade',
      title: 'Snake',
      line: "Eat apples, grow long and don't crash",
      info: `Level ${progress.snake.levels.unlocked}  ·  ★ ${totalStars(
        progress.snake.levels.stars,
      )}`,
    },
    {
      screen: 'merge',
      kind: 'Puzzle',
      title: 'Merge Numbers',
      line: 'Swipe and merge equal tiles to reach the goal',
      info: `Level ${progress.merge.levels.unlocked}  ·  ★ ${totalStars(
        progress.merge.levels.stars,
      )}`,
    },
    {
      screen: 'space',
      kind: 'Arcade',
      title: 'Space Dodge',
      line: 'Drag the spaceship and dodge the falling rocks',
      info: `Level ${progress.space.levels.unlocked}  ·  ★ ${totalStars(
        progress.space.levels.stars,
      )}`,
    },
    {
      screen: 'memory',
      kind: 'Brain',
      title: 'Memory Match',
      line: 'Turn over cards and find the pairs',
      info: `Level ${progress.memory.levels.unlocked}  ·  ★ ${totalStars(
        progress.memory.levels.stars,
      )}`,
    },
    {
      screen: 'sudoku',
      kind: 'Brain',
      title: 'Sudoku',
      line: 'Each number once in every row, column and box',
      info: `Level ${progress.sudoku.levels.unlocked}  ·  ★ ${totalStars(
        progress.sudoku.levels.stars,
      )}`,
    },
    {
      screen: 'dots',
      kind: 'Board',
      title: 'Dots & Boxes',
      line: 'Draw lines and claim the most boxes: 2 players or vs computer',
      info: '2 Players',
    },
    {
      screen: 'tileslide',
      kind: 'Puzzle',
      title: 'Tile Slide',
      line: 'Slide the numbered tiles back into order',
      info: `Level ${progress.tileslide.levels.unlocked}  ·  ★ ${totalStars(
        progress.tileslide.levels.stars,
      )}`,
    },
    {
      screen: 'pixel',
      kind: 'Brain',
      title: 'Pixel Logic',
      line: 'Use the number clues to reveal a picture',
      info: `Level ${progress.pixel.levels.unlocked}  ·  ★ ${totalStars(
        progress.pixel.levels.stars,
      )}`,
    },
    {
      screen: 'crossword',
      kind: 'Words',
      title: 'Crossword',
      line: 'Read the clues and fill in the words',
      info: `Level ${progress.crossword.levels.unlocked}  ·  ★ ${totalStars(
        progress.crossword.levels.stars,
      )}`,
    },
    {
      screen: 'wordsearch',
      kind: 'Words',
      title: 'Word Search',
      line: 'Slide over the letters to find hidden words',
      info: `Level ${progress.wordsearch.levels.unlocked}  ·  ★ ${totalStars(
        progress.wordsearch.levels.stars,
      )}`,
    },
    {
      screen: 'timetwin',
      kind: 'Puzzle',
      title: 'Time Twin',
      line: 'Team up with your past self to reach the exit',
      info: `Level ${progress.timetwin.levels.unlocked}  ·  ★ ${totalStars(
        progress.timetwin.levels.stars,
      )}`,
    },
    {
      screen: 'scale',
      kind: 'Brain',
      title: 'Balance Scale',
      line: 'Put weights on both sides to make them equal',
      info: `Level ${progress.scale.levels.unlocked}  ·  ★ ${totalStars(
        progress.scale.levels.stars,
      )}`,
    },
    {
      screen: 'pop',
      kind: 'Brain',
      title: 'Math Balloons',
      line: 'Pop the balloon with the right answer',
      info: `Level ${progress.pop.levels.unlocked}  ·  ★ ${totalStars(
        progress.pop.levels.stars,
      )}`,
    },
    {
      screen: 'dressup',
      kind: 'Arcade',
      title: 'Dress Up',
      line: 'Pick the right clothes for every place',
      info: `Level ${progress.dressup.levels.unlocked}  ·  ★ ${totalStars(
        progress.dressup.levels.stars,
      )}`,
    },
  ];
}

// The welcome banner at the top of the home tab. Its words and button are part
// of the picture, so an invisible button lies over the drawn one.
function Welcome({ onPress }) {
  return (
    <View style={styles.hero}>
      <Image
        source={BANNER_GLASS}
        style={[styles.heroArt, styles.heroGlass]}
        tintColor={skin()?.card ?? NAVY.card}
      />
      <Image
        source={BANNER}
        style={styles.heroArt}
        accessibilityLabel="Let's Play and Learn! Explore amazing games and have fun!"
      />
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Start Playing"
        style={({ pressed }) => [styles.heroHit, pressed && styles.heroHitOn]}
      />
    </View>
  );
}

// The little picture in front of a card's tag.
function tagIcon(screen) {
  if (screen === 'turbo') {
    return 'racing';
  }
  return ['ludo', 'dots', 'chess'].includes(screen) ? 'players' : 'level';
}

function GameCard({ screen, title, line, info, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.card, pressed && styles.sunk]}
    >
      <Image source={PICTURE_FOR[screen]} style={styles.picture} />
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
        <Text style={styles.cardLine} numberOfLines={3}>
          {line}
        </Text>
        <View style={styles.cardFoot}>
          <View style={styles.badge}>
            <Icon name={tagIcon(screen)} size={13} color={NAVY.gold} />
            <Text
              style={styles.cardInfo}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {info}
            </Text>
          </View>
          <Svg width={30} height={30} viewBox="0 0 30 30">
            <Circle cx={15} cy={15} r={15} fill={NAVY.lilac} />
            <Path d="M12 9 L21 15 L12 21 Z" fill="#4a1fb0" />
          </Svg>
        </View>
      </View>
    </Pressable>
  );
}

function Games({ games, onOpen }) {
  return (
    <View style={styles.list}>
      {games.map(g => (
        <GameCard key={g.screen} {...g} onPress={() => onOpen(g.screen)} />
      ))}
    </View>
  );
}

function SectionTitle({ title, icon, action, onAction }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionName}>
        {icon && <Icon name="racing" size={30} color={NAVY.secondary} />}
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {action && (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={action}
          hitSlop={10}
        >
          <Text style={styles.sectionAction}>{action} →</Text>
        </Pressable>
      )}
    </View>
  );
}

// The Games tab: a row of kinds and the matching games.
function GamesPage({ games, onOpen }) {
  const [kind, setKind] = useState('All');
  const found = games.filter(g => kind === 'All' || g.kind === kind);
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipRow}
        contentContainerStyle={styles.chips}
      >
        {KINDS.map(k => (
          <Pressable
            key={k}
            onPress={() => setKind(k)}
            accessibilityRole="button"
            accessibilityLabel={`Show ${k}`}
            accessibilityState={{ selected: k === kind }}
            style={[styles.chip, k === kind && styles.chipOn]}
          >
            <Icon name={k.toLowerCase()} size={19} />
            <Text style={styles.chipText}>{k}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Games games={found} onOpen={onOpen} />
    </>
  );
}

function TabBar({ tab, onTab }) {
  return (
    <View style={[styles.tabs, skin() && { backgroundColor: skin().nav }]}>
      {TABS.map(([id, label, icon]) => {
        const on = id === tab;
        return (
          <Pressable
            key={id}
            onPress={() => onTab(id)}
            accessibilityRole="tab"
            accessibilityLabel={`${label} tab`}
            accessibilityState={{ selected: on }}
            style={[styles.tab, on && styles.tabOn]}
          >
            <Icon name={icon} color={on ? '#ffffff' : NAVY.soft} size={26} />
            <Text
              style={[styles.tabText, on && styles.tabTextOn]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Home({
  progress,
  setProgress,
  onOpen,
  tab = 'home',
  onTab = () => {},
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = THEMES[progress.themeKey];
  const [showSettings, setShowSettings] = useState(false);
  const games = gameList(progress);

  // Coins for goals finished while playing are added on the way back here.
  useEffect(() => {
    setProgress?.(payRewards);
  }, [progress, setProgress]);

  // The picture pinned behind a tab's list, and its height for that width.
  // The Games page keeps the astronaut waiting behind its cards.
  const art = tab === 'games';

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
        <Image
          source={LOGO}
          style={styles.logo}
          accessibilityLabel="PixiPlay"
        />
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

      <View style={styles.scroll}>
        {/* The picture stays put while the cards scroll over it. */}
        {art && (
          <View style={styles.backdrop} pointerEvents="none">
            <Image source={ASTRONAUT} style={styles.backdropArt} />
          </View>
        )}
        <ScrollView
          key={tab}
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            // Room to scroll the last cards clear of the picture.
            art && { paddingBottom: ASTRONAUT_SIZE },
          ]}
        >
          {tab === 'home' && (
            <>
              <Welcome onPress={() => onTab('games')} />
              <SectionTitle
                icon
                title="All Games"
                action="See All"
                onAction={() => onTab('games')}
              />
              <Games games={games.slice(0, 4)} onOpen={onOpen} />
              {/* Space round it, so a child tapping a card misses the ad. */}
              <View style={styles.listAd}>
                <HomeBanner />
              </View>
              <Games games={games.slice(4)} onOpen={onOpen} />
              <Text style={[styles.footnote, { color: theme.muted }]}>
                Coins, sound and themes are shared by every game.
              </Text>
            </>
          )}
          {tab === 'games' && <GamesPage games={games} onOpen={onOpen} />}
          {tab === 'achievements' && <AchievementsPage progress={progress} />}
          {tab === 'profile' && (
            <ProfilePage
              progress={progress}
              setProgress={setProgress}
              theme={theme}
              games={games}
              onAchievements={() => onTab('achievements')}
              onSettings={() => setShowSettings(true)}
            />
          )}
        </ScrollView>
      </View>

      {/* Leaves peeping over the bottom of the screen. */}
      <View style={styles.leaves} pointerEvents="none"></View>

      {/* Space around the ad so tab taps don't land on it by mistake. */}
      <View style={styles.adGap}>
        <HomeBanner />
      </View>
      <TabBar tab={tab} onTab={onTab} />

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
    logo: { width: 104, height: 104, marginVertical: -6 },
    scroll: { flex: 1, alignSelf: 'stretch' },
    scrollContent: { alignItems: 'center', paddingBottom: 24 },
    hero: { width: '100%', maxWidth: 440, marginTop: 8 },
    heroGlass: { position: 'absolute', opacity: 0.62 },
    heroArt: { width: '100%', height: undefined, aspectRatio: 852 / 475 },
    heroHit: {
      position: 'absolute',
      left: '7%',
      top: '70%',
      width: '35%',
      height: '17%',
      borderRadius: 30,
    },
    heroHitOn: { backgroundColor: 'rgba(255,255,255,0.25)' },
    sunk: { opacity: 0.75, transform: [{ scale: 0.96 }] },
    section: {
      width: '100%',
      maxWidth: 440,
      paddingHorizontal: 14,
      marginTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: {
      color: '#ffffff',
      fontSize: 20,
      fontWeight: '800',
      textShadowColor: 'rgba(0,0,0,0.85)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    sectionAction: {
      color: '#ffffff',
      fontSize: 14,
      fontWeight: '800',
      textShadowColor: 'rgba(0,0,0,0.85)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    list: {
      width: '100%',
      maxWidth: 440,
      paddingHorizontal: 12,
      marginTop: 10,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 14,
    },
    card: {
      width: '48.2%',
      borderRadius: 18,
      borderWidth: 2,
      borderColor: '#5b2fd0',
      backgroundColor: NAVY.card,
      padding: 2,
      elevation: 6,
    },
    picture: {
      width: '100%',
      height: undefined,
      aspectRatio: 375 / 180,
      borderRadius: 14,
    },
    cardBody: { flex: 1, paddingHorizontal: 9, paddingVertical: 9 },
    cardTitle: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
    cardLine: { color: NAVY.soft, fontSize: 11.5, marginTop: 2 },
    cardFoot: {
      marginTop: 'auto',
      paddingTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
    },
    badge: {
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingVertical: 4,
      paddingHorizontal: 9,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: 'rgba(255,210,63,0.45)',
      backgroundColor: 'rgba(255,210,63,0.08)',
    },
    cardInfo: {
      flexShrink: 1,
      color: NAVY.gold,
      fontSize: 11,
      fontWeight: '800',
    },
    listAd: { marginVertical: 16 },
    footnote: { fontSize: 12, marginTop: 20, textAlign: 'center' },
    chipRow: { alignSelf: 'stretch', flexGrow: 0, marginTop: 12 },
    chips: { paddingHorizontal: 12, gap: 10 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      paddingVertical: 9,
      paddingHorizontal: 17,
      borderRadius: 22,
      borderWidth: 1.5,
      borderColor: NAVY.line,
      backgroundColor: NAVY.card,
    },
    chipOn: { backgroundColor: NAVY.accent, borderColor: NAVY.secondary },
    chipText: { color: '#ffffff', fontSize: 13.5, fontWeight: '800' },
    backdrop: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
    },
    backdropArt: {
      width: ASTRONAUT_SIZE,
      height: ASTRONAUT_SIZE,
      marginBottom: 8,
    },
    sectionName: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    leaves: { alignSelf: 'stretch', height: 24, zIndex: 1 },
    adGap: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 4 },
    tabs: {
      width: '94%',
      maxWidth: 420,
      marginBottom: 8,
      padding: 5,
      flexDirection: 'row',
      borderRadius: 24,
      borderWidth: 1.5,
      borderColor: '#3b238c',
      backgroundColor: NAVY.card,
    },
    tab: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 6,
      paddingHorizontal: 2,
      borderRadius: 18,
      borderWidth: 1.5,
      borderColor: 'transparent',
    },
    tabOn: {
      backgroundColor: NAVY.accent,
      borderWidth: 1.5,
      borderColor: NAVY.secondary,
    },
    tabText: { color: NAVY.soft, fontSize: 11.5, fontWeight: '800' },
    tabTextOn: { color: '#ffffff' },
  }),
);
