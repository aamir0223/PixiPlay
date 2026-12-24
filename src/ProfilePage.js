// The Profile tab, built to the design: the player, their progress, four
// totals and a menu.
import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Text } from './text';
import { Popup } from './ui';
import { Icon } from './designIcons';
import { FreeCoinsButton } from './ads';
import { achievements, playerProgress, stats } from './achievements';
import { currentStreak } from './daily';
import { dateKey } from './logic';
import { totalStars } from './themes';
import { NAVY } from './premium';
import { shareApp } from './share';
import { skinned } from './skin';

const AVATAR = require('./art/avatar.png');
const ASTRONAUT = require('./art/profileHeroBadge.png');
const LEVEL_BADGE = require('./art/levelBadge.png');
const ICONS = {
  games: require('./art/statGames.png'),
  trophy: require('./art/statTrophy.png'),
  target: require('./art/statTarget.png'),
  fire: require('./art/statFire.png'),
  achievements: require('./art/menuTrophy.png'),
  progress: require('./art/menuBars.png'),
  coins: require('./art/menuCoin.png'),
  board: require('./art/menuBoard.png'),
  settings: require('./art/menuGear.png'),
  help: require('./art/menuHelp.png'),
};

const MENU = [
  ['achievements', 'My Achievements'],
  ['progress', 'Game Progress'],
  ['coins', 'Rewards & Coins'],
  ['board', 'Leaderboard'],
  ['share', 'Share with friends'],
  ['settings', 'Settings'],
  ['help', 'Help & Support'],
];

const HELP = [
  'Tap any game card to start playing.',
  'Every game has a How to play button that explains its rules.',
  'Win levels to earn stars, coins and achievements.',
  'Coins unlock extra cars, tracks and themes.',
  'Sound, vibration and themes are in Settings.',
  'Your progress is saved on this device only.',
];

// Every game with levels, and the stars and level reached in it.
function levelGames(progress, games) {
  return games
    .filter(g => g.screen === 'colorsort' || progress[g.screen]?.levels)
    .map(g => {
      const own = progress[g.screen]?.levels;
      return {
        title: g.title,
        level: own ? own.unlocked : progress.levelNumber,
        stars: totalStars(own ? own.stars : progress.stars),
      };
    });
}

function Sheet({ title, onClose, children }) {
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Popup>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <ScrollView
            style={styles.sheetBody}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={styles.done}
          >
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>
      </Popup>
    </Modal>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function ProfilePage({
  progress,
  setProgress,
  theme,
  games,
  onAchievements,
  onSettings,
}) {
  const [open, setOpen] = useState(null); // the popup showing, or null
  const [name, setName] = useState('');
  const s = stats(progress);
  const done = achievements(progress).filter(g => g.done).length;
  const { level, xp, goal } = playerProgress(s.stars);
  const playerName = progress.playerName || 'Player';
  const totals = [
    ['games', s.gamesWithStars, 'Games Won'],
    ['trophy', done, 'Achievements'],
    ['target', progress.daily.solved, 'Challenges'],
    ['fire', currentStreak(progress.daily, dateKey()), 'Day Streak'],
  ];
  const ranked = levelGames(progress, games);

  const choose = id => {
    if (id === 'achievements') {
      onAchievements();
    } else if (id === 'share') {
      shareApp();
    } else if (id === 'settings') {
      onSettings();
    } else {
      setOpen(id);
    }
  };
  const editName = () => {
    setName(progress.playerName || '');
    setOpen('name');
  };
  const closeSheet = () => {
    if (open === 'name') {
      setProgress(p => ({ ...p, playerName: name.trim() }));
    }
    setOpen(null);
  };

  return (
    <>
      <View style={styles.head}>
        <Pressable
          onPress={editName}
          accessibilityRole="button"
          accessibilityLabel="Change name"
        >
          <Image source={AVATAR} style={styles.avatar} />
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>
            {playerName}
          </Text>
          <Text style={styles.soft}>PixiPlay player</Text>
          <View style={styles.levelPill}>
            <Icon name="level" size={16} color={NAVY.gold} />
            <Text style={styles.white}>Level {level}</Text>
          </View>
        </View>
        <Image source={ASTRONAUT} style={styles.astronaut} />
      </View>

      <View style={[styles.card, styles.progress]}>
        <View>
          <Image source={LEVEL_BADGE} style={styles.badge} />
          <Text style={styles.badgeText}>Level {level}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.title}>Your Progress</Text>
          <Text style={styles.soft}>
            {xp.toLocaleString('en-US')} / {goal.toLocaleString('en-US')} XP
          </Text>
          <View style={styles.barRow}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${(xp / goal) * 100}%` }]} />
            </View>
            <Text style={styles.white}>{Math.round((xp / goal) * 100)}%</Text>
          </View>
        </View>
      </View>

      <View style={styles.totals}>
        {totals.map(([icon, value, label]) => (
          <View key={label} style={styles.total}>
            <Image source={ICONS[icon]} style={styles.totalIcon} />
            <Text style={styles.totalValue}>{value}</Text>
            <Text
              style={styles.totalLabel}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      {MENU.map(([id, label]) => (
        <Pressable
          key={id}
          onPress={() => choose(id)}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [
            styles.card,
            styles.item,
            pressed && styles.pressed,
          ]}
        >
          {ICONS[id] ? (
            <Image source={ICONS[id]} style={styles.itemIcon} />
          ) : (
            <Text style={styles.itemEmoji}>💌</Text>
          )}
          <Text style={[styles.title, styles.flex]}>{label}</Text>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      ))}

      {open === 'name' && (
        <Sheet title="Your name" onClose={closeSheet}>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={14}
            autoFocus
            placeholder="Player"
            placeholderTextColor={NAVY.soft}
            accessibilityLabel="Your name"
            style={styles.input}
          />
          <Text style={[styles.soft, styles.note]}>
            A nickname is best. It stays on this device.
          </Text>
        </Sheet>
      )}
      {open === 'progress' && (
        <Sheet title="Game Progress" onClose={closeSheet}>
          {ranked.map(g => (
            <Row
              key={g.title}
              label={g.title}
              value={`Level ${g.level}  ·  ★ ${g.stars}`}
            />
          ))}
        </Sheet>
      )}
      {open === 'board' && (
        <Sheet title="Leaderboard" onClose={closeSheet}>
          <Text style={[styles.soft, styles.note]}>
            Your best games on this device, by stars.
          </Text>
          {[...ranked]
            .sort((a, b) => b.stars - a.stars)
            .map((g, i) => (
              <Row
                key={g.title}
                label={`${i + 1}.  ${g.title}`}
                value={`★ ${g.stars}`}
              />
            ))}
        </Sheet>
      )}
      {open === 'coins' && (
        <Sheet title="Rewards & Coins" onClose={closeSheet}>
          <Row label="Your coins" value={progress.coins} />
          <Row label="Extras unlocked" value={s.extras} />
          <Text style={[styles.soft, styles.note]}>
            Earn coins by winning levels, solving the daily puzzle and finishing
            achievements.
          </Text>
          <FreeCoinsButton setProgress={setProgress} theme={theme} />
        </Sheet>
      )}
      {open === 'help' && (
        <Sheet title="Help & Support" onClose={closeSheet}>
          {HELP.map(line => (
            <Text key={line} style={[styles.white, styles.note]}>
              • {line}
            </Text>
          ))}
        </Sheet>
      )}
    </>
  );
}

const card = {
  width: '93%',
  maxWidth: 420,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 14,
  borderRadius: 20,
  borderWidth: 2,
  borderColor: '#5b2fd0',
  backgroundColor: NAVY.card,
};

const styles = skinned(
  StyleSheet.create({
    flex: { flex: 1 },
    white: { color: '#ffffff', fontSize: 13.5, fontWeight: '800' },
    soft: { color: NAVY.soft, fontSize: 12 },
    title: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
    head: {
      width: '93%',
      maxWidth: 420,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    avatar: { width: 102, height: 103 },
    name: { color: '#ffffff', fontSize: 22, fontWeight: '800' },
    levelPill: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 6,
      paddingVertical: 4,
      paddingHorizontal: 12,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: NAVY.secondary,
      backgroundColor: NAVY.card,
    },
    astronaut: { width: 100, height: 100 },
    progress: { ...card, padding: 10 },
    badge: { width: 80, height: 76 },
    badgeText: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 51,
      textAlign: 'center',
      color: '#ffffff',
      fontSize: 12,
      fontWeight: '800',
    },
    barRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 6,
    },
    track: {
      flex: 1,
      height: 10,
      borderRadius: 5,
      borderWidth: 1,
      borderColor: NAVY.line,
      backgroundColor: NAVY.deep,
      overflow: 'hidden',
    },
    fill: { height: '100%', borderRadius: 5, backgroundColor: NAVY.gold },
    totals: {
      width: '93%',
      maxWidth: 420,
      flexDirection: 'row',
      gap: 8,
      marginTop: 10,
      marginBottom: 4,
    },
    total: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 8,
      paddingHorizontal: 4,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: '#5b2fd0',
      backgroundColor: NAVY.card,
    },
    totalIcon: { width: 34, height: 28, resizeMode: 'contain' },
    totalValue: { color: '#ffffff', fontSize: 19, fontWeight: '800' },
    totalLabel: { color: NAVY.soft, fontSize: 10.5 },
    item: { ...card, marginTop: 7, paddingVertical: 7, paddingHorizontal: 16 },
    itemIcon: { width: 28, height: 28, resizeMode: 'contain' },
    itemEmoji: { width: 28, fontSize: 22, textAlign: 'center' },
    arrow: { color: '#ffffff', fontSize: 26, lineHeight: 30 },
    pressed: { opacity: 0.75 },
    sheet: {
      width: '90%',
      maxWidth: 380,
      maxHeight: '80%',
      padding: 18,
      borderRadius: 26,
      borderWidth: 3,
      borderColor: NAVY.secondary,
      backgroundColor: NAVY.card,
    },
    sheetTitle: {
      color: '#ffffff',
      fontSize: 22,
      fontWeight: '800',
      textAlign: 'center',
      marginBottom: 12,
    },
    sheetBody: { flexGrow: 0 },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderColor: NAVY.line,
    },
    rowLabel: { color: '#ffffff', fontSize: 13.5 },
    rowValue: { color: NAVY.gold, fontSize: 13.5, fontWeight: '800' },
    note: { marginBottom: 10 },
    input: {
      marginBottom: 8,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: NAVY.secondary,
      color: '#ffffff',
      fontSize: 16,
    },
    done: {
      alignItems: 'center',
      marginTop: 12,
      paddingVertical: 10,
      borderRadius: 24,
      backgroundColor: NAVY.gold,
    },
    doneText: { color: NAVY.ink, fontSize: 16, fontWeight: '800' },
  }),
);
